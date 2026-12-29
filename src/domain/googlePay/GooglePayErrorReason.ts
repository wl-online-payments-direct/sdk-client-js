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

export enum GooglePayErrorReason {
    /** Google Pay is not available for this customer or this merchant: hide the Google Pay button. */
    NOT_AVAILABLE = 'NOT_AVAILABLE',
    /** The Google Pay script could not be loaded, for example because the customer is offline or blocks it. */
    LIBRARY_LOAD_FAILED = 'LIBRARY_LOAD_FAILED',
    /** The Google Pay script did not load in time. */
    LIBRARY_LOAD_TIMEOUT = 'LIBRARY_LOAD_TIMEOUT',
    /** The Google Pay script loaded, but the Google Pay API is not available in it. */
    LIBRARY_UNAVAILABLE = 'LIBRARY_UNAVAILABLE',
}
