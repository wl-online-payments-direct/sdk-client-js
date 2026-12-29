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
    buildGooglePayRequests,
    buildOfferInfo,
    buildShippingOptionParameters,
    buildTransactionInfo,
    validateTotalStatus,
} from '../../../../src/infrastructure/googlePay/GooglePayRequestBuilder';
import {
    ConfigurationError,
    GooglePayAddressFormat,
    GooglePayButtonBorderType,
    GooglePayButtonColor,
    GooglePayButtonSizeMode,
    GooglePayButtonType,
    GooglePayCheckoutOption,
    type GooglePayConfig,
    GooglePayDisplayItemStatus,
    GooglePayDisplayItemType,
    GooglePayEnvironment,
    GooglePayTotalStatus,
    type PaymentContextWithAmount,
    PaymentProduct320SpecificData,
} from '../../../../src';

const specificData = new PaymentProduct320SpecificData(['MASTERCARD', 'VISA'], 'worldlineingenicoogone');

const context: PaymentContextWithAmount = {
    countryCode: 'NL',
    amountOfMoney: { amount: 1057, currencyCode: 'EUR' },
};

const config: GooglePayConfig = {
    pspid: 'TestPSPID',
    merchantName: 'Test Merchant',
};

const authorizePayment = () => Promise.resolve({ success: true as const });
const updatePaymentData = () => Promise.resolve({});

const displayConfig: Partial<GooglePayConfig> = {
    displayItems: [{ label: 'Subtotal', type: GooglePayDisplayItemType.SUBTOTAL, amount: 1057 }],
    totalLabel: 'Total',
};

const callbackConfig: Partial<GooglePayConfig> = { authorizePayment, updatePaymentData, ...displayConfig };

