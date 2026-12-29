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

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getConfiguration, getSessionDetails } from '../setup';
import {
    ConfigurationError,
    type GooglePayConfig,
    GooglePayError,
    type GooglePayInstance,
    init,
    type OnlinePaymentSdk,
    PaymentRequest,
} from '../../../src';
import { paymentContextWithAmount } from '../../__fixtures__/payment-context';
import { GOOGLE_PAY_ID } from '../../__fixtures__/payment_ids';
import { getApiClientSpyMock } from '../utils';
import { DefaultApiClient } from '../../../src/infrastructure/DefaultApiClient';
import { normalize } from '../../../src/facade/SessionDataNormalizer';
import type { PaymentProductDto } from '../../../src/infrastructure/apiModels/paymentProduct/PaymentProductDto';
import type {
    GoogleButtonOptions,
    GoogleIsReadyToPayRequest,
    GooglePaymentDataRequest,
    GooglePaymentOptions,
    GooglePayWindow,
} from '../../../src/infrastructure/googlePay/GooglePayTypes';

/** Google's pay.js needs a real browser, so the Google Pay API is replaced by a fake client. */
class FakePaymentsClient {
    static instances: FakePaymentsClient[] = [];
    static readyToPay = true;

    onClick?: () => void;
    readonly isReadyToPay = vi.fn((_request: GoogleIsReadyToPayRequest) =>
        Promise.resolve({ result: FakePaymentsClient.readyToPay }),
    );
    readonly loadPaymentData = vi.fn((_request: GooglePaymentDataRequest) =>
        Promise.resolve({ paymentMethodData: { tokenizationData: { token: GOOGLE_PAY_TOKEN } } }),
    );
    readonly createButton = vi.fn((options: GoogleButtonOptions) => {
        this.onClick = options.onClick;

        return document.createElement('button');
    });

    constructor(readonly options: GooglePaymentOptions) {
        FakePaymentsClient.instances.push(this);
    }
}

const GOOGLE_PAY_TOKEN = JSON.stringify({
    signature: 'MEUCIQDexampleSignature',
    intermediateSigningKey: { signedKey: '{"keyValue":"example"}', signatures: ['MEQCIexample'] },
    protocolVersion: 'ECv2',
    signedMessage: '{"encryptedMessage":"example","ephemeralPublicKey":"example","tag":"example"}',
});

