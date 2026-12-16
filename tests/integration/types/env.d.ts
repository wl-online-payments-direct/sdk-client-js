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

/// <reference types="vite/client" />

export interface ImportMetaEnv {
    readonly VITE_ONLINEPAYMENTS_SDK_HOST?: string;
    readonly VITE_ONLINEPAYMENTS_SDK_API_ID?: string;
    readonly VITE_ONLINEPAYMENTS_SDK_API_SECRET?: string;
    readonly VITE_ONLINEPAYMENTS_SDK_MERCHANT_ID?: string;

    // the following environment variables are used in surcharge-calculation.test.ts and currency-conversion.test.ts
    // @fixme: Once the default demo merchant has been configured to support surcharge and currency conversion, these
    // environment variables can be removed
    readonly VITE_MERCHANT_SURCHARGE_CURRENCY_CONVERSION?: string;
    readonly VITE_MERCHANT_KEY_SURCHARGE_CURRENCY_CONVERSION?: string;
    readonly VITE_MERCHANT_SECRET_KEY_SURCHARGE_CURRENCY_CONVERSION?: string;
    readonly VITE_PARTIAL_CREDIT_CARD_NUMBER_WITH_SURCHARGE_CURRENCY_CONVERSION?: string;
    readonly VITE_CARD_TOKEN_WITH_SURCHARGE_CURRENCY_CONVERSION?: string;
    readonly VITE_CARD_TOKEN_WITHOUT_SURCHARGE_CURRENCY_CONVERSION?: string;
    readonly VITE_PRODUCT_ID_WITH_SURCHARGE_CURRENCY_CONVERSION?: string;
    readonly VITE_PARTIAL_CREDIT_CARD_NUMBER_WITHOUT_SURCHARGE_CURRENCY_CONVERSION?: string;
    readonly VITE_PRODUCT_ID_WITHOUT_SURCHARGE_CURRENCY_CONVERSION?: string;
    readonly VITE_PRODUCT_TYPE_ID_SURCHARGE_CURRENCY_CONVERSION?: string;
    readonly VITE_PRODUCT_TYPE_VERSION_SURCHARGE_CURRENCY_CONVERSION?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
