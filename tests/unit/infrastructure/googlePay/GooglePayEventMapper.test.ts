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

import { describe, expect, it } from 'vitest';
import {
    createDefaultSheetError,
    getTriggerIntent,
    isGooglePayCancellation,
    mapAuthorizationResult,
    mapGooglePayError,
    mapPaymentDataChange,
    mapPaymentResult,
    mapSheetError,
} from '../../../../src/infrastructure/googlePay/GooglePayEventMapper';
import {
    ConfigurationError,
    type GooglePayAuthorizationResult,
    GooglePayCardFundingSource,
    GooglePayError,
    GooglePayCallbackTrigger,
    type GooglePaySheetError,
    GooglePaySheetErrorReason,
} from '../../../../src';
import type {
    GoogleIntermediatePaymentData,
    GooglePaymentData,
} from '../../../../src/infrastructure/googlePay/GooglePayTypes';

const ALL_INTENTS = ['PAYMENT_AUTHORIZATION', 'SHIPPING_ADDRESS', 'SHIPPING_OPTION', 'PAYMENT_METHOD', 'OFFER'];
const DEFAULT_SHEET_ERROR_MESSAGE = 'The payment could not be completed. Please try again.';

describe('mapGooglePayError', () => {
    it('maps a Google error to GooglePayError, preserving statusMessage and statusCode', () => {
        const error = mapGooglePayError({ statusCode: 'DEVELOPER_ERROR', statusMessage: 'Invalid merchant' });

        expect(error).toBeInstanceOf(GooglePayError);
        expect(error.message).toBe('Invalid merchant');
        expect(error.metadata).toEqual({ reason: 'DEVELOPER_ERROR' });
    });

    it('keeps the original error as the cause', () => {
        const googleError = { statusCode: 'DEVELOPER_ERROR' };
        const plainError = new Error('Network failure');

        expect(mapGooglePayError(googleError).cause).toBe(googleError);
        expect(mapGooglePayError(plainError).cause).toBe(plainError);
    });

    it('falls back to the default message when the Google error has no statusMessage', () => {
        const error = mapGooglePayError({ statusCode: 'INTERNAL_ERROR' });

        expect(error.message).toBe('Google Pay error');
        expect(error.metadata).toEqual({ reason: 'INTERNAL_ERROR' });
    });

    it('maps a plain Error to GooglePayError, preserving its message', () => {
        const error = mapGooglePayError(new Error('Network failure'));

        expect(error).toBeInstanceOf(GooglePayError);
        expect(error.message).toBe('Network failure');
        expect(error.metadata).toBeUndefined();
    });

    it('falls back to the default message for an Error without a message', () => {
        expect(mapGooglePayError(new Error('')).message).toBe('Google Pay error');
    });

    it.each(['error', undefined, null, {}, { statusCode: 500 }])(
        'maps %o to GooglePayError with the default message',
        (value) => {
            const error = mapGooglePayError(value);

            expect(error).toBeInstanceOf(GooglePayError);
            expect(error.message).toBe('Google Pay error');
            expect(error.metadata).toBeUndefined();
        },
    );
});

describe('isGooglePayCancellation', () => {
    it('returns true for a CANCELED Google error', () => {
        expect(isGooglePayCancellation({ statusCode: 'CANCELED' })).toBe(true);
    });

    it.each([{ statusCode: 'DEVELOPER_ERROR' }, new Error('CANCELED'), 'CANCELED', undefined])(
        'returns false for %o',
        (value) => {
            expect(isGooglePayCancellation(value)).toBe(false);
        },
    );
});