describe('sdk.googlePay (fake Google Pay API, real payment product 320)', () => {
    const CONTAINER_ID = 'google-pay-container';
    const CONFIG: GooglePayConfig = { pspid: 'TestPSPID', merchantName: 'Test Merchant' };

    let session: OnlinePaymentSdk;
    let api: GooglePayInstance | undefined;
    let container: HTMLDivElement;
    let apiClientSpy: ReturnType<typeof getApiClientSpyMock> | undefined;
    let productDto: PaymentProductDto;

    const lastClient = () => FakePaymentsClient.instances[FakePaymentsClient.instances.length - 1];

    const mockDisabledProduct = () => {
        apiClientSpy = getApiClientSpyMock('getWithContext', {
            ...productDto,
            paymentProduct320SpecificData: undefined,
        });
    };

    beforeAll(async () => {
        const { clientApiUrl, customerId, clientSessionId } = normalize(getSessionDetails());
        const apiClient = new DefaultApiClient(clientApiUrl, customerId, clientSessionId, 'test-identifier');

        const response = await apiClient.getWithContext<PaymentProductDto>(
            `products/${GOOGLE_PAY_ID}`,
            paymentContextWithAmount,
            { useCacheBuster: true },
        );

        productDto = response.data;
    });

    beforeEach(() => {
        session = init(getSessionDetails(), getConfiguration());

        FakePaymentsClient.instances = [];
        FakePaymentsClient.readyToPay = true;
        (window as GooglePayWindow).google = {
            payments: { api: { PaymentsClient: FakePaymentsClient as never } },
        };

        container = document.createElement('div');
        container.id = CONTAINER_ID;
        document.body.appendChild(container);
    });

    afterEach(() => {
        try {
            api?.unmount();
        } catch {
            // Failure-path tests never obtain a mounted handle, so there is nothing to unmount.
        }

        api = undefined;
        container.remove();
        delete (window as GooglePayWindow).google;
        apiClientSpy?.mockRestore();
        apiClientSpy = undefined;
    });

    describe('service availability', () => {
        it('rejects with GooglePayError NOT_AVAILABLE without paymentError when Google Pay is not enabled for the session', async () => {
            mockDisabledProduct();

            const errors: Error[] = [];
            const component = session.googlePay(paymentContextWithAmount).config(CONFIG);
            component.on('paymentError', (error) => errors.push(error));

            const rejection = await component.mount(CONTAINER_ID).catch((error) => error);

            expect(rejection).toBeInstanceOf(GooglePayError);
            expect(rejection.message).toBe('Google Pay is not available for this session.');
            expect(rejection.reason).toBe('NOT_AVAILABLE');
            expect(errors).toEqual([]);
            expect(FakePaymentsClient.instances).toHaveLength(0);
        });

        it('rejects with GooglePayError NOT_AVAILABLE when Google Pay is not available for the customer', async () => {
            FakePaymentsClient.readyToPay = false;

            const rejection = await session
                .googlePay(paymentContextWithAmount)
                .config(CONFIG)
                .mount(CONTAINER_ID)
                .catch((error) => error);

            expect(rejection).toBeInstanceOf(GooglePayError);
            expect(rejection.message).toBe('Google Pay is not available for this customer.');
            expect(rejection.metadata).toEqual({ reason: 'NOT_AVAILABLE' });
            expect(container.childElementCount).toBe(0);
        });
    });

    describe('configuration validation', () => {
        it('rejects with ConfigurationError when no configuration is set', async () => {
            const rejection = await session
                .googlePay(paymentContextWithAmount)
                .mount(CONTAINER_ID)
                .catch((error) => error);

            expect(rejection).toBeInstanceOf(ConfigurationError);
            expect(rejection.message).toBe('Google Pay configuration is required.');
        });

        it('rejects with ConfigurationError for an invalid configuration, before the Google Pay client is created', async () => {
            const rejection = await session
                .googlePay(paymentContextWithAmount)
                .config({ ...CONFIG, pspid: '' })
                .mount(CONTAINER_ID)
                .catch((error) => error);

            expect(rejection).toBeInstanceOf(ConfigurationError);
            expect(rejection.message).toBe('Google Pay pspid is required.');
            expect(FakePaymentsClient.instances).toHaveLength(0);
        });
    });

    describe('mount() / unmount() lifecycle', () => {
        it('mounts the Google Pay button, with the networks and gateway the API returned', async () => {
            const successHandler = vi.fn();

            api = await session
                .googlePay(paymentContextWithAmount)
                .config(CONFIG)
                .on('paymentSuccess', successHandler)
                .mount(CONTAINER_ID);

            const client = lastClient();
            const networks = productDto.paymentProduct320SpecificData?.networks;

            expect(container.querySelector('button')).not.toBeNull();
            expect(client?.isReadyToPay.mock.calls[0]?.[0].allowedPaymentMethods[0]?.parameters).toMatchObject({
                allowedCardNetworks: networks,
            });

            client?.onClick?.();
            await vi.waitFor(() => expect(successHandler).toHaveBeenCalled());

            expect(client?.loadPaymentData.mock.calls[0]?.[0]).toMatchObject({
                merchantInfo: { merchantName: 'Test Merchant' },
                allowedPaymentMethods: [
                    {
                        parameters: { allowedCardNetworks: networks },
                        tokenizationSpecification: {
                            type: 'PAYMENT_GATEWAY',
                            parameters: {
                                gateway: productDto.paymentProduct320SpecificData?.gateway,
                                gatewayMerchantId: 'TestPSPID',
                            },
                        },
                    },
                ],
                transactionInfo: { totalPrice: '10.00', currencyCode: 'EUR', countryCode: 'NL' },
            });
            expect(successHandler).toHaveBeenCalledWith({
                encryptedPaymentData: GOOGLE_PAY_TOKEN,
                total: { amount: 1000, currencyCode: 'EUR' },
            });
        });

        it('removes the button from the container on unmount()', async () => {
            api = await session.googlePay(paymentContextWithAmount).config(CONFIG).mount(CONTAINER_ID);

            api.unmount();
            api = undefined;

            expect(container.querySelector('button')).toBeNull();
        });
    });

    describe('encrypting the Google Pay token', () => {
        it('encrypts a payment request for product 320 with the Google Pay token', async () => {
            const paymentProduct = await session.getPaymentProduct(GOOGLE_PAY_ID, paymentContextWithAmount);
            const request = new PaymentRequest(paymentProduct);

            request.setValue('encryptedPaymentData', GOOGLE_PAY_TOKEN);

            expect(request.validate().isValid).toBe(true);

            const response = await session.encryptPaymentRequest(request);

            expect(response.encryptedCustomerInput.split('.')).toHaveLength(5);
        });
    });
});