describe('buildGooglePayRequests — requests', () => {
    it('builds the isReadyToPay request with the card payment method', () => {
        const { isReadyToPayRequest } = buildGooglePayRequests(specificData, context, config);

        expect(isReadyToPayRequest).toEqual({
            apiVersion: 2,
            apiVersionMinor: 0,
            allowedPaymentMethods: [
                {
                    type: 'CARD',
                    parameters: {
                        allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
                        allowedCardNetworks: ['MASTERCARD', 'VISA'],
                    },
                },
            ],
        });
    });

    it('builds the payment data request from specificData, context and config', () => {
        const { paymentDataRequest } = buildGooglePayRequests(specificData, context, config);

        expect(paymentDataRequest).toEqual({
            apiVersion: 2,
            apiVersionMinor: 0,
            merchantInfo: { merchantName: 'Test Merchant' },
            allowedPaymentMethods: [
                {
                    type: 'CARD',
                    parameters: {
                        allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
                        allowedCardNetworks: ['MASTERCARD', 'VISA'],
                    },
                    tokenizationSpecification: {
                        type: 'PAYMENT_GATEWAY',
                        parameters: { gateway: 'worldlineingenicoogone', gatewayMerchantId: 'TestPSPID' },
                    },
                },
            ],
            transactionInfo: {
                totalPriceStatus: 'FINAL',
                totalPrice: '10.57',
                currencyCode: 'EUR',
                countryCode: 'NL',
            },
        });
    });

    it('passes the card networks exactly as returned by the API', () => {
        const networks = ['VISA', 'MASTERCARD', 'AMEX'];
        const { isReadyToPayRequest, paymentDataRequest, buttonOptions } = buildGooglePayRequests(
            new PaymentProduct320SpecificData(networks, 'worldlineingenicoogone'),
            context,
            config,
        );

        expect(isReadyToPayRequest.allowedPaymentMethods[0]?.parameters.allowedCardNetworks).toEqual(networks);
        expect(paymentDataRequest.allowedPaymentMethods[0]?.parameters.allowedCardNetworks).toEqual(networks);
        expect(buttonOptions.allowedPaymentMethods?.[0]?.parameters.allowedCardNetworks).toEqual(networks);
    });

    it('sets merchantInfo.merchantId from googleMerchantId', () => {
        const { paymentDataRequest } = buildGooglePayRequests(specificData, context, {
            ...config,
            googleMerchantId: 'BCR2DN4TEST',
        });

        expect(paymentDataRequest.merchantInfo).toEqual({ merchantName: 'Test Merchant', merchantId: 'BCR2DN4TEST' });
    });

    it('uses acquirerCountryCode instead of the payment context country code', () => {
        const { paymentDataRequest } = buildGooglePayRequests(specificData, context, {
            ...config,
            acquirerCountryCode: 'BE',
        });

        expect(paymentDataRequest.transactionInfo.countryCode).toBe('BE');
    });

    it('sets checkoutOption when provided', () => {
        const { paymentDataRequest } = buildGooglePayRequests(specificData, context, {
            ...config,
            checkoutOption: GooglePayCheckoutOption.COMPLETE_IMMEDIATE_PURCHASE,
        });

        expect(paymentDataRequest.transactionInfo.checkoutOption).toBe('COMPLETE_IMMEDIATE_PURCHASE');
    });

    it.each([
        ['JPY', 0, 1057, '1057'],
        ['HUF', 2, 1057, '10.57'],
    ])('formats the total of %s with %i decimals', (currencyCode, _decimals, amount, totalPrice) => {
        const { paymentDataRequest } = buildGooglePayRequests(
            specificData,
            { ...context, amountOfMoney: { amount, currencyCode } },
            config,
        );

        expect(paymentDataRequest.transactionInfo.totalPrice).toBe(totalPrice);
    });

    it('maps the card options to the card parameters', () => {
        const { paymentDataRequest } = buildGooglePayRequests(specificData, context, {
            ...config,
            cards: { allowsCredit: false, allowsPrepaid: false, allowedIssuerCountryCodes: ['GB', 'IE'] },
        });

        expect(paymentDataRequest.allowedPaymentMethods[0]?.parameters).toEqual({
            allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
            allowedCardNetworks: ['MASTERCARD', 'VISA'],
            allowCreditCards: false,
            allowPrepaidCards: false,
            allowedIssuerCountryCodes: ['GB', 'IE'],
        });
    });

    it('maps blockedIssuerCountryCodes to blockedIssuerCountryCodes', () => {
        const { paymentDataRequest } = buildGooglePayRequests(specificData, context, {
            ...config,
            cards: { blockedIssuerCountryCodes: ['US'] },
        });

        expect(paymentDataRequest.allowedPaymentMethods[0]?.parameters.blockedIssuerCountryCodes).toEqual(['US']);
    });

    it('maps the button options to the Google button options', () => {
        const { buttonOptions } = buildGooglePayRequests(specificData, context, {
            ...config,
            button: {
                type: GooglePayButtonType.PLAIN,
                color: GooglePayButtonColor.WHITE,
                borderType: GooglePayButtonBorderType.NO_BORDER,
                sizeMode: GooglePayButtonSizeMode.FILL,
                locale: 'sr',
                radius: 0,
            },
        });

        expect(buttonOptions).toEqual({
            allowedPaymentMethods: [
                {
                    type: 'CARD',
                    parameters: {
                        allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
                        allowedCardNetworks: ['MASTERCARD', 'VISA'],
                    },
                },
            ],
            buttonType: 'plain',
            buttonColor: 'white',
            buttonBorderType: 'no_border',
            buttonSizeMode: 'fill',
            buttonLocale: 'sr',
            buttonRadius: 0,
        });
    });

    it('omits the optional fields that are not configured', () => {
        const { paymentDataRequest, buttonOptions } = buildGooglePayRequests(specificData, context, config);

        expect(paymentDataRequest.merchantInfo).not.toHaveProperty('merchantId');
        expect(paymentDataRequest.transactionInfo).not.toHaveProperty('checkoutOption');
        expect(Object.keys(buttonOptions)).toEqual(['allowedPaymentMethods']);
    });

    it('omits an empty issuer country list', () => {
        const { paymentDataRequest } = buildGooglePayRequests(specificData, context, {
            ...config,
            cards: { allowedIssuerCountryCodes: ['GB'], blockedIssuerCountryCodes: [] },
        });

        expect(paymentDataRequest.allowedPaymentMethods[0]?.parameters).toEqual({
            allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
            allowedCardNetworks: ['MASTERCARD', 'VISA'],
            allowedIssuerCountryCodes: ['GB'],
        });
    });

    it('requests the email address when emailRequired is set', () => {
        const { paymentDataRequest } = buildGooglePayRequests(specificData, context, {
            ...config,
            emailRequired: true,
        });

        expect(paymentDataRequest.emailRequired).toBe(true);
    });

    it('maps the shipping config to the shipping fields', () => {
        const { paymentDataRequest } = buildGooglePayRequests(specificData, context, {
            ...config,
            ...callbackConfig,
            shipping: {
                allowedCountryCodes: ['BE', 'NL'],
                phoneNumberRequired: true,
                options: [
                    { id: 'standard', label: 'Standard', description: 'Delivery in 3-5 days' },
                    { id: 'express', label: 'Express' },
                ],
                defaultSelectedOptionId: 'express',
            },
        });

        expect(paymentDataRequest).toMatchObject({
            shippingAddressRequired: true,
            shippingAddressParameters: { allowedCountryCodes: ['BE', 'NL'], phoneNumberRequired: true },
            shippingOptionRequired: true,
            shippingOptionParameters: {
                shippingOptions: [
                    { id: 'standard', label: 'Standard', description: 'Delivery in 3-5 days' },
                    { id: 'express', label: 'Express' },
                ],
                defaultSelectedOptionId: 'express',
            },
        });
    });

    it('requests the shipping address without shipping parameters when the shipping config is empty', () => {
        const { paymentDataRequest } = buildGooglePayRequests(specificData, context, { ...config, shipping: {} });

        expect(paymentDataRequest.shippingAddressRequired).toBe(true);
        expect(paymentDataRequest).not.toHaveProperty('shippingAddressParameters');
        expect(paymentDataRequest).not.toHaveProperty('shippingOptionRequired');
    });

    it('maps the billing address config to the card parameters of every request', () => {
        const { isReadyToPayRequest, paymentDataRequest, buttonOptions } = buildGooglePayRequests(
            specificData,
            context,
            { ...config, billingAddress: { format: GooglePayAddressFormat.FULL, phoneNumberRequired: true } },
        );
        const billingParameters = {
            billingAddressRequired: true,
            billingAddressParameters: { format: 'FULL', phoneNumberRequired: true },
        };

        expect(isReadyToPayRequest.allowedPaymentMethods[0]?.parameters).toMatchObject(billingParameters);
        expect(paymentDataRequest.allowedPaymentMethods[0]?.parameters).toMatchObject(billingParameters);
        expect(buttonOptions.allowedPaymentMethods?.[0]?.parameters).toMatchObject(billingParameters);
    });

    it('maps the display items, the total label and the total status to the transaction info', () => {
        const { paymentDataRequest } = buildGooglePayRequests(specificData, context, {
            ...config,
            displayItems: [
                { label: 'Subtotal', type: GooglePayDisplayItemType.SUBTOTAL, amount: 1000 },
                {
                    label: 'Shipping',
                    type: GooglePayDisplayItemType.SHIPPING_OPTION,
                    amount: 557,
                    status: GooglePayDisplayItemStatus.PENDING,
                },
                { label: 'Discount', type: GooglePayDisplayItemType.DISCOUNT, amount: -500 },
            ],
            totalLabel: 'Total',
            totalStatus: GooglePayTotalStatus.ESTIMATED,
        });

        expect(paymentDataRequest.transactionInfo).toEqual({
            totalPriceStatus: 'ESTIMATED',
            totalPrice: '10.57',
            currencyCode: 'EUR',
            countryCode: 'NL',
            displayItems: [
                { label: 'Subtotal', type: 'SUBTOTAL', price: '10.00' },
                { label: 'Shipping', type: 'SHIPPING_OPTION', price: '5.57', status: 'PENDING' },
                { label: 'Discount', type: 'DISCOUNT', price: '-5.00' },
            ],
            totalPriceLabel: 'Total',
        });
    });

    it('maps the offers to the offer info', () => {
        const { paymentDataRequest } = buildGooglePayRequests(specificData, context, {
            ...config,
            updatePaymentData,
            offers: [{ redemptionCode: 'SAVE10', description: '10% off' }],
        });

        expect(paymentDataRequest.offerInfo).toEqual({
            offers: [{ redemptionCode: 'SAVE10', description: '10% off' }],
        });
    });

    it('omits the offer info when no offer is applied', () => {
        const { paymentDataRequest } = buildGooglePayRequests(specificData, context, {
            ...config,
            updatePaymentData,
            offers: [],
        });

        expect(paymentDataRequest).not.toHaveProperty('offerInfo');
    });

    it.each([
        ['no callback', {}, undefined],
        ['authorizePayment', { authorizePayment, ...displayConfig }, ['PAYMENT_AUTHORIZATION']],
        [
            'updatePaymentData with shipping',
            { ...callbackConfig, shipping: {} },
            ['PAYMENT_AUTHORIZATION', 'SHIPPING_ADDRESS'],
        ],
        [
            'updatePaymentData with shipping options',
            { ...callbackConfig, shipping: { options: [{ id: 'standard', label: 'Standard' }] } },
            ['PAYMENT_AUTHORIZATION', 'SHIPPING_ADDRESS', 'SHIPPING_OPTION'],
        ],
        [
            'updatePaymentData and authorizePayment with billingAddress',
            { ...callbackConfig, billingAddress: {} },
            ['PAYMENT_AUTHORIZATION', 'PAYMENT_METHOD'],
        ],
        [
            'updatePaymentData and authorizePayment with shipping, without billingAddress',
            { ...callbackConfig, shipping: {} },
            ['PAYMENT_AUTHORIZATION', 'SHIPPING_ADDRESS'],
        ],
        ['updatePaymentData with offers', { updatePaymentData, offers: [] }, ['OFFER']],
    ] as [string, Partial<GooglePayConfig>, string[] | undefined][])(
        'sets the callback intents for %s',
        (_name, override, callbackIntents) => {
            const { paymentDataRequest } = buildGooglePayRequests(specificData, context, { ...config, ...override });

            expect(paymentDataRequest.callbackIntents).toEqual(callbackIntents);
        },
    );
});