describe('mapPaymentResult', () => {
    const minimalPaymentData: GooglePaymentData = {
        paymentMethodData: { tokenizationData: { token: 'google-token' } },
    };

    it('maps the token and the total', () => {
        expect(mapPaymentResult(minimalPaymentData, { total: 1000 }, 'EUR')).toEqual({
            encryptedPaymentData: 'google-token',
            total: { amount: 1000, currencyCode: 'EUR' },
        });
    });

    it('maps all fields', () => {
        const paymentData: GooglePaymentData = {
            email: 'customer@example.com',
            shippingAddress: {
                name: 'Belgian User',
                address1: "Chaussée d'Etterbeek 180",
                address2: 'Floor 2',
                address3: 'Door 3',
                locality: 'Brussels',
                administrativeArea: 'Brussels-Capital',
                postalCode: '1040',
                countryCode: 'BE',
                phoneNumber: '+32 2 345 67 89',
            },
            paymentMethodData: {
                description: 'Visa •••• 1111',
                info: {
                    billingAddress: {
                        name: 'Card Holder',
                        address1: 'Main Street 1',
                        locality: 'Amsterdam',
                        postalCode: '1011',
                        countryCode: 'NL',
                    },
                },
                tokenizationData: { token: 'google-token' },
            },
            shippingOptionData: { id: 'express' },
        };
        const offers = [{ redemptionCode: 'SAVE10', description: '10% off' }];

        expect(mapPaymentResult(paymentData, { total: 2000, offers }, 'EUR')).toEqual({
            encryptedPaymentData: 'google-token',
            cardDescription: 'Visa •••• 1111',
            total: { amount: 2000, currencyCode: 'EUR' },
            email: 'customer@example.com',
            shippingAddress: {
                name: 'Belgian User',
                address1: "Chaussée d'Etterbeek 180",
                address2: 'Floor 2',
                address3: 'Door 3',
                locality: 'Brussels',
                administrativeArea: 'Brussels-Capital',
                postalCode: '1040',
                countryCode: 'BE',
                phoneNumber: '+32 2 345 67 89',
            },
            billingAddress: {
                name: 'Card Holder',
                address1: 'Main Street 1',
                locality: 'Amsterdam',
                postalCode: '1011',
                countryCode: 'NL',
            },
            shippingOptionId: 'express',
            offers,
        });
    });

    it('omits missing and empty address fields', () => {
        const result = mapPaymentResult(
            { ...minimalPaymentData, shippingAddress: { locality: 'Brussels', administrativeArea: '' } },
            { total: 1000 },
            'EUR',
        );

        expect(result.shippingAddress).toEqual({ locality: 'Brussels' });
    });

    it('omits offers when no offer is applied', () => {
        expect(mapPaymentResult(minimalPaymentData, { total: 1000, offers: [] }, 'EUR')).not.toHaveProperty('offers');
    });
});

