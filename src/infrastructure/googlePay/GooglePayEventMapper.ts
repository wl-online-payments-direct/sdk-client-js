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
    type GooglePayAddress,
    type GooglePayAuthorizationResult,
    GooglePayCallbackTrigger,
    GooglePayCardFundingSource,
    GooglePayError,
    type GooglePayOffer,
    type GooglePayPartialAddress,
    type GooglePayPaymentDataChange,
    type GooglePayPaymentResult,
    type GooglePaySheetError,
    GooglePaySheetErrorReason,
} from '../../domain';
import {
    GoogleCallbackIntent,
    type GoogleAddress,
    type GoogleIntermediateAddress,
    type GoogleIntermediatePaymentData,
    type GooglePaymentAuthorizationResult,
    type GooglePaymentData,
    type GooglePaymentDataError,
    type GooglePaymentsError,
} from './GooglePayTypes';

const DEFAULT_ERROR_MESSAGE = 'Google Pay error';
const DEFAULT_SHEET_ERROR_MESSAGE = 'The payment could not be completed. Please try again.';
const CANCELED_STATUS_CODE = 'CANCELED';
const SHEET_ERROR_INTENTS: string[] = [
    GoogleCallbackIntent.PAYMENT_AUTHORIZATION,
    GoogleCallbackIntent.SHIPPING_ADDRESS,
    GoogleCallbackIntent.SHIPPING_OPTION,
    GoogleCallbackIntent.OFFER,
];

const REASON_INTENTS: Partial<Record<GooglePaySheetErrorReason, string>> = {
    [GooglePaySheetErrorReason.SHIPPING_ADDRESS_INVALID]: GoogleCallbackIntent.SHIPPING_ADDRESS,
    [GooglePaySheetErrorReason.SHIPPING_ADDRESS_UNSERVICEABLE]: GoogleCallbackIntent.SHIPPING_ADDRESS,
    [GooglePaySheetErrorReason.SHIPPING_OPTION_INVALID]: GoogleCallbackIntent.SHIPPING_OPTION,
    [GooglePaySheetErrorReason.OFFER_INVALID]: GoogleCallbackIntent.OFFER,
    [GooglePaySheetErrorReason.PAYMENT_DATA_INVALID]: GoogleCallbackIntent.PAYMENT_AUTHORIZATION,
};

const TRIGGER_INTENTS: Record<GooglePayCallbackTrigger, string> = {
    [GooglePayCallbackTrigger.INITIALIZE]: GoogleCallbackIntent.SHIPPING_ADDRESS,
    [GooglePayCallbackTrigger.SHIPPING_ADDRESS]: GoogleCallbackIntent.SHIPPING_ADDRESS,
    [GooglePayCallbackTrigger.SHIPPING_OPTION]: GoogleCallbackIntent.SHIPPING_OPTION,
    [GooglePayCallbackTrigger.PAYMENT_METHOD]: GoogleCallbackIntent.PAYMENT_AUTHORIZATION,
    [GooglePayCallbackTrigger.OFFER]: GoogleCallbackIntent.OFFER,
};

export interface GooglePayPaymentState {
    total: number;
    offers?: GooglePayOffer[];
}

export function mapPaymentResult(
    data: GooglePaymentData,
    state: GooglePayPaymentState,
    currencyCode: string,
): GooglePayPaymentResult {
    const { description, info, tokenizationData } = data.paymentMethodData;

    return {
        encryptedPaymentData: tokenizationData.token,
        ...(description ? { cardDescription: description } : {}),
        total: { amount: state.total, currencyCode },
        ...(data.email ? { email: data.email } : {}),
        ...(data.shippingAddress ? { shippingAddress: mapAddress(data.shippingAddress) } : {}),
        ...(info?.billingAddress ? { billingAddress: mapAddress(info.billingAddress) } : {}),
        ...(data.shippingOptionData?.id ? { shippingOptionId: data.shippingOptionData.id } : {}),
        ...(state.offers?.length ? { offers: state.offers } : {}),
    };
}

export function mapPaymentDataChange(data: GoogleIntermediatePaymentData): GooglePayPaymentDataChange {
    const card = data.paymentMethodData?.info;

    return {
        callbackTrigger: mapCallbackTrigger(data.callbackTrigger),
        ...(data.shippingAddress ? { shippingAddress: mapPartialAddress(data.shippingAddress) } : {}),
        ...(data.shippingOptionData?.id ? { shippingOptionId: data.shippingOptionData.id } : {}),
        ...(data.offerData ? { redemptionCodes: data.offerData.redemptionCodes } : {}),
        ...(card
            ? {
                  card: {
                      ...(card.cardNetwork ? { network: card.cardNetwork } : {}),
                      fundingSource: mapCardFundingSource(card.cardFundingSource),
                      ...(card.billingAddress ? { billingAddress: mapPartialAddress(card.billingAddress) } : {}),
                  },
              }
            : {}),
    };
}