describe('buildGooglePayRequests — config checks', () => {
    it.each([
        [{ pspid: '' }, 'Google Pay pspid is required.'],
        [{ pspid: '   ' }, 'Google Pay pspid is required.'],
        [{ pspid: ' TestPSPID' }, 'Google Pay pspid must not contain leading or trailing whitespace.'],
        [{ merchantName: '' }, 'Google Pay merchantName is required.'],
        [
            { merchantName: 'Test Merchant ' },
            'Google Pay merchantName must not contain leading or trailing whitespace.',
        ],
        [
            { googleMerchantId: 'BCR2DN4TEST ' },
            'Google Pay googleMerchantId must not contain leading or trailing whitespace.',
        ],
        [
            { environment: GooglePayEnvironment.PRODUCTION },
            'Google Pay googleMerchantId is required for the PRODUCTION environment.',
        ],
        [{ environment: 'LIVE' }, 'Unsupported Google Pay environment "LIVE".'],
        [{ acquirerCountryCode: 'be' }, 'Unsupported Google Pay acquirerCountryCode "be".'],
        [
            { cards: { allowedIssuerCountryCodes: ['GB'], blockedIssuerCountryCodes: ['US'] } },
            'Google Pay cards.allowedIssuerCountryCodes and cards.blockedIssuerCountryCodes cannot be used together.',
        ],
        [
            { cards: { blockedIssuerCountryCodes: ['USA'] } },
            'Unsupported Google Pay cards.blockedIssuerCountryCodes "USA".',
        ],
        [{ billingAddress: { format: 'SHORT' } }, 'Unsupported Google Pay billingAddress.format "SHORT".'],
        [{ button: { type: 'logo' } }, 'Unsupported Google Pay button.type "logo".'],
        [{ button: { color: 'red' } }, 'Unsupported Google Pay button.color "red".'],
        [{ button: { borderType: 'none' } }, 'Unsupported Google Pay button.borderType "none".'],
        [{ button: { sizeMode: 'large' } }, 'Unsupported Google Pay button.sizeMode "large".'],
        [{ button: { locale: 'xx' } }, 'Unsupported Google Pay button locale "xx".'],
        [
            { cards: { allowedIssuerCountryCodes: [], blockedIssuerCountryCodes: ['rs'] } },
            'Unsupported Google Pay cards.blockedIssuerCountryCodes "rs".',
        ],
        [
            { cards: { allowedIssuerCountryCodes: ['gb'] } },
            'Unsupported Google Pay cards.allowedIssuerCountryCodes "gb".',
        ],
        [
            { shipping: { options: [{ id: 'standard', label: 'Standard' }] } },
            'Google Pay shipping.options require updatePaymentData.',
        ],
        [
            { updatePaymentData, shipping: {}, ...displayConfig },
            'Google Pay updatePaymentData with shipping requires authorizePayment.',
        ],
        [
            { updatePaymentData },
            'Google Pay updatePaymentData requires shipping, offers or authorizePayment with billingAddress.',
        ],
        [
            { ...callbackConfig },
            'Google Pay updatePaymentData requires shipping, offers or authorizePayment with billingAddress.',
        ],
        [
            { authorizePayment },
            'Google Pay displayItems and totalLabel are required when authorizePayment or updatePaymentData with shipping is used.',
        ],
        [{ displayItems: displayConfig.displayItems }, 'Google Pay totalLabel is required when displayItems are set.'],
        [
            {
                checkoutOption: GooglePayCheckoutOption.COMPLETE_IMMEDIATE_PURCHASE,
                totalStatus: GooglePayTotalStatus.ESTIMATED,
            },
            'Google Pay checkoutOption COMPLETE_IMMEDIATE_PURCHASE cannot be used with totalStatus ESTIMATED.',
        ],
        [{ checkoutOption: 'PAY_NOW' }, 'Unsupported Google Pay checkoutOption "PAY_NOW".'],
        [{ totalStatus: 'DONE' }, 'Unsupported Google Pay totalStatus "DONE".'],
        [
            {
                ...callbackConfig,
                shipping: {
                    options: [
                        { id: 'standard', label: 'Standard' },
                        { id: 'standard', label: 'Express' },
                    ],
                },
            },
            'Google Pay shipping.options must have unique ids.',
        ],
        [
            {
                ...callbackConfig,
                shipping: { options: [{ id: 'standard', label: 'Standard' }], defaultSelectedOptionId: 'express' },
            },
            'Google Pay shipping.defaultSelectedOptionId "express" does not match any shipping option.',
        ],
        [
            { shipping: { allowedCountryCodes: ['BE', 'be'] } },
            'Unsupported Google Pay shipping.allowedCountryCodes "be".',
        ],
        [
            {
                displayItems: [{ label: 'Subtotal', type: GooglePayDisplayItemType.LINE_ITEM, amount: -100 }],
                totalLabel: 'Total',
            },
            'Google Pay displayItems amount can only be negative for DISCOUNT items.',
        ],
        [
            { displayItems: [{ label: 'Item', type: 'ITEM', amount: 1000 }], totalLabel: 'Total' },
            'Unsupported Google Pay displayItems.type "ITEM".',
        ],
        [
            {
                displayItems: [
                    { label: 'Item', type: GooglePayDisplayItemType.LINE_ITEM, amount: 1000, status: 'DONE' },
                ],
                totalLabel: 'Total',
            },
            'Unsupported Google Pay displayItems.status "DONE".',
        ],
    ] as [Partial<GooglePayConfig>, string][])('throws ConfigurationError for %o', (override, message) => {
        const call = () => buildGooglePayRequests(specificData, context, { ...config, ...override });

        expect(call).toThrow(ConfigurationError);
        expect(call).toThrow(message);
    });

    it('validates the payment context country code when acquirerCountryCode is not set', () => {
        const call = () => buildGooglePayRequests(specificData, { ...context, countryCode: 'nl' }, config);

        expect(call).toThrow(ConfigurationError);
        expect(call).toThrow('Unsupported Google Pay paymentContext.countryCode "nl".');
    });

    it.each(['BHD', 'CLF'])('rejects the %s currency, which has more than two decimals', (currencyCode) => {
        const call = () =>
            buildGooglePayRequests(specificData, { ...context, amountOfMoney: { amount: 1057, currencyCode } }, config);

        expect(call).toThrow(ConfigurationError);
        expect(call).toThrow(
            `Unsupported Google Pay currency "${currencyCode}": Google Pay accepts amounts with at most two decimals.`,
        );
    });

    it('accepts the PRODUCTION environment with a googleMerchantId', () => {
        const call = () =>
            buildGooglePayRequests(specificData, context, {
                ...config,
                environment: GooglePayEnvironment.PRODUCTION,
                googleMerchantId: 'BCR2DN4TEST',
            });

        expect(call).not.toThrow();
    });

    it('propagates the amount errors from the formatter', () => {
        const call = () =>
            buildGooglePayRequests(
                specificData,
                { ...context, amountOfMoney: { amount: -1, currencyCode: 'EUR' } },
                config,
            );

        expect(call).toThrow(ConfigurationError);
        expect(call).toThrow('Transaction amount must be a non-negative integer.');
    });

    it.each([
        [{ amount: 10.5, currencyCode: 'EUR' }, 'Transaction amount must be a non-negative integer.'],
        [{ amount: 1000, currencyCode: 'EURO' }, 'Malformed currency code: EURO.'],
    ])('propagates the formatter error for the amount %o', (amountOfMoney, message) => {
        const call = () => buildGooglePayRequests(specificData, { ...context, amountOfMoney }, config);

        expect(call).toThrow(ConfigurationError);
        expect(call).toThrow(message);
    });
});

