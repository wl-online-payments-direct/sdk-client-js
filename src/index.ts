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

import { OnlinePaymentSdk } from './facade/OnlinePaymentSdk';
import type { SdkConfiguration, SessionData } from './domain';

export * from './domain';
export * from './facade/OnlinePaymentSdk';
export * from './facade/interfaces/ComponentBuilder';
export * from './facade/clickToPay/interfaces/ClickToPayInstance';
export * from './facade/clickToPay/interfaces/ClickToPayComponentBuilder';
export * from './facade/googlePay/interfaces/GooglePayInstance';
export * from './facade/googlePay/interfaces/GooglePayComponentBuilder';

/**
 * Initializes the SDK with the provided data.
 */
export function init(sessionData: SessionData, configuration?: SdkConfiguration) {
    return new OnlinePaymentSdk(sessionData, configuration);
}
