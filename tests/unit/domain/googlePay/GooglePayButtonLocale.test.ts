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
import { GOOGLE_PAY_BUTTON_LOCALES } from '../../../../src';

describe('GOOGLE_PAY_BUTTON_LOCALES', () => {
    it('contains only two-letter lowercase ISO 639-1 codes', () => {
        GOOGLE_PAY_BUTTON_LOCALES.forEach((locale) => {
            expect(locale).toMatch(/^[a-z]{2}$/);
        });
    });

    it('contains no duplicates', () => {
        expect(new Set(GOOGLE_PAY_BUTTON_LOCALES).size).toBe(GOOGLE_PAY_BUTTON_LOCALES.length);
    });
});
