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

import {
    ConfigurationError,
    GOOGLE_PAY_BUTTON_LOCALES,
    GooglePayAddressFormat,
    GooglePayButtonBorderType,
    GooglePayButtonColor,
    type GooglePayButtonOptions,
    GooglePayButtonSizeMode,
    GooglePayButtonType,
    GooglePayCheckoutOption,
    type GooglePayConfig,
    type GooglePayDisplayItem,
    GooglePayDisplayItemStatus,
    GooglePayDisplayItemType,
    GooglePayEnvironment,
    type GooglePayOffer,
    type GooglePayShippingOption,
    GooglePayTotalStatus,
    type PaymentContextWithAmount,
    type PaymentProduct320SpecificData,
} from '../../domain';
import {
    GoogleCallbackIntent,
    type GoogleButtonOptions,
    type GoogleCardPaymentMethod,
    type GoogleDisplayItem,
    type GoogleIsReadyToPayRequest,
    type GoogleOfferInfo,
    type GooglePaymentDataRequest,
    type GoogleShippingAddressParameters,
    type GoogleShippingOptionParameters,
    type GoogleTransactionInfo,
} from './GooglePayTypes';
import { formatAmountInMajorUnits, getFractionDigits } from '../utils/AmountFormatter';

const API_VERSION = 2;
const API_VERSION_MINOR = 0;
const ALLOWED_AUTH_METHODS = ['PAN_ONLY', 'CRYPTOGRAM_3DS'];
const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;
const MAX_FRACTION_DIGITS = 2;

export interface GooglePayRequests {
    isReadyToPayRequest: GoogleIsReadyToPayRequest;
    paymentDataRequest: GooglePaymentDataRequest;
    buttonOptions: Omit<GoogleButtonOptions, 'onClick'>;
}

export interface GooglePayTransactionState {
    total: number;
    totalStatus: GooglePayTotalStatus;
    displayItems: GooglePayDisplayItem[];
}

export function buildGooglePayRequests(
    specificData: PaymentProduct320SpecificData,
    context: PaymentContextWithAmount,
    config: GooglePayConfig,
): GooglePayRequests {
    validateConfig(context, config);

    const cardPaymentMethod = buildCardPaymentMethod(specificData, config);
    const callbackIntents = buildCallbackIntents(config);
    const shippingAddressParameters = buildShippingAddressParameters(config);
    const { shipping, offers } = config;

    return {
        isReadyToPayRequest: {
            apiVersion: API_VERSION,
            apiVersionMinor: API_VERSION_MINOR,
            allowedPaymentMethods: [cardPaymentMethod],
        },
        paymentDataRequest: {
            apiVersion: API_VERSION,
            apiVersionMinor: API_VERSION_MINOR,
            merchantInfo: {
                merchantName: config.merchantName,
                ...(config.googleMerchantId ? { merchantId: config.googleMerchantId } : {}),
            },
            allowedPaymentMethods: [
                {
                    ...cardPaymentMethod,
                    tokenizationSpecification: {
                        type: 'PAYMENT_GATEWAY',
                        parameters: {
                            gateway: specificData.gateway,
                            gatewayMerchantId: config.pspid,
                        },
                    },
                },
            ],
            transactionInfo: buildTransactionInfo(context, config, {
                total: context.amountOfMoney.amount,
                totalStatus: config.totalStatus ?? GooglePayTotalStatus.FINAL,
                displayItems: config.displayItems ?? [],
            }),
            ...(callbackIntents.length ? { callbackIntents } : {}),
            ...(config.emailRequired ? { emailRequired: true } : {}),
            ...(shipping ? { shippingAddressRequired: true } : {}),
            ...(shippingAddressParameters ? { shippingAddressParameters } : {}),
            ...(shipping?.options?.length
                ? {
                      shippingOptionRequired: true,
                      shippingOptionParameters: buildShippingOptionParameters(
                          shipping.options,
                          shipping.defaultSelectedOptionId,
                      ),
                  }
                : {}),
            ...(offers?.length ? { offerInfo: buildOfferInfo(offers) } : {}),
        },
        buttonOptions: buildButtonOptions(cardPaymentMethod, config.button),
    };
}

