/*
 * Do not remove or alter the notices in this preamble.
 *
 * This software is owned by Worldline and may not be be altered, copied, reproduced, republished, uploaded, posted, transmitted or distributed in any way, without the prior written consent of Worldline.
 *
 * Copyright © 2026 Worldline and/or its affiliates.
 *
 * All rights reserved. License grant and user rights and obligations according to the applicable license agreement.
 *
 * Please contact Worldline for questions regarding license and user rights.
 */

import { ConfigurationError, type GooglePayConfig, GooglePayError, GooglePayErrorReason } from '../../domain';
import type {
    GoogleMerchantInfo,
    GooglePayWindow,
    GooglePaymentDataCallbacks,
    GooglePaymentsApi,
    GooglePaymentsClient,
} from './GooglePayTypes';

export interface GooglePayClientCallbacks {
    merchantInfo: GoogleMerchantInfo;
    paymentDataCallbacks: GooglePaymentDataCallbacks;
}

const GOOGLE_PAY_LIBRARY_URL = 'https://pay.google.com/gp/p/js/pay.js';
const GOOGLE_PAY_LIBRARY_LOAD_TIMEOUT = 10_000;

let googlePaymentsApiPromise: Promise<GooglePaymentsApi> | null = null;

export async function loadGooglePayClient(
    config: GooglePayConfig,
    callbacks?: GooglePayClientCallbacks,
): Promise<GooglePaymentsClient> {
    const api = await loadGooglePaymentsApi(config.cspNonce);

    try {
        return new api.PaymentsClient({
            ...(config.environment ? { environment: config.environment } : {}),
            ...(config.cspNonce ? { nonce: config.cspNonce } : {}),
            ...(callbacks
                ? { merchantInfo: callbacks.merchantInfo, paymentDataCallbacks: callbacks.paymentDataCallbacks }
                : {}),
        });
    } catch (error) {
        throw new ConfigurationError('Failed to initialize Google Pay client', undefined, { cause: error });
    }
}

function loadGooglePaymentsApi(nonce?: string): Promise<GooglePaymentsApi> {
    const api = getGooglePaymentsApi();

    if (api) {
        return Promise.resolve(api);
    }

    googlePaymentsApiPromise ??= loadGooglePayLibrary(nonce).catch((error: unknown) => {
        googlePaymentsApiPromise = null;

        throw error;
    });

    return googlePaymentsApiPromise;
}

function getGooglePaymentsApi(): GooglePaymentsApi | undefined {
    const api = (window as GooglePayWindow).google?.payments?.api;

    return api?.PaymentsClient ? api : undefined;
}

function loadGooglePayLibrary(nonce?: string): Promise<GooglePaymentsApi> {
    return new Promise((resolve, reject) => {
        const existingScript = document.querySelector<HTMLScriptElement>(`script[src^="${GOOGLE_PAY_LIBRARY_URL}"]`);
        const script = existingScript ?? createGooglePayLibraryScript(nonce);

        const cleanUp = () => {
            clearTimeout(timeoutId);
            script.removeEventListener('load', onLoad);
            script.removeEventListener('error', onError);
        };

        const fail = (message: string, reason: GooglePayErrorReason) => {
            cleanUp();

            if (!existingScript) {
                script.remove();
            }

            reject(new GooglePayError(message, { reason }));
        };

        const onLoad = () => {
            const api = getGooglePaymentsApi();

            if (!api) {
                fail('Google Pay library loaded without the Google Pay API', GooglePayErrorReason.LIBRARY_UNAVAILABLE);

                return;
            }

            cleanUp();
            resolve(api);
        };

        const onError = () => fail('Failed to load Google Pay library', GooglePayErrorReason.LIBRARY_LOAD_FAILED);

        const timeoutId = setTimeout(
            () => fail('Loading the Google Pay library timed out', GooglePayErrorReason.LIBRARY_LOAD_TIMEOUT),
            GOOGLE_PAY_LIBRARY_LOAD_TIMEOUT,
        );

        script.addEventListener('load', onLoad);
        script.addEventListener('error', onError);

        if (!existingScript) {
            document.head.appendChild(script);
        }
    });
}

function createGooglePayLibraryScript(nonce?: string): HTMLScriptElement {
    const script = document.createElement('script');

    script.src = GOOGLE_PAY_LIBRARY_URL;
    script.async = true;

    if (nonce) {
        script.nonce = nonce;
    }

    return script;
}
