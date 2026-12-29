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

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DefaultGooglePayService } from '../../../../src/infrastructure/googlePay/DefaultGooglePayService';
import { buildGooglePayRequests } from '../../../../src/infrastructure/googlePay/GooglePayRequestBuilder';
import type { GooglePayClientCallbacks } from '../../../../src/infrastructure/googlePay/GooglePayClientLoader';
import {
    ConfigurationError,
    GooglePayButtonSizeMode,
    GooglePayCheckoutOption,
    type GooglePayConfig,
    GooglePayDisplayItemType,
    GooglePayError,
    GooglePayCallbackTrigger,
    GooglePaySheetErrorReason,
    GooglePayTotalStatus,
    type PaymentContextWithAmount,
    PaymentProduct320SpecificData,
} from '../../../../src';
import type {
    GoogleButtonOptions,
    GoogleIntermediatePaymentData,
    GooglePaymentData,
    GooglePaymentsClient,
} from '../../../../src/infrastructure/googlePay/GooglePayTypes';

const specificData = new PaymentProduct320SpecificData(['MASTERCARD', 'VISA'], 'worldlineingenicoogone');

const context: PaymentContextWithAmount = {
    countryCode: 'NL',
    amountOfMoney: { amount: 1000, currencyCode: 'EUR' },
};

const baseConfig: GooglePayConfig = {
    pspid: 'TestPSPID',
    merchantName: 'Test Merchant',
};

const displayConfig: Partial<GooglePayConfig> = {
    displayItems: [{ label: 'Subtotal', type: GooglePayDisplayItemType.SUBTOTAL, amount: 1000 }],
    totalLabel: 'Total',
};

const shippingOptions = [
    { id: 'standard', label: 'Standard' },
    { id: 'express', label: 'Express' },
];

const paymentData: GooglePaymentData = {
    paymentMethodData: { description: 'Visa •••• 1111', tokenizationData: { token: 'google-token' } },
};

const paymentResult = {
    encryptedPaymentData: 'google-token',
    cardDescription: 'Visa •••• 1111',
    total: { amount: 1000, currencyCode: 'EUR' },
};

const DEFAULT_SHEET_ERROR_MESSAGE = 'The payment could not be completed. Please try again.';

/** Fake Google PaymentsClient: every createButton() call returns a new button and keeps its onClick. */
function createFakeClient() {
    const buttons: HTMLButtonElement[] = [];
    let onClick: (() => void) | undefined;

    const client = {
        isReadyToPay: vi.fn().mockResolvedValue({ result: true }),
        createButton: vi.fn((options: GoogleButtonOptions) => {
            const button = document.createElement('button');

            onClick = options.onClick;
            buttons.push(button);

            return button;
        }),
        loadPaymentData: vi.fn().mockResolvedValue(paymentData),
    };

    return { client, buttons, click: () => onClick?.() };
}

/** Creates a service with the fake client injected through the loader, so pay.js is never loaded. */
function makeService(config: Partial<GooglePayConfig> = {}) {
    const fake = createFakeClient();
    const loadClient = vi.fn().mockResolvedValue(fake.client as GooglePaymentsClient);
    const fullConfig = { ...baseConfig, ...config };
    const service = new DefaultGooglePayService(specificData, context, fullConfig, loadClient);

    return { service, loadClient, fake, config: fullConfig };
}

function getCallbacks(loadClient: ReturnType<typeof vi.fn>): GooglePayClientCallbacks {
    return loadClient.mock.calls[0]?.[1] as GooglePayClientCallbacks;
}

function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });

    return { promise, resolve, reject };
}

const flushPromises = async () => {
    for (let i = 0; i < 10; i++) {
        await Promise.resolve();
    }
};

let container: HTMLDivElement;