export function buildTransactionInfo(
    context: PaymentContextWithAmount,
    config: GooglePayConfig,
    state: GooglePayTransactionState,
): GoogleTransactionInfo {
    const { currencyCode } = context.amountOfMoney;

    return {
        totalPriceStatus: state.totalStatus,
        totalPrice: formatAmountInMajorUnits(state.total, currencyCode),
        currencyCode,
        countryCode: getCountryCode(context, config),
        ...(config.checkoutOption ? { checkoutOption: config.checkoutOption } : {}),
        ...(state.displayItems.length ? { displayItems: buildDisplayItems(state.displayItems, currencyCode) } : {}),
        ...(config.totalLabel ? { totalPriceLabel: config.totalLabel } : {}),
    };
}

function getCountryCode(context: PaymentContextWithAmount, config: GooglePayConfig): string {
    return config.acquirerCountryCode ?? context.countryCode;
}

function buildShippingAddressParameters(config: GooglePayConfig): GoogleShippingAddressParameters | undefined {
    const { allowedCountryCodes, phoneNumberRequired } = config.shipping ?? {};

    if (!allowedCountryCodes?.length && phoneNumberRequired == null) {
        return undefined;
    }

    return {
        ...(allowedCountryCodes?.length ? { allowedCountryCodes } : {}),
        ...(phoneNumberRequired != null ? { phoneNumberRequired } : {}),
    };
}

function buildDisplayItems(items: GooglePayDisplayItem[], currencyCode: string): GoogleDisplayItem[] {
    items.forEach((item) => {
        validateEnumValue('displayItems.type', item.type, GooglePayDisplayItemType);
        validateEnumValue('displayItems.status', item.status, GooglePayDisplayItemStatus);
    });

    return items.map((item) => ({
        label: item.label,
        type: item.type,
        price: formatDisplayItemAmount(item, currencyCode),
        ...(item.status ? { status: item.status } : {}),
    }));
}

export function buildShippingOptionParameters(
    options: GooglePayShippingOption[],
    defaultSelectedOptionId?: string,
): GoogleShippingOptionParameters {
    return {
        shippingOptions: options.map((option) => ({
            id: option.id,
            label: option.label,
            ...(option.description ? { description: option.description } : {}),
        })),
        ...(defaultSelectedOptionId ? { defaultSelectedOptionId } : {}),
    };
}

export function buildOfferInfo(offers: GooglePayOffer[]): GoogleOfferInfo {
    return {
        offers: offers.map((offer) => ({
            redemptionCode: offer.redemptionCode,
            description: offer.description,
        })),
    };
}

function formatDisplayItemAmount(item: GooglePayDisplayItem, currencyCode: string): string {
    if (item.amount < 0 && item.type === GooglePayDisplayItemType.DISCOUNT) {
        return `-${formatAmountInMajorUnits(-item.amount, currencyCode)}`;
    }

    if (item.amount < 0) {
        throw new ConfigurationError('Google Pay displayItems amount can only be negative for DISCOUNT items.');
    }

    return formatAmountInMajorUnits(item.amount, currencyCode);
}

function buildCallbackIntents(config: GooglePayConfig): string[] {
    const { authorizePayment, updatePaymentData, shipping, billingAddress, offers } = config;

    return [
        ...(authorizePayment ? [GoogleCallbackIntent.PAYMENT_AUTHORIZATION] : []),
        ...(updatePaymentData && shipping ? [GoogleCallbackIntent.SHIPPING_ADDRESS] : []),
        ...(updatePaymentData && shipping?.options?.length ? [GoogleCallbackIntent.SHIPPING_OPTION] : []),
        ...(updatePaymentData && authorizePayment && billingAddress ? [GoogleCallbackIntent.PAYMENT_METHOD] : []),
        ...(updatePaymentData && offers ? [GoogleCallbackIntent.OFFER] : []),
    ];
}

