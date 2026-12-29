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

const currenciesWithNoDecimals = [
    'BIF',
    'CLP',
    'DJF',
    'GNF',
    'ISK',
    'JPY',
    'KMF',
    'KRW',
    'PYG',
    'RWF',
    'UGX',
    'UYI',
    'VND',
    'VUV',
    'XAF',
    'XOF',
    'XPF',
];

const currenciesWithThreeDecimals = ['BHD', 'IQD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND'];

const currenciesWithFourDecimals = ['CLF', 'UYW'];

const CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/;

export function getFractionDigits(currencyCode: string): number {
    if (currenciesWithNoDecimals.includes(currencyCode)) {
        return 0;
    }

    if (currenciesWithThreeDecimals.includes(currencyCode)) {
        return 3;
    }

    if (currenciesWithFourDecimals.includes(currencyCode)) {
        return 4;
    }

    return 2;
}

export function formatAmountInMajorUnits(amount: number, currencyCode: string): string {
    if (!Number.isSafeInteger(amount) || amount < 0) {
        throw new ConfigurationError('Transaction amount must be a non-negative integer.');
    }

    if (!CURRENCY_CODE_PATTERN.test(currencyCode)) {
        throw new ConfigurationError(`Malformed currency code: ${currencyCode}.`);
    }

    const fractionDigits = getFractionDigits(currencyCode);
    const amountString = String(amount).padStart(fractionDigits + 1, '0');

    if (fractionDigits === 0) {
        return amountString;
    }

    const decimalPosition = amountString.length - fractionDigits;

    return `${amountString.slice(0, decimalPosition)}.${amountString.slice(decimalPosition)}`;
}
