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

export const GoogleCallbackIntent = {
    PAYMENT_AUTHORIZATION: 'PAYMENT_AUTHORIZATION',
    SHIPPING_ADDRESS: 'SHIPPING_ADDRESS',
    SHIPPING_OPTION: 'SHIPPING_OPTION',
    PAYMENT_METHOD: 'PAYMENT_METHOD',
    OFFER: 'OFFER',
} as const;

export interface GooglePaymentOptions {
    environment?: string;
    nonce?: string;
    merchantInfo?: GoogleMerchantInfo;
    paymentDataCallbacks?: GooglePaymentDataCallbacks;
}

export interface GooglePaymentDataCallbacks {
    onPaymentAuthorized?: (paymentData: GooglePaymentData) => Promise<GooglePaymentAuthorizationResult>;
    onPaymentDataChanged?: (
        intermediatePaymentData: GoogleIntermediatePaymentData,
    ) => Promise<GooglePaymentDataRequestUpdate>;
}

export interface GoogleBillingAddressParameters {
    format?: string;
    phoneNumberRequired?: boolean;
}

export interface GoogleCardParameters {
    allowedAuthMethods: string[];
    allowedCardNetworks: string[];
    allowCreditCards?: boolean;
    allowPrepaidCards?: boolean;
    allowedIssuerCountryCodes?: string[];
    blockedIssuerCountryCodes?: string[];
    billingAddressRequired?: boolean;
    billingAddressParameters?: GoogleBillingAddressParameters;
}

export interface GoogleTokenizationSpecification {
    type: 'PAYMENT_GATEWAY';
    parameters: {
        gateway: string;
        gatewayMerchantId: string;
    };
}

export interface GoogleCardPaymentMethod {
    type: 'CARD';
    parameters: GoogleCardParameters;
    tokenizationSpecification?: GoogleTokenizationSpecification;
}

export interface GoogleIsReadyToPayRequest {
    apiVersion: number;
    apiVersionMinor: number;
    allowedPaymentMethods: GoogleCardPaymentMethod[];
}

export interface GoogleIsReadyToPayResponse {
    result: boolean;
}

export interface GoogleMerchantInfo {
    merchantName: string;
    merchantId?: string;
}

export interface GoogleDisplayItem {
    label: string;
    type: string;
    price: string;
    status?: string;
}

export interface GoogleTransactionInfo {
    totalPriceStatus: string;
    totalPrice: string;
    currencyCode: string;
    countryCode: string;
    checkoutOption?: string;
    displayItems?: GoogleDisplayItem[];
    totalPriceLabel?: string;
}

export interface GoogleShippingAddressParameters {
    allowedCountryCodes?: string[];
    phoneNumberRequired?: boolean;
}

export interface GoogleSelectionOption {
    id: string;
    label: string;
    description?: string;
}

export interface GoogleShippingOptionParameters {
    shippingOptions: GoogleSelectionOption[];
    defaultSelectedOptionId?: string;
}

export interface GoogleOfferDetail {
    redemptionCode: string;
    description: string;
}

export interface GoogleOfferInfo {
    offers: GoogleOfferDetail[];
}

export interface GooglePaymentDataRequest {
    apiVersion: number;
    apiVersionMinor: number;
    merchantInfo: GoogleMerchantInfo;
    allowedPaymentMethods: GoogleCardPaymentMethod[];
    transactionInfo: GoogleTransactionInfo;
    callbackIntents?: string[];
    emailRequired?: boolean;
    shippingAddressRequired?: boolean;
    shippingAddressParameters?: GoogleShippingAddressParameters;
    shippingOptionRequired?: boolean;
    shippingOptionParameters?: GoogleShippingOptionParameters;
    offerInfo?: GoogleOfferInfo;
}

export interface GoogleButtonOptions {
    onClick: () => void;
    allowedPaymentMethods?: GoogleCardPaymentMethod[];
    buttonType?: string;
    buttonColor?: string;
    buttonBorderType?: string;
    buttonSizeMode?: string;
    buttonLocale?: string;
    buttonRadius?: number;
}

export interface GoogleAddress {
    name?: string;
    address1?: string;
    address2?: string;
    address3?: string;
    locality?: string;
    administrativeArea?: string;
    postalCode?: string;
    countryCode?: string;
    phoneNumber?: string;
}

export interface GoogleIntermediateAddress {
    administrativeArea: string;
    countryCode: string;
    locality: string;
    postalCode: string;
}

export interface GooglePaymentData {
    email?: string;
    shippingAddress?: GoogleAddress;
    paymentMethodData: {
        description?: string;
        info?: {
            billingAddress?: GoogleAddress;
        };
        tokenizationData: {
            token: string;
        };
    };
    shippingOptionData?: {
        id: string;
    };
}

export interface GoogleIntermediatePaymentData {
    callbackTrigger?: string;
    shippingAddress?: GoogleIntermediateAddress;
    shippingOptionData?: {
        id: string;
    };
    offerData?: {
        redemptionCodes: string[];
    };
    paymentMethodData?: {
        type: string;
        info?: {
            cardNetwork?: string;
            cardFundingSource?: string;
            billingAddress?: GoogleIntermediateAddress;
        };
    };
}

export interface GooglePaymentDataError {
    reason: string;
    message: string;
    intent: string;
}

export interface GooglePaymentDataRequestUpdate {
    newTransactionInfo?: GoogleTransactionInfo;
    newShippingOptionParameters?: GoogleShippingOptionParameters;
    newOfferInfo?: GoogleOfferInfo;
    error?: GooglePaymentDataError;
}

export interface GooglePaymentAuthorizationResult {
    transactionState: 'SUCCESS' | 'ERROR';
    error?: GooglePaymentDataError;
}

export interface GooglePaymentsError {
    statusCode: string;
    statusMessage?: string;
}

export interface GooglePaymentsClient {
    isReadyToPay(request: GoogleIsReadyToPayRequest): Promise<GoogleIsReadyToPayResponse>;
    createButton(options: GoogleButtonOptions): HTMLElement;
    loadPaymentData(request: GooglePaymentDataRequest): Promise<GooglePaymentData>;
}

export interface GooglePaymentsApi {
    PaymentsClient: new (options: GooglePaymentOptions) => GooglePaymentsClient;
}

export interface GooglePayWindow extends Window {
    google?: {
        payments?: {
            api?: GooglePaymentsApi;
        };
    };
}