function validateConfig(context: PaymentContextWithAmount, config: GooglePayConfig): void {
    validateRequiredValue('pspid', config.pspid);
    validateRequiredValue('merchantName', config.merchantName);

    if (config.googleMerchantId) {
        validateWhitespace('googleMerchantId', config.googleMerchantId);
    }

    validateEnumValue('environment', config.environment, GooglePayEnvironment);

    if (config.environment === GooglePayEnvironment.PRODUCTION && !config.googleMerchantId) {
        throw new ConfigurationError('Google Pay googleMerchantId is required for the PRODUCTION environment.');
    }

    validateCurrencyCode(context.amountOfMoney.currencyCode);

    validateCountryCode(
        config.acquirerCountryCode != null ? 'acquirerCountryCode' : 'paymentContext.countryCode',
        getCountryCode(context, config),
    );

    const { allowedIssuerCountryCodes, blockedIssuerCountryCodes } = config.cards ?? {};

    if (allowedIssuerCountryCodes?.length && blockedIssuerCountryCodes?.length) {
        throw new ConfigurationError(
            'Google Pay cards.allowedIssuerCountryCodes and cards.blockedIssuerCountryCodes cannot be used together.',
        );
    }

    allowedIssuerCountryCodes?.forEach((code) => validateCountryCode('cards.allowedIssuerCountryCodes', code));
    blockedIssuerCountryCodes?.forEach((code) => validateCountryCode('cards.blockedIssuerCountryCodes', code));

    validateEnumValue('billingAddress.format', config.billingAddress?.format, GooglePayAddressFormat);
    validateButtonOptions(config.button);
    validatePaymentSheetConfig(config);
}

function validateButtonOptions(button: GooglePayButtonOptions | undefined): void {
    validateEnumValue('button.type', button?.type, GooglePayButtonType);
    validateEnumValue('button.color', button?.color, GooglePayButtonColor);
    validateEnumValue('button.borderType', button?.borderType, GooglePayButtonBorderType);
    validateEnumValue('button.sizeMode', button?.sizeMode, GooglePayButtonSizeMode);

    const locale = button?.locale;

    if (locale && !(GOOGLE_PAY_BUTTON_LOCALES as readonly string[]).includes(locale)) {
        throw new ConfigurationError(`Unsupported Google Pay button locale "${locale}".`);
    }
}

function validatePaymentSheetConfig(config: GooglePayConfig): void {
    const { authorizePayment, updatePaymentData, shipping, billingAddress, offers, displayItems, totalLabel } = config;

    if (shipping?.options?.length && !updatePaymentData) {
        throw new ConfigurationError('Google Pay shipping.options require updatePaymentData.');
    }

    if (updatePaymentData && shipping && !authorizePayment) {
        throw new ConfigurationError('Google Pay updatePaymentData with shipping requires authorizePayment.');
    }

    if (updatePaymentData && !shipping && !offers && !(authorizePayment && billingAddress)) {
        throw new ConfigurationError(
            'Google Pay updatePaymentData requires shipping, offers or authorizePayment with billingAddress.',
        );
    }

    if ((authorizePayment || (updatePaymentData && shipping)) && (!displayItems?.length || !totalLabel)) {
        throw new ConfigurationError(
            'Google Pay displayItems and totalLabel are required when authorizePayment or updatePaymentData with shipping is used.',
        );
    }

    if (displayItems?.length && !totalLabel) {
        throw new ConfigurationError('Google Pay totalLabel is required when displayItems are set.');
    }

    validateTotalStatus(config.checkoutOption, config.totalStatus);

    shipping?.allowedCountryCodes?.forEach((code) => validateCountryCode('shipping.allowedCountryCodes', code));

    const optionIds = shipping?.options?.map((option) => option.id) ?? [];

    if (new Set(optionIds).size !== optionIds.length) {
        throw new ConfigurationError('Google Pay shipping.options must have unique ids.');
    }

    if (shipping?.defaultSelectedOptionId && !optionIds.includes(shipping.defaultSelectedOptionId)) {
        throw new ConfigurationError(
            `Google Pay shipping.defaultSelectedOptionId "${shipping.defaultSelectedOptionId}" does not match any shipping option.`,
        );
    }
}

