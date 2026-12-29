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

import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import { type GooglePayConfig, GooglePayEnvironment, GooglePayErrorReason, SdkErrorType } from '../../../../src';
import type { GooglePaymentOptions, GooglePayWindow } from '../../../../src/infrastructure/googlePay/GooglePayTypes';

const LIBRARY_URL = 'https://pay.google.com/gp/p/js/pay.js';

const config: GooglePayConfig = {
    pspid: 'TestPSPID',
    merchantName: 'Test Merchant',
};

class FakePaymentsClient {
    constructor(readonly options: GooglePaymentOptions) {}
}

const installGooglePayLibrary = () => {
    (window as GooglePayWindow).google = {
        payments: { api: { PaymentsClient: FakePaymentsClient as never } },
    };
};

const importLoader = async () =>
    (await import('../../../../src/infrastructure/googlePay/GooglePayClientLoader')).loadGooglePayClient;

describe('loadGooglePayClient', () => {
    let appendChildSpy: MockInstance;

    const appendedScript = (index = 0) => appendChildSpy.mock.calls[index]?.[0] as HTMLScriptElement;

    beforeEach(() => {
        vi.resetModules();
        delete (window as GooglePayWindow).google;
        appendChildSpy = vi.spyOn(document.head, 'appendChild').mockImplementation((node) => node);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
        delete (window as GooglePayWindow).google;
    });

    it('uses the Google Pay library when it is already loaded', async () => {
        installGooglePayLibrary();
        const loadGooglePayClient = await importLoader();

        const client = await loadGooglePayClient(config);

        expect(client).toBeInstanceOf(FakePaymentsClient);
        expect(appendChildSpy).not.toHaveBeenCalled();
    });

    it('injects the Google Pay library and creates the client once it is loaded', async () => {
        const loadGooglePayClient = await importLoader();

        const promise = loadGooglePayClient(config);
        const script = appendedScript();

        expect(script.src).toBe(LIBRARY_URL);
        expect(script.async).toBe(true);
        expect(script.nonce).toBeFalsy();

        installGooglePayLibrary();
        script.dispatchEvent(new Event('load'));

        await expect(promise).resolves.toBeInstanceOf(FakePaymentsClient);
    });

    it('creates the client without options when environment and CSP nonce are not set', async () => {
        installGooglePayLibrary();
        const loadGooglePayClient = await importLoader();

        const client = (await loadGooglePayClient(config)) as unknown as FakePaymentsClient;

        expect(client.options).toEqual({});
    });

    it('creates the client with the configured environment and CSP nonce', async () => {
        installGooglePayLibrary();
        const loadGooglePayClient = await importLoader();

        const client = (await loadGooglePayClient({
            ...config,
            environment: GooglePayEnvironment.PRODUCTION,
            cspNonce: 'r4nd0m',
        })) as unknown as FakePaymentsClient;

        expect(client.options).toEqual({ environment: 'PRODUCTION', nonce: 'r4nd0m' });
    });

    it('creates the client with the merchant info and the payment data callbacks', async () => {
        installGooglePayLibrary();
        const loadGooglePayClient = await importLoader();
        const callbacks = {
            merchantInfo: { merchantName: 'Test Merchant' },
            paymentDataCallbacks: { onPaymentAuthorized: vi.fn(), onPaymentDataChanged: vi.fn() },
        };

        const client = (await loadGooglePayClient(config, callbacks)) as unknown as FakePaymentsClient;

        expect(client.options).toEqual(callbacks);
    });

    it('sets the CSP nonce on the injected script', async () => {
        const loadGooglePayClient = await importLoader();

        void loadGooglePayClient({ ...config, cspNonce: 'r4nd0m' }).catch(() => undefined);

        expect(appendedScript().nonce).toBe('r4nd0m');
    });

    it('waits for a Google Pay script that is already on the page', async () => {
        const existingScript = document.createElement('script');

        existingScript.src = LIBRARY_URL;
        vi.spyOn(document, 'querySelector').mockReturnValue(existingScript);
        const loadGooglePayClient = await importLoader();

        const promise = loadGooglePayClient(config);

        installGooglePayLibrary();
        existingScript.dispatchEvent(new Event('load'));

        await expect(promise).resolves.toBeInstanceOf(FakePaymentsClient);
        expect(appendChildSpy).not.toHaveBeenCalled();
    });

    it('waits for a Google Pay script with query parameters that is already on the page', async () => {
        const happyDOMSettings = (
            window as unknown as {
                happyDOM: {
                    settings: { disableJavaScriptFileLoading: boolean; handleDisabledFileLoadingAsSuccess: boolean };
                };
            }
        ).happyDOM.settings;
        const merchantScript = document.createElement('script');

        merchantScript.src = `${LIBRARY_URL}?onload=init`;
        appendChildSpy.mockRestore();
        happyDOMSettings.disableJavaScriptFileLoading = true;
        happyDOMSettings.handleDisabledFileLoadingAsSuccess = true;
        document.head.appendChild(merchantScript);
        appendChildSpy = vi.spyOn(document.head, 'appendChild').mockImplementation((node) => node);

        try {
            const loadGooglePayClient = await importLoader();

            const promise = loadGooglePayClient(config);

            installGooglePayLibrary();
            merchantScript.dispatchEvent(new Event('load'));

            await expect(promise).resolves.toBeInstanceOf(FakePaymentsClient);
            expect(appendChildSpy).not.toHaveBeenCalled();
        } finally {
            merchantScript.remove();
            happyDOMSettings.disableJavaScriptFileLoading = false;
            happyDOMSettings.handleDisabledFileLoadingAsSuccess = false;
        }
    });

    it('rejects with ConfigurationError when the Google Pay client cannot be created', async () => {
        (window as GooglePayWindow).google = {
            payments: {
                api: {
                    PaymentsClient: class {
                        constructor() {
                            throw new Error('Unsupported environment');
                        }
                    } as never,
                },
            },
        };
        const loadGooglePayClient = await importLoader();

        await expect(loadGooglePayClient(config)).rejects.toMatchObject({
            code: SdkErrorType.CONFIGURATION_ERROR,
            message: 'Failed to initialize Google Pay client',
        });
    });

    it('injects the script only once for parallel calls', async () => {
        const loadGooglePayClient = await importLoader();

        const first = loadGooglePayClient(config);
        const second = loadGooglePayClient(config);

        installGooglePayLibrary();
        appendedScript().dispatchEvent(new Event('load'));

        await expect(Promise.all([first, second])).resolves.toHaveLength(2);
        expect(appendChildSpy).toHaveBeenCalledOnce();
    });

    it('rejects with GooglePayError LIBRARY_LOAD_FAILED and removes the script when the library fails to load', async () => {
        const loadGooglePayClient = await importLoader();

        const promise = loadGooglePayClient(config);
        const script = appendedScript();
        const removeSpy = vi.spyOn(script, 'remove');

        script.dispatchEvent(new Event('error'));

        await expect(promise).rejects.toMatchObject({
            code: SdkErrorType.GOOGLE_PAY_ERROR,
            message: 'Failed to load Google Pay library',
            reason: GooglePayErrorReason.LIBRARY_LOAD_FAILED,
        });
        expect(removeSpy).toHaveBeenCalledOnce();
    });

    it('rejects with GooglePayError LIBRARY_UNAVAILABLE when the script loads without the Google Pay API', async () => {
        const loadGooglePayClient = await importLoader();

        const promise = loadGooglePayClient(config);

        appendedScript().dispatchEvent(new Event('load'));

        await expect(promise).rejects.toMatchObject({
            code: SdkErrorType.GOOGLE_PAY_ERROR,
            message: 'Google Pay library loaded without the Google Pay API',
            reason: GooglePayErrorReason.LIBRARY_UNAVAILABLE,
        });
    });

    it('rejects with GooglePayError LIBRARY_LOAD_TIMEOUT when the library does not load within 10 seconds', async () => {
        vi.useFakeTimers();
        const loadGooglePayClient = await importLoader();

        const promise = loadGooglePayClient(config);
        const removeSpy = vi.spyOn(appendedScript(), 'remove');

        vi.advanceTimersByTime(10_000);

        await expect(promise).rejects.toMatchObject({
            code: SdkErrorType.GOOGLE_PAY_ERROR,
            message: 'Loading the Google Pay library timed out',
            reason: GooglePayErrorReason.LIBRARY_LOAD_TIMEOUT,
        });
        expect(removeSpy).toHaveBeenCalledOnce();
    });

    it('retries loading the library after a failure', async () => {
        const loadGooglePayClient = await importLoader();

        const failed = loadGooglePayClient(config);

        appendedScript(0).dispatchEvent(new Event('error'));
        await expect(failed).rejects.toMatchObject({ code: SdkErrorType.GOOGLE_PAY_ERROR });

        const retried = loadGooglePayClient(config);

        installGooglePayLibrary();
        appendedScript(1).dispatchEvent(new Event('load'));

        await expect(retried).resolves.toBeInstanceOf(FakePaymentsClient);
        expect(appendChildSpy).toHaveBeenCalledTimes(2);
    });
});
