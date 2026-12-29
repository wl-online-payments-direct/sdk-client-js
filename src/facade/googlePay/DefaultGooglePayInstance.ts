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

import { ConfigurationError } from '../../domain';
import type { GooglePayService } from '../../services/interfaces/GooglePayService';
import type { GooglePayInstance } from './interfaces/GooglePayInstance';

export class DefaultGooglePayInstance implements GooglePayInstance {
    private active = true;

    constructor(private readonly googlePayService: GooglePayService) {}

    unmount(): void {
        if (!this.active) {
            throw new ConfigurationError('Google Pay component has been unmounted.');
        }

        this.active = false;
        this.googlePayService.unmount();
    }
}