export function validateTotalStatus(
    checkoutOption: GooglePayCheckoutOption | undefined,
    totalStatus: GooglePayTotalStatus | undefined,
): void {
    validateEnumValue('checkoutOption', checkoutOption, GooglePayCheckoutOption);
    validateEnumValue('totalStatus', totalStatus, GooglePayTotalStatus);

    if (
        checkoutOption === GooglePayCheckoutOption.COMPLETE_IMMEDIATE_PURCHASE &&
        totalStatus === GooglePayTotalStatus.ESTIMATED
    ) {
        throw new ConfigurationError(
            'Google Pay checkoutOption COMPLETE_IMMEDIATE_PURCHASE cannot be used with totalStatus ESTIMATED.',
        );
    }
}

function validateRequiredValue(name: string, value: string | undefined): void {
    if (!value?.trim()) {
        throw new ConfigurationError(`Google Pay ${name} is required.`);
    }

    validateWhitespace(name, value);
}

function validateWhitespace(name: string, value: string): void {
    if (value !== value.trim()) {
        throw new ConfigurationError(`Google Pay ${name} must not contain leading or trailing whitespace.`);
    }
}

function validateCountryCode(name: string, countryCode: string): void {
    if (!COUNTRY_CODE_PATTERN.test(countryCode)) {
        throw new ConfigurationError(`Unsupported Google Pay ${name} "${countryCode}".`);
    }
}

function validateCurrencyCode(currencyCode: string): void {
    if (getFractionDigits(currencyCode) > MAX_FRACTION_DIGITS) {
        throw new ConfigurationError(
            `Unsupported Google Pay currency "${currencyCode}": Google Pay accepts amounts with at most two decimals.`,
        );
    }
}

function validateEnumValue(name: string, value: string | undefined, values: Record<string, string>): void {
    if (value != null && !Object.values(values).includes(value)) {
        throw new ConfigurationError(`Unsupported Google Pay ${name} "${value}".`);
    }
}

function buildCardPaymentMethod(
    specificData: PaymentProduct320SpecificData,
    config: GooglePayConfig,
): GoogleCardPaymentMethod {
    const { cards, billingAddress } = config;

    return {
        type: 'CARD',
        parameters: {
            allowedAuthMethods: ALLOWED_AUTH_METHODS,
            allowedCardNetworks: specificData.networks,
            ...(cards?.allowsCredit != null ? { allowCreditCards: cards.allowsCredit } : {}),
            ...(cards?.allowsPrepaid != null ? { allowPrepaidCards: cards.allowsPrepaid } : {}),
            ...(cards?.allowedIssuerCountryCodes?.length
                ? { allowedIssuerCountryCodes: cards.allowedIssuerCountryCodes }
                : {}),
            ...(cards?.blockedIssuerCountryCodes?.length
                ? { blockedIssuerCountryCodes: cards.blockedIssuerCountryCodes }
                : {}),
            ...(billingAddress
                ? {
                      billingAddressRequired: true,
                      billingAddressParameters: {
                          ...(billingAddress.format ? { format: billingAddress.format } : {}),
                          ...(billingAddress.phoneNumberRequired != null
                              ? { phoneNumberRequired: billingAddress.phoneNumberRequired }
                              : {}),
                      },
                  }
                : {}),
        },
    };
}

function buildButtonOptions(
    cardPaymentMethod: GoogleCardPaymentMethod,
    button: GooglePayButtonOptions | undefined,
): Omit<GoogleButtonOptions, 'onClick'> {
    return {
        allowedPaymentMethods: [cardPaymentMethod],
        ...(button?.type ? { buttonType: toGoogleButtonValue(button.type) } : {}),
        ...(button?.color ? { buttonColor: toGoogleButtonValue(button.color) } : {}),
        ...(button?.borderType ? { buttonBorderType: toGoogleButtonValue(button.borderType) } : {}),
        ...(button?.sizeMode ? { buttonSizeMode: toGoogleButtonValue(button.sizeMode) } : {}),
        ...(button?.locale ? { buttonLocale: button.locale } : {}),
        ...(button?.radius != null ? { buttonRadius: button.radius } : {}),
    };
}

function toGoogleButtonValue(value: string): string {
    return value.toLowerCase();
}