beforeEach(() => {
    container = document.createElement('div');
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('mount()', () => {
    it('resolves once the Google Pay button is created and attached', async () => {
        const { service, fake } = makeService();

        await expect(service.mount(container)).resolves.toBeUndefined();
        expect(container.contains(fake.buttons[0] ?? null)).toBe(true);
    });

    it('checks availability with the isReadyToPay request built from specificData, context and config', async () => {
        const { service, fake, config } = makeService();

        await service.mount(container);

        expect(fake.client.isReadyToPay).toHaveBeenCalledWith(
            buildGooglePayRequests(specificData, context, config).isReadyToPayRequest,
        );
    });

    it('creates the button with the button options and an onClick handler', async () => {
        const { service, fake, config } = makeService({ button: { sizeMode: GooglePayButtonSizeMode.FILL } });

        await service.mount(container);

        expect(fake.client.createButton).toHaveBeenCalledWith({
            ...buildGooglePayRequests(specificData, context, config).buttonOptions,
            onClick: expect.any(Function),
        });
    });

    it('loads the client without callbacks when neither authorizePayment nor updatePaymentData is set', async () => {
        const { service, loadClient, config } = makeService();

        await service.mount(container);

        expect(loadClient).toHaveBeenCalledWith(config, undefined);
    });

    it('rejects with GooglePayError without emitting paymentError when Google Pay is not available', async () => {
        const errorHandler = vi.fn();
        const { service, fake } = makeService();

        fake.client.isReadyToPay.mockResolvedValue({ result: false });
        service.on('paymentError', errorHandler);

        const call = service.mount(container);

        await expect(call).rejects.toBeInstanceOf(GooglePayError);
        await expect(call).rejects.toThrow('Google Pay is not available for this customer.');
        await expect(call).rejects.toMatchObject({ metadata: { reason: 'NOT_AVAILABLE' } });
        expect(fake.client.createButton).not.toHaveBeenCalled();
        expect(errorHandler).not.toHaveBeenCalled();
    });

    it('rejects with GooglePayError when isReadyToPay rejects with a Google error', async () => {
        const { service, fake } = makeService();

        fake.client.isReadyToPay.mockRejectedValue({ statusCode: 'DEVELOPER_ERROR', statusMessage: 'Invalid request' });

        const error = await service.mount(container).catch((reason: unknown) => reason);

        expect(error).toBeInstanceOf(GooglePayError);
        expect(error).toMatchObject({ message: 'Invalid request', metadata: { reason: 'DEVELOPER_ERROR' } });
    });

    it('rejects with GooglePayError when isReadyToPay rejects with any other error', async () => {
        const { service, fake } = makeService();

        fake.client.isReadyToPay.mockRejectedValue(new Error('Network failure'));

        const call = service.mount(container);

        await expect(call).rejects.toBeInstanceOf(GooglePayError);
        await expect(call).rejects.toThrow('Network failure');
    });

    it('rejects with ConfigurationError without loading the client when the config is invalid', async () => {
        const { service, loadClient } = makeService({ pspid: '' });

        const call = service.mount(container);

        await expect(call).rejects.toBeInstanceOf(ConfigurationError);
        await expect(call).rejects.toThrow('Google Pay pspid is required.');
        expect(loadClient).not.toHaveBeenCalled();
    });

    it('passes a ConfigurationError from the loader through unchanged', async () => {
        const { service, loadClient } = makeService();
        const loaderError = new ConfigurationError('Failed to load Google Pay library');

        loadClient.mockRejectedValue(loaderError);

        await expect(service.mount(container)).rejects.toBe(loaderError);
    });

    it('rejects with ConfigurationError when the loader rejects with an error that is not an SdkError', async () => {
        const { service, loadClient } = makeService();

        loadClient.mockRejectedValue(new Error('unexpected'));

        const call = service.mount(container);

        await expect(call).rejects.toBeInstanceOf(ConfigurationError);
        await expect(call).rejects.toThrow('Failed to initialize Google Pay component');
    });

    it('rejects with ConfigurationError when createButton throws', async () => {
        const { service, fake } = makeService();

        fake.client.createButton.mockImplementation(() => {
            throw new Error('button failed');
        });

        const call = service.mount(container);

        await expect(call).rejects.toBeInstanceOf(ConfigurationError);
        await expect(call).rejects.toThrow('Failed to initialize Google Pay component');
        expect(container.childElementCount).toBe(0);
    });

    it('creates a second button when mounted twice into the same container', async () => {
        const { service, fake } = makeService();

        await service.mount(container);
        await service.mount(container);

        expect(fake.buttons).toHaveLength(2);
        expect(container.childElementCount).toBe(2);
    });
});

describe('unmount()', () => {
    it('removes the button from the container', async () => {
        const { service } = makeService();

        await service.mount(container);
        service.unmount();

        expect(container.childElementCount).toBe(0);
    });

    it('allows remounting after unmount', async () => {
        const { service, fake } = makeService();

        await service.mount(container);
        service.unmount();

        const secondContainer = document.createElement('div');

        await service.mount(secondContainer);

        expect(secondContainer.contains(fake.buttons[1] ?? null)).toBe(true);
    });

    it('does not throw when called before mount() has ever completed', () => {
        const { service } = makeService();

        expect(() => service.unmount()).not.toThrow();
    });

    it('does not throw when called twice in a row', async () => {
        const { service } = makeService();

        await service.mount(container);
        service.unmount();

        expect(() => service.unmount()).not.toThrow();
    });
});

describe('on()', () => {
    it('returns the service instance for fluent chaining', () => {
        const { service } = makeService();

        expect(service.on('paymentSuccess', vi.fn())).toBe(service);
    });

    it('replaces previous handler when called twice for the same event', async () => {
        const firstHandler = vi.fn();
        const secondHandler = vi.fn();
        const { service, fake } = makeService();

        service.on('paymentSuccess', firstHandler).on('paymentSuccess', secondHandler);
        await service.mount(container);

        fake.click();
        await flushPromises();

        expect(firstHandler).not.toHaveBeenCalled();
        expect(secondHandler).toHaveBeenCalledOnce();
    });
});

describe('payment sheet', () => {
    it('loads the payment data with the payment data request on click', async () => {
        const { service, fake, config } = makeService();

        await service.mount(container);
        fake.click();
        await flushPromises();

        expect(fake.client.loadPaymentData).toHaveBeenCalledWith(
            buildGooglePayRequests(specificData, context, config).paymentDataRequest,
        );
    });

    it('ignores a second click while the payment sheet is open, and accepts a click after the outcome', async () => {
        const { service, fake } = makeService();
        const sheet = deferred<GooglePaymentData>();

        fake.client.loadPaymentData.mockReturnValueOnce(sheet.promise);
        await service.mount(container);

        fake.click();
        fake.click();

        expect(fake.client.loadPaymentData).toHaveBeenCalledOnce();

        sheet.resolve(paymentData);
        await flushPromises();
        fake.click();

        expect(fake.client.loadPaymentData).toHaveBeenCalledTimes(2);
    });
});

describe('event forwarding', () => {
    it('forwards paymentSuccess event to handler with mapped result', async () => {
        const successHandler = vi.fn();
        const { service, fake } = makeService();

        service.on('paymentSuccess', successHandler);
        await service.mount(container);

        fake.click();
        await flushPromises();

        expect(successHandler).toHaveBeenCalledWith(paymentResult);
    });

    it('forwards paymentCancel event to handler when the customer closes the payment sheet', async () => {
        const cancelHandler = vi.fn();
        const errorHandler = vi.fn();
        const { service, fake } = makeService();

        fake.client.loadPaymentData.mockRejectedValue({ statusCode: 'CANCELED' });
        service.on('paymentCancel', cancelHandler).on('paymentError', errorHandler);
        await service.mount(container);

        fake.click();
        await flushPromises();

        expect(cancelHandler).toHaveBeenCalledOnce();
        expect(errorHandler).not.toHaveBeenCalled();
    });

    it('forwards paymentError event to handler with mapped GooglePayError for any other failure', async () => {
        const errorHandler = vi.fn();
        const { service, fake } = makeService();

        fake.client.loadPaymentData.mockRejectedValue({ statusCode: 'DEVELOPER_ERROR', statusMessage: 'Bad request' });
        service.on('paymentError', errorHandler);
        await service.mount(container);

        fake.click();
        await flushPromises();

        const error = errorHandler.mock.calls[0]?.[0] as GooglePayError;

        expect(error).toBeInstanceOf(GooglePayError);
        expect(error.message).toBe('Bad request');
        expect(error.metadata).toEqual({ reason: 'DEVELOPER_ERROR' });
    });

    it.each([
        ['success', (sheet: ReturnType<typeof deferred<GooglePaymentData>>) => sheet.resolve(paymentData)],
        ['failure', (sheet: ReturnType<typeof deferred<GooglePaymentData>>) => sheet.reject(new Error('failed'))],
    ])('does not forward events after unmount (%s)', async (_outcome, settle) => {
        const successHandler = vi.fn();
        const errorHandler = vi.fn();
        const { service, fake } = makeService();
        const sheet = deferred<GooglePaymentData>();

        fake.client.loadPaymentData.mockReturnValueOnce(sheet.promise);
        service.on('paymentSuccess', successHandler).on('paymentError', errorHandler);
        await service.mount(container);

        fake.click();
        service.unmount();
        settle(sheet);
        await flushPromises();

        expect(successHandler).not.toHaveBeenCalled();
        expect(errorHandler).not.toHaveBeenCalled();
    });

    it('does not forward events when no handler is registered', async () => {
        const { service, fake } = makeService();

        await service.mount(container);
        fake.click();

        await expect(flushPromises()).resolves.toBeUndefined();
    });
});

describe('handler isolation', () => {
    it('still dispatches to other event handlers after a throwing handler is isolated', async () => {
        vi.useFakeTimers();

        const successHandler = vi.fn();
        const { service, fake } = makeService();

        service.on('paymentError', () => {
            throw new Error('handler bug');
        });
        service.on('paymentSuccess', successHandler);

        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        await service.mount(container);

        fake.client.loadPaymentData.mockRejectedValueOnce(new Error('failed'));
        fake.click();
        await flushPromises();
        fake.click();
        await flushPromises();

        expect(successHandler).toHaveBeenCalledOnce();
        expect(consoleErrorSpy).toHaveBeenCalledWith(
            'Google Pay: a registered event handler threw an error.',
            expect.objectContaining({ message: 'handler bug' }),
        );
    });
});

describe('handler lifecycle', () => {
    it('handlers registered before mount survive unmount and work on remount', async () => {
        const handler = vi.fn();
        const { service, fake } = makeService();

        service.on('paymentSuccess', handler);
        await service.mount(container);
        service.unmount();

        const secondContainer = document.createElement('div');

        await service.mount(secondContainer);
        fake.click();
        await flushPromises();

        expect(handler).toHaveBeenCalledOnce();
    });
});

describe('authorizePayment', () => {
    const authorizeConfig = (authorizePayment: GooglePayConfig['authorizePayment']) => ({
        ...displayConfig,
        authorizePayment,
    });

    beforeEach(() => {
        vi.useFakeTimers();
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    it('registers only onPaymentAuthorized, with the merchant info, when only authorizePayment is set', async () => {
        const { service, loadClient } = makeService(authorizeConfig(vi.fn()));

        await service.mount(container);

        const callbacks = getCallbacks(loadClient);

        expect(callbacks.merchantInfo).toEqual({ merchantName: 'Test Merchant' });
        expect(callbacks.paymentDataCallbacks.onPaymentAuthorized).toEqual(expect.any(Function));
        expect(callbacks.paymentDataCallbacks.onPaymentDataChanged).toBeUndefined();
    });

    it('passes the payment result to authorizePayment, maps success to SUCCESS and sends paymentSuccess without the token', async () => {
        const authorizePayment = vi.fn().mockResolvedValue({ success: true });
        const successHandler = vi.fn();
        const { service, loadClient, fake } = makeService(authorizeConfig(authorizePayment));
        const { encryptedPaymentData: _token, ...paymentResultWithoutToken } = paymentResult;

        service.on('paymentSuccess', successHandler);
        await service.mount(container);

        const result = await getCallbacks(loadClient).paymentDataCallbacks.onPaymentAuthorized?.(paymentData);

        expect(authorizePayment).toHaveBeenCalledWith(paymentResult);
        expect(result).toEqual({ transactionState: 'SUCCESS' });

        fake.click();
        await flushPromises();

        expect(successHandler).toHaveBeenCalledWith(paymentResultWithoutToken);
    });

    it('maps a failed result to ERROR with the merchant message', async () => {
        const authorizePayment = vi.fn().mockResolvedValue({
            success: false,
            reason: GooglePaySheetErrorReason.PAYMENT_DATA_INVALID,
            message: 'Card declined.',
        });
        const { service, loadClient } = makeService(authorizeConfig(authorizePayment));

        await service.mount(container);

        await expect(getCallbacks(loadClient).paymentDataCallbacks.onPaymentAuthorized?.(paymentData)).resolves.toEqual(
            {
                transactionState: 'ERROR',
                error: { reason: 'PAYMENT_DATA_INVALID', message: 'Card declined.', intent: 'PAYMENT_AUTHORIZATION' },
            },
        );
    });

    it.each([
        ['throws', () => Promise.reject(new Error('merchant bug'))],
        ['returns an invalid result', () => Promise.resolve({})],
        ['returns a failed result without a message', () => Promise.resolve({ success: false })],
    ])(
        'returns the default sheet error and logs the error, without paymentError, when authorizePayment %s',
        async (_case, authorizePayment) => {
            const errorHandler = vi.fn();
            const { service, loadClient } = makeService(
                authorizeConfig(authorizePayment as unknown as GooglePayConfig['authorizePayment']),
            );

            service.on('paymentError', errorHandler);
            await service.mount(container);

            await expect(
                getCallbacks(loadClient).paymentDataCallbacks.onPaymentAuthorized?.(paymentData),
            ).resolves.toEqual({
                transactionState: 'ERROR',
                error: { reason: 'OTHER_ERROR', message: DEFAULT_SHEET_ERROR_MESSAGE, intent: 'PAYMENT_AUTHORIZATION' },
            });
            expect(console.error).toHaveBeenCalledOnce();
            expect(errorHandler).not.toHaveBeenCalled();
        },
    );

    it('returns the default sheet error without calling authorizePayment after unmount', async () => {
        const authorizePayment = vi.fn();
        const { service, loadClient } = makeService(authorizeConfig(authorizePayment));

        await service.mount(container);
        service.unmount();

        await expect(getCallbacks(loadClient).paymentDataCallbacks.onPaymentAuthorized?.(paymentData)).resolves.toEqual(
            {
                transactionState: 'ERROR',
                error: { reason: 'OTHER_ERROR', message: DEFAULT_SHEET_ERROR_MESSAGE, intent: 'PAYMENT_AUTHORIZATION' },
            },
        );
        expect(authorizePayment).not.toHaveBeenCalled();
    });
});

describe('updatePaymentData', () => {
    const authorizePayment = vi.fn();

    const shippingConfig = (updatePaymentData: GooglePayConfig['updatePaymentData']) => ({
        ...displayConfig,
        authorizePayment,
        updatePaymentData,
        shipping: { options: shippingOptions },
    });

    const optionChange: GoogleIntermediatePaymentData = {
        callbackTrigger: 'SHIPPING_OPTION',
        shippingOptionData: { id: 'express' },
    };

    beforeEach(() => {
        vi.useFakeTimers();
        vi.spyOn(console, 'error').mockImplementation(() => {});
        authorizePayment.mockReset().mockResolvedValue({ success: true });
    });

    async function openSheet(config: Partial<GooglePayConfig>) {
        const made = makeService(config);
        const sheet = deferred<GooglePaymentData>();

        made.fake.client.loadPaymentData.mockReturnValueOnce(sheet.promise);
        await made.service.mount(container);
        made.fake.click();

        return { ...made, sheet, callbacks: getCallbacks(made.loadClient).paymentDataCallbacks };
    }

    it('registers both callbacks when updatePaymentData and authorizePayment are set', async () => {
        const { callbacks } = await openSheet(shippingConfig(vi.fn().mockResolvedValue({})));

        expect(callbacks.onPaymentAuthorized).toEqual(expect.any(Function));
        expect(callbacks.onPaymentDataChanged).toEqual(expect.any(Function));
    });

    it('registers only onPaymentDataChanged when only updatePaymentData is set', async () => {
        const { callbacks } = await openSheet({ updatePaymentData: vi.fn(), offers: [] });

        expect(callbacks.onPaymentAuthorized).toBeUndefined();
        expect(callbacks.onPaymentDataChanged).toEqual(expect.any(Function));
    });

    it('passes the mapped change to updatePaymentData', async () => {
        const updatePaymentData = vi.fn().mockResolvedValue({});
        const { callbacks } = await openSheet(shippingConfig(updatePaymentData));

        await callbacks.onPaymentDataChanged?.(optionChange);

        expect(updatePaymentData).toHaveBeenCalledWith({
            callbackTrigger: GooglePayCallbackTrigger.SHIPPING_OPTION,
            shippingOptionId: 'express',
        });
    });

    it('maps the update to the Google update', async () => {
        const updatePaymentData = vi.fn().mockResolvedValue({
            total: 2000,
            totalStatus: GooglePayTotalStatus.ESTIMATED,
            displayItems: [{ label: 'Shipping', type: GooglePayDisplayItemType.SHIPPING_OPTION, amount: 1000 }],
            shippingOptions: [{ id: 'pickup', label: 'Pickup point' }],
            offers: [{ redemptionCode: 'SAVE10', description: '10% off' }],
            error: { reason: GooglePaySheetErrorReason.SHIPPING_OPTION_INVALID, message: 'Not available.' },
        });
        const { callbacks } = await openSheet(shippingConfig(updatePaymentData));

        await expect(callbacks.onPaymentDataChanged?.(optionChange)).resolves.toEqual({
            newTransactionInfo: {
                totalPriceStatus: 'ESTIMATED',
                totalPrice: '20.00',
                currencyCode: 'EUR',
                countryCode: 'NL',
                displayItems: [{ label: 'Shipping', type: 'SHIPPING_OPTION', price: '10.00' }],
                totalPriceLabel: 'Total',
            },
            newShippingOptionParameters: { shippingOptions: [{ id: 'pickup', label: 'Pickup point' }] },
            newOfferInfo: { offers: [{ redemptionCode: 'SAVE10', description: '10% off' }] },
            error: { reason: 'SHIPPING_OPTION_INVALID', message: 'Not available.', intent: 'SHIPPING_OPTION' },
        });
    });

    it('returns an empty Google update when the update changes nothing', async () => {
        const { callbacks } = await openSheet(shippingConfig(vi.fn().mockResolvedValue({})));

        await expect(callbacks.onPaymentDataChanged?.(optionChange)).resolves.toEqual({});
    });

    it('keeps the last successful total in the result and keeps what an update does not send', async () => {
        const updatePaymentData = vi
            .fn()
            .mockResolvedValueOnce({ total: 2000 })
            .mockResolvedValueOnce({ offers: [{ redemptionCode: 'SAVE10', description: '10% off' }] })
            .mockResolvedValueOnce({
                error: { reason: GooglePaySheetErrorReason.SHIPPING_ADDRESS_UNSERVICEABLE, message: 'No delivery.' },
            });
        const { callbacks } = await openSheet(shippingConfig(updatePaymentData));

        await callbacks.onPaymentDataChanged?.(optionChange);
        await callbacks.onPaymentDataChanged?.(optionChange);
        await callbacks.onPaymentDataChanged?.({ callbackTrigger: 'SHIPPING_ADDRESS' });
        await callbacks.onPaymentAuthorized?.(paymentData);

        expect(authorizePayment).toHaveBeenCalledWith({
            ...paymentResult,
            total: { amount: 2000, currencyCode: 'EUR' },
            offers: [{ redemptionCode: 'SAVE10', description: '10% off' }],
        });
    });

    it('takes the shipping option from the Google payment data, also after a failed update for that option', async () => {
        const updatePaymentData = vi.fn().mockResolvedValue({
            error: { reason: GooglePaySheetErrorReason.SHIPPING_OPTION_INVALID, message: 'Not available.' },
        });
        const { callbacks } = await openSheet(shippingConfig(updatePaymentData));

        await callbacks.onPaymentDataChanged?.(optionChange);
        await callbacks.onPaymentAuthorized?.({ ...paymentData, shippingOptionData: { id: 'express' } });

        expect(authorizePayment).toHaveBeenCalledWith({ ...paymentResult, shippingOptionId: 'express' });
    });

    it('resets the sheet state on a new click', async () => {
        const updatePaymentData = vi.fn().mockResolvedValue({ total: 2000 });
        const { callbacks, sheet, fake } = await openSheet(shippingConfig(updatePaymentData));

        await callbacks.onPaymentDataChanged?.(optionChange);
        sheet.resolve(paymentData);
        await flushPromises();

        fake.click();
        await callbacks.onPaymentAuthorized?.(paymentData);

        expect(authorizePayment).toHaveBeenLastCalledWith(paymentResult);
    });

    it.each([
        ['throws', () => Promise.reject(new Error('merchant bug'))],
        ['returns null', () => Promise.resolve(null)],
        ['returns a negative total', () => Promise.resolve({ total: -1 })],
        ['returns a total that is not a number', () => Promise.resolve({ total: '30' })],
        ['returns an invalid error', () => Promise.resolve({ error: { reason: 'UNKNOWN', message: 'Error' } })],
    ])(
        'returns the default sheet error, logs the error and keeps the state when updatePaymentData %s',
        async (_case, updatePaymentData) => {
            const errorHandler = vi.fn();
            const { service, callbacks } = await openSheet(
                shippingConfig(updatePaymentData as GooglePayConfig['updatePaymentData']),
            );

            service.on('paymentError', errorHandler);

            await expect(callbacks.onPaymentDataChanged?.(optionChange)).resolves.toEqual({
                error: { reason: 'OTHER_ERROR', message: DEFAULT_SHEET_ERROR_MESSAGE, intent: 'SHIPPING_OPTION' },
            });
            expect(console.error).toHaveBeenCalledOnce();
            expect(errorHandler).not.toHaveBeenCalled();

            await callbacks.onPaymentAuthorized?.(paymentData);

            expect(authorizePayment).toHaveBeenCalledWith(paymentResult);
        },
    );

    it('returns the default sheet error when the update sets totalStatus ESTIMATED with COMPLETE_IMMEDIATE_PURCHASE', async () => {
        const updatePaymentData = vi.fn().mockResolvedValue({ totalStatus: GooglePayTotalStatus.ESTIMATED });
        const { callbacks } = await openSheet({
            ...shippingConfig(updatePaymentData),
            checkoutOption: GooglePayCheckoutOption.COMPLETE_IMMEDIATE_PURCHASE,
        });

        await expect(callbacks.onPaymentDataChanged?.(optionChange)).resolves.toEqual({
            error: { reason: 'OTHER_ERROR', message: DEFAULT_SHEET_ERROR_MESSAGE, intent: 'SHIPPING_OPTION' },
        });
    });

    it('returns the default sheet error when the update has an unsupported totalStatus', async () => {
        const updatePaymentData = vi.fn().mockResolvedValue({ totalStatus: 'DONE' });
        const { callbacks } = await openSheet(shippingConfig(updatePaymentData));

        await expect(callbacks.onPaymentDataChanged?.(optionChange)).resolves.toEqual({
            error: { reason: 'OTHER_ERROR', message: DEFAULT_SHEET_ERROR_MESSAGE, intent: 'SHIPPING_OPTION' },
        });
    });

    it('returns the default sheet error without calling updatePaymentData after unmount', async () => {
        const updatePaymentData = vi.fn();
        const { service, callbacks } = await openSheet(shippingConfig(updatePaymentData));

        service.unmount();

        await expect(callbacks.onPaymentDataChanged?.(optionChange)).resolves.toEqual({
            error: { reason: 'OTHER_ERROR', message: DEFAULT_SHEET_ERROR_MESSAGE, intent: 'SHIPPING_OPTION' },
        });
        expect(updatePaymentData).not.toHaveBeenCalled();
    });
});
