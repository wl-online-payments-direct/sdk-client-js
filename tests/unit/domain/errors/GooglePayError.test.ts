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
import { GooglePayError, SdkError, SdkErrorType } from '../../../../src';

describe('GooglePayError', () => {
    it('should set the message, name and code to GOOGLE_PAY_ERROR', () => {
        const error = new GooglePayError('This merchant is not enabled for Google Pay.');

        expect(error.message).toBe('This merchant is not enabled for Google Pay.');
        expect(error.name).toBe(SdkErrorType.GOOGLE_PAY_ERROR);
        expect(error.code).toBe(SdkErrorType.GOOGLE_PAY_ERROR);
    });

    it('should leave metadata undefined when not provided', () => {
        const error = new GooglePayError('This merchant is not enabled for Google Pay.');

        expect(error.metadata).toBeUndefined();
    });

    it('should carry the provided metadata', () => {
        const error = new GooglePayError('This merchant is not enabled for Google Pay.', {
            reason: 'MERCHANT_ACCOUNT_ERROR',
        });

        expect(error.metadata).toEqual({ reason: 'MERCHANT_ACCOUNT_ERROR' });
    });

    it('should expose the reason of the metadata, and undefined when there is none', () => {
        expect(new GooglePayError('Not available.', { reason: 'NOT_AVAILABLE' }).reason).toBe('NOT_AVAILABLE');
        expect(new GooglePayError('Not available.').reason).toBeUndefined();
        expect(new GooglePayError('Not available.', { reason: 42 }).reason).toBeUndefined();
    });

    it('should keep the cause', () => {
        const cause = new Error('original');

        expect(new GooglePayError('Failed.', undefined, { cause }).cause).toBe(cause);
    });

    it('should be an instanceof SdkError and Error', () => {
        const error = new GooglePayError('This merchant is not enabled for Google Pay.');

        expect(error).toBeInstanceOf(SdkError);
        expect(error).toBeInstanceOf(Error);
    });
});