export function mapAuthorizationResult(
    result: GooglePayAuthorizationResult,
    registeredIntents: string[],
): GooglePaymentAuthorizationResult {
    if (result?.success === true) {
        return { transactionState: 'SUCCESS' };
    }

    if (result?.success === false) {
        return {
            transactionState: 'ERROR',
            error: mapSheetError(
                'authorizePayment',
                { reason: result.reason ?? GooglePaySheetErrorReason.OTHER_ERROR, message: result.message },
                GoogleCallbackIntent.PAYMENT_AUTHORIZATION,
                registeredIntents,
            ),
        };
    }

    throw new ConfigurationError('Google Pay authorizePayment returned an invalid result.');
}

export function mapSheetError(
    callbackName: string,
    error: GooglePaySheetError,
    callbackIntent: string,
    registeredIntents: string[],
): GooglePaymentDataError {
    if (!Object.values(GooglePaySheetErrorReason).includes(error?.reason) || typeof error.message !== 'string') {
        throw new ConfigurationError(`Google Pay ${callbackName} returned an invalid error.`);
    }

    return {
        reason: error.reason,
        message: error.message,
        intent: resolveIntent(REASON_INTENTS[error.reason] ?? callbackIntent, registeredIntents),
    };
}

export function createDefaultSheetError(callbackIntent: string, registeredIntents: string[]): GooglePaymentDataError {
    return {
        reason: GooglePaySheetErrorReason.OTHER_ERROR,
        message: DEFAULT_SHEET_ERROR_MESSAGE,
        intent: resolveIntent(callbackIntent, registeredIntents),
    };
}

export function getTriggerIntent(callbackTrigger: GooglePayCallbackTrigger): string {
    return TRIGGER_INTENTS[callbackTrigger];
}

export function isGooglePayCancellation(error: unknown): boolean {
    return isGooglePaymentsError(error) && error.statusCode === CANCELED_STATUS_CODE;
}

export function mapGooglePayError(error: unknown): GooglePayError {
    if (isGooglePaymentsError(error)) {
        return new GooglePayError(
            error.statusMessage ?? DEFAULT_ERROR_MESSAGE,
            { reason: error.statusCode },
            { cause: error },
        );
    }

    if (error instanceof Error) {
        return new GooglePayError(error.message || DEFAULT_ERROR_MESSAGE, undefined, { cause: error });
    }

    return new GooglePayError(DEFAULT_ERROR_MESSAGE, undefined, { cause: error });
}

function resolveIntent(preferredIntent: string, registeredIntents: string[]): string {
    if (registeredIntents.includes(preferredIntent)) {
        return preferredIntent;
    }

    return (
        SHEET_ERROR_INTENTS.find((intent) => registeredIntents.includes(intent)) ??
        GoogleCallbackIntent.PAYMENT_AUTHORIZATION
    );
}

function mapCallbackTrigger(callbackTrigger: string | undefined): GooglePayCallbackTrigger {
    return (Object.values(GooglePayCallbackTrigger) as string[]).includes(callbackTrigger ?? '')
        ? (callbackTrigger as GooglePayCallbackTrigger)
        : GooglePayCallbackTrigger.INITIALIZE;
}

function mapCardFundingSource(cardFundingSource: string | undefined): GooglePayCardFundingSource {
    return (Object.values(GooglePayCardFundingSource) as string[]).includes(cardFundingSource ?? '')
        ? (cardFundingSource as GooglePayCardFundingSource)
        : GooglePayCardFundingSource.UNKNOWN;
}

function mapAddress(address: GoogleAddress): GooglePayAddress {
    return {
        ...(address.name ? { name: address.name } : {}),
        ...(address.address1 ? { address1: address.address1 } : {}),
        ...(address.address2 ? { address2: address.address2 } : {}),
        ...(address.address3 ? { address3: address.address3 } : {}),
        ...mapPartialAddress(address),
        ...(address.phoneNumber ? { phoneNumber: address.phoneNumber } : {}),
    };
}

function mapPartialAddress(address: Partial<GoogleIntermediateAddress>): GooglePayPartialAddress {
    return {
        ...(address.locality ? { locality: address.locality } : {}),
        ...(address.administrativeArea ? { administrativeArea: address.administrativeArea } : {}),
        ...(address.postalCode ? { postalCode: address.postalCode } : {}),
        ...(address.countryCode ? { countryCode: address.countryCode } : {}),
    };
}

function isGooglePaymentsError(error: unknown): error is GooglePaymentsError {
    return (
        typeof error === 'object' &&
        error !== null &&
        typeof (error as Partial<GooglePaymentsError>).statusCode === 'string'
    );
}
