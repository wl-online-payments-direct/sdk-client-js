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

import { AccountOnFileAttribute, AccountOnFileAttributeStatus } from './AccountOnFileAttribute';

export class AccountOnFile {
    private readonly attributeByKey: Record<string, AccountOnFileAttribute | undefined>;

    constructor(
        readonly id: string,
        readonly paymentProductId: number,
        readonly label?: string,
        private readonly attributes: AccountOnFileAttribute[] = [],
    ) {
        this.attributeByKey = this.attributes.reduce(
            (result, attribute) => ({
                ...result,
                [attribute.key]: attribute,
            }),
            {},
        );
    }

    getValue(fieldId: string): string | undefined {
        return this.attributeByKey[fieldId]?.value;
    }

    getAttribute(fieldId: string): AccountOnFileAttribute | undefined {
        return this.attributeByKey[fieldId];
    }

    getRequiredAttributes(): AccountOnFileAttribute[] {
        return this.attributes.filter((attribute) => attribute.status === AccountOnFileAttributeStatus.MUST_WRITE);
    }

    getWritableAttributes(): AccountOnFileAttribute[] {
        return this.attributes.filter((attribute) => !this.isReadOnly(attribute));
    }

    getReadOnlyAttributes(): AccountOnFileAttribute[] {
        return this.attributes.filter((attribute) => this.isReadOnly(attribute));
    }

    isWritable(fieldId: string): boolean {
        const attribute = this.attributeByKey[fieldId];

        return !attribute || !this.isReadOnly(attribute);
    }

    private isReadOnly(attribute: AccountOnFileAttribute): boolean {
        return attribute.status === AccountOnFileAttributeStatus.READ_ONLY && !!attribute.value;
    }
}
