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

import { SdkError, type SdkErrorMetadata, SdkErrorType } from './SdkError';

export class GooglePayError extends SdkError {
    constructor(message: string, metadata?: SdkErrorMetadata, options?: ErrorOptions) {
        super(message, SdkErrorType.GOOGLE_PAY_ERROR, metadata, options);
    }

    get reason(): string | undefined {
        const reason = (this.metadata as Record<string, unknown> | undefined)?.reason;

        return typeof reason === 'string' ? reason : undefined;
    }
}
