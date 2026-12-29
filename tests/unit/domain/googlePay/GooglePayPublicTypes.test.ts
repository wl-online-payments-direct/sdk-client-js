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

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_DIR = join(import.meta.dirname, '../../../../src');
const PUBLIC_GOOGLE_PAY_DIRS = ['domain/googlePay', 'facade/googlePay'];

const readTypeScriptFiles = (dir: string): string[] =>
    readdirSync(dir, { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith('.ts'))
        .map((file) => join(dir, file));

describe('Google Pay public types', () => {
    const files = PUBLIC_GOOGLE_PAY_DIRS.flatMap((dir) => readTypeScriptFiles(join(SRC_DIR, dir)));

    it('finds the public Google Pay files', () => {
        expect(files.length).toBeGreaterThan(0);
    });

    it.each(files)('%s does not import from the Google Pay infrastructure', (file) => {
        expect(readFileSync(file, 'utf8')).not.toMatch(/from\s+['"][^'"]*infrastructure\/googlePay/);
    });
});
