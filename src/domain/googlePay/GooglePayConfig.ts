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

import type { GooglePayEnvironment } from './GooglePayEnvironment';
import type { GooglePayCheckoutOption } from './GooglePayCheckoutOption';
import type { GooglePayCardOptions } from './GooglePayCardOptions';
import type { GooglePayButtonOptions } from './GooglePayButtonOptions';
import type { GooglePayShippingConfig } from './GooglePayShippingConfig';
import type { GooglePayBillingAddressConfig } from './GooglePayBillingAddressConfig';
import type { GooglePayDisplayItem } from './GooglePayDisplayItem';
import type { GooglePayTotalStatus } from './GooglePayTotalStatus';
import type { GooglePayOffer } from './GooglePayOffer';
import type { GooglePayPaymentResult } from './GooglePayPaymentResult';
import type { GooglePayAuthorizationResult } from './GooglePayAuthorizationResult';
import type { GooglePayPaymentDataChange } from './GooglePayPaymentDataChange';
import type { GooglePayPaymentDataUpdate } from './GooglePayPaymentDataUpdate';

export interface GooglePayConfig {
    environment?: GooglePayEnvironment;
    pspid: string;
    merchantName: string;
    googleMerchantId?: string;
    acquirerCountryCode?: string;
    checkoutOption?: GooglePayCheckoutOption;
    cspNonce?: string;
    cards?: GooglePayCardOptions;
    button?: GooglePayButtonOptions;
    emailRequired?: boolean;
    shipping?: GooglePayShippingConfig;
    billingAddress?: GooglePayBillingAddressConfig;
    displayItems?: GooglePayDisplayItem[];
    totalLabel?: string;
    totalStatus?: GooglePayTotalStatus;
    offers?: GooglePayOffer[];
    authorizePayment?: (payment: GooglePayPaymentResult) => Promise<GooglePayAuthorizationResult>;
    updatePaymentData?: (change: GooglePayPaymentDataChange) => Promise<GooglePayPaymentDataUpdate>;
}