describe('mapPaymentDataChange', () => {
    it.each([
        ['INITIALIZE', GooglePayCallbackTrigger.INITIALIZE],
        ['SHIPPING_ADDRESS', GooglePayCallbackTrigger.SHIPPING_ADDRESS],
        ['SHIPPING_OPTION', GooglePayCallbackTrigger.SHIPPING_OPTION],
        ['PAYMENT_METHOD', GooglePayCallbackTrigger.PAYMENT_METHOD],
        ['OFFER', GooglePayCallbackTrigger.OFFER],
    ])('maps the "%s" callback trigger', (googleCallbackTrigger, callbackTrigger) => {
        expect(mapPaymentDataChange({ callbackTrigger: googleCallbackTrigger })).toEqual({ callbackTrigger });
    });

    it.each([undefined, 'UNKNOWN_TRIGGER'])('maps the %o callback trigger to INITIALIZE', (callbackTrigger) => {
        expect(mapPaymentDataChange({ callbackTrigger }).callbackTrigger).toBe(GooglePayCallbackTrigger.INITIALIZE);
    });

    it('maps all fields', () => {
        const data: GoogleIntermediatePaymentData = {
            callbackTrigger: 'SHIPPING_ADDRESS',
            shippingAddress: { locality: 'Brussels', administrativeArea: '', postalCode: '1040', countryCode: 'BE' },
            shippingOptionData: { id: 'standard' },
            offerData: { redemptionCodes: ['SAVE10'] },
            paymentMethodData: {
                type: 'CARD',
                info: {
                    cardNetwork: 'VISA',
                    cardFundingSource: 'CREDIT',
                    billingAddress: {
                        locality: 'Mountain View',
                        administrativeArea: 'CA',
                        postalCode: '94043',
                        countryCode: 'US',
                    },
                },
            },
        };

        expect(mapPaymentDataChange(data)).toEqual({
            callbackTrigger: GooglePayCallbackTrigger.SHIPPING_ADDRESS,
            shippingAddress: { locality: 'Brussels', postalCode: '1040', countryCode: 'BE' },
            shippingOptionId: 'standard',
            redemptionCodes: ['SAVE10'],
            card: {
                network: 'VISA',
                fundingSource: GooglePayCardFundingSource.CREDIT,
                billingAddress: {
                    locality: 'Mountain View',
                    administrativeArea: 'CA',
                    postalCode: '94043',
                    countryCode: 'US',
                },
            },
        });
    });

    it.each([undefined, 'UNKNOWN_SOURCE'])('maps the %o card funding source to UNKNOWN', (cardFundingSource) => {
        const change = mapPaymentDataChange({
            callbackTrigger: 'PAYMENT_METHOD',
            paymentMethodData: { type: 'CARD', info: { cardFundingSource } },
        });

        expect(change.card).toEqual({ fundingSource: GooglePayCardFundingSource.UNKNOWN });
    });
});

describe('mapAuthorizationResult', () => {
    it('maps a successful result to SUCCESS', () => {
        expect(mapAuthorizationResult({ success: true }, ALL_INTENTS)).toEqual({ transactionState: 'SUCCESS' });
    });

    it('maps a failed result to ERROR with the intent of its reason', () => {
        const result = mapAuthorizationResult(
            {
                success: false,
                reason: GooglePaySheetErrorReason.SHIPPING_ADDRESS_UNSERVICEABLE,
                message: 'We do not ship to this address.',
            },
            ALL_INTENTS,
        );

        expect(result).toEqual({
            transactionState: 'ERROR',
            error: {
                reason: 'SHIPPING_ADDRESS_UNSERVICEABLE',
                message: 'We do not ship to this address.',
                intent: 'SHIPPING_ADDRESS',
            },
        });
    });

    it('maps a failed result without a reason to OTHER_ERROR with the PAYMENT_AUTHORIZATION intent', () => {
        const result = mapAuthorizationResult({ success: false, message: 'Payment declined.' }, ALL_INTENTS);

        expect(result.error).toEqual({
            reason: 'OTHER_ERROR',
            message: 'Payment declined.',
            intent: 'PAYMENT_AUTHORIZATION',
        });
    });

    it.each([undefined, null, {}, { success: 'yes' }])(
        'throws ConfigurationError for the invalid result %o',
        (value) => {
            const call = () => mapAuthorizationResult(value as unknown as GooglePayAuthorizationResult, ALL_INTENTS);

            expect(call).toThrow(ConfigurationError);
            expect(call).toThrow('Google Pay authorizePayment returned an invalid result.');
        },
    );

    it('throws ConfigurationError for a failed result without a message', () => {
        const call = () =>
            mapAuthorizationResult({ success: false } as unknown as GooglePayAuthorizationResult, ALL_INTENTS);

        expect(call).toThrow(ConfigurationError);
        expect(call).toThrow('Google Pay authorizePayment returned an invalid error.');
    });
});