describe('buildTransactionInfo', () => {
    it('builds the transaction info from the state, with the currency and country from the context', () => {
        const transactionInfo = buildTransactionInfo(
            context,
            { ...config, checkoutOption: GooglePayCheckoutOption.COMPLETE_IMMEDIATE_PURCHASE, totalLabel: 'Total' },
            {
                total: 2000,
                totalStatus: GooglePayTotalStatus.FINAL,
                displayItems: [{ label: 'Shipping', type: GooglePayDisplayItemType.SHIPPING_OPTION, amount: 1000 }],
            },
        );

        expect(transactionInfo).toEqual({
            totalPriceStatus: 'FINAL',
            totalPrice: '20.00',
            currencyCode: 'EUR',
            countryCode: 'NL',
            checkoutOption: 'COMPLETE_IMMEDIATE_PURCHASE',
            displayItems: [{ label: 'Shipping', type: 'SHIPPING_OPTION', price: '10.00' }],
            totalPriceLabel: 'Total',
        });
    });

    it('uses acquirerCountryCode as the country code', () => {
        const transactionInfo = buildTransactionInfo(
            context,
            { ...config, acquirerCountryCode: 'BE' },
            { total: 1000, totalStatus: GooglePayTotalStatus.FINAL, displayItems: [] },
        );

        expect(transactionInfo.countryCode).toBe('BE');
        expect(transactionInfo).not.toHaveProperty('displayItems');
    });
});