describe('mapSheetError', () => {
    it.each([
        [GooglePaySheetErrorReason.SHIPPING_ADDRESS_INVALID, 'SHIPPING_ADDRESS'],
        [GooglePaySheetErrorReason.SHIPPING_ADDRESS_UNSERVICEABLE, 'SHIPPING_ADDRESS'],
        [GooglePaySheetErrorReason.SHIPPING_OPTION_INVALID, 'SHIPPING_OPTION'],
        [GooglePaySheetErrorReason.OFFER_INVALID, 'OFFER'],
        [GooglePaySheetErrorReason.PAYMENT_DATA_INVALID, 'PAYMENT_AUTHORIZATION'],
    ])('maps the "%s" reason to the %s intent', (reason, intent) => {
        expect(
            mapSheetError('updatePaymentData', { reason, message: 'Error' }, 'SHIPPING_OPTION', ALL_INTENTS),
        ).toEqual({ reason, message: 'Error', intent });
    });

    it('uses the intent of the callback for the OTHER reason', () => {
        const error = mapSheetError(
            'updatePaymentData',
            { reason: GooglePaySheetErrorReason.OTHER_ERROR, message: 'Error' },
            'SHIPPING_OPTION',
            ALL_INTENTS,
        );

        expect(error.intent).toBe('SHIPPING_OPTION');
    });

    it('falls back to the first registered intent when the preferred intent is not registered', () => {
        const error = mapSheetError(
            'updatePaymentData',
            { reason: GooglePaySheetErrorReason.SHIPPING_OPTION_INVALID, message: 'Error' },
            'SHIPPING_OPTION',
            ['OFFER'],
        );

        expect(error.intent).toBe('OFFER');
    });

    it('falls back to PAYMENT_AUTHORIZATION when no intent is registered', () => {
        const error = mapSheetError(
            'updatePaymentData',
            { reason: GooglePaySheetErrorReason.OTHER_ERROR, message: 'Error' },
            'SHIPPING_ADDRESS',
            [],
        );

        expect(error.intent).toBe('PAYMENT_AUTHORIZATION');
    });

    it.each([
        undefined,
        { reason: 'UNKNOWN_REASON', message: 'Error' },
        { reason: GooglePaySheetErrorReason.OTHER_ERROR },
        { reason: GooglePaySheetErrorReason.OTHER_ERROR, message: 42 },
    ])('throws ConfigurationError naming the callback for the invalid error %o', (value) => {
        const call = () =>
            mapSheetError(
                'updatePaymentData',
                value as unknown as GooglePaySheetError,
                'SHIPPING_ADDRESS',
                ALL_INTENTS,
            );

        expect(call).toThrow(ConfigurationError);
        expect(call).toThrow('Google Pay updatePaymentData returned an invalid error.');
    });
});

describe('createDefaultSheetError', () => {
    it('creates an OTHER_ERROR with the default message and the intent of the callback', () => {
        expect(createDefaultSheetError('SHIPPING_ADDRESS', ALL_INTENTS)).toEqual({
            reason: 'OTHER_ERROR',
            message: DEFAULT_SHEET_ERROR_MESSAGE,
            intent: 'SHIPPING_ADDRESS',
        });
    });

    it('falls back to a registered intent when the intent of the callback is not registered', () => {
        expect(createDefaultSheetError('SHIPPING_ADDRESS', ['OFFER']).intent).toBe('OFFER');
    });
});

describe('getTriggerIntent', () => {
    it.each([
        [GooglePayCallbackTrigger.INITIALIZE, 'SHIPPING_ADDRESS'],
        [GooglePayCallbackTrigger.SHIPPING_ADDRESS, 'SHIPPING_ADDRESS'],
        [GooglePayCallbackTrigger.SHIPPING_OPTION, 'SHIPPING_OPTION'],
        [GooglePayCallbackTrigger.PAYMENT_METHOD, 'PAYMENT_AUTHORIZATION'],
        [GooglePayCallbackTrigger.OFFER, 'OFFER'],
    ])('maps the %s trigger to the %s intent', (trigger, intent) => {
        expect(getTriggerIntent(trigger)).toBe(intent);
    });
});