describe('buildShippingOptionParameters', () => {
    it('maps the shipping options without a default option', () => {
        expect(buildShippingOptionParameters([{ id: 'pickup', label: 'Pickup point' }])).toEqual({
            shippingOptions: [{ id: 'pickup', label: 'Pickup point' }],
        });
    });
});

describe('buildOfferInfo', () => {
    it('maps the offers to the Google offers', () => {
        expect(buildOfferInfo([{ redemptionCode: 'SAVE10', description: '10% off' }])).toEqual({
            offers: [{ redemptionCode: 'SAVE10', description: '10% off' }],
        });
    });
});

describe('validateTotalStatus', () => {
    it('throws ConfigurationError for COMPLETE_IMMEDIATE_PURCHASE with ESTIMATED', () => {
        const call = () =>
            validateTotalStatus(GooglePayCheckoutOption.COMPLETE_IMMEDIATE_PURCHASE, GooglePayTotalStatus.ESTIMATED);

        expect(call).toThrow(ConfigurationError);
        expect(call).toThrow(
            'Google Pay checkoutOption COMPLETE_IMMEDIATE_PURCHASE cannot be used with totalStatus ESTIMATED.',
        );
    });

    it.each([
        [GooglePayCheckoutOption.COMPLETE_IMMEDIATE_PURCHASE, GooglePayTotalStatus.FINAL],
        [undefined, GooglePayTotalStatus.ESTIMATED],
        [GooglePayCheckoutOption.COMPLETE_IMMEDIATE_PURCHASE, undefined],
    ])('accepts %s with %s', (checkoutOption, totalStatus) => {
        expect(() => validateTotalStatus(checkoutOption, totalStatus)).not.toThrow();
    });
});
