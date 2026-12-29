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

import type { GooglePayService } from '../../services/interfaces/GooglePayService';
import {
    ConfigurationError,
    type GooglePayConfig,
    GooglePayError,
    GooglePayErrorReason,
    type GooglePayEvent,
    type GooglePayEventHandlers,
    type GooglePayPaymentDataUpdate,
    GooglePayTotalStatus,
    type PaymentContextWithAmount,
    type PaymentProduct320SpecificData,
    SdkError,
} from '../../domain';
import {
    GoogleCallbackIntent,
    type GoogleIntermediatePaymentData,
    type GoogleIsReadyToPayRequest,
    type GoogleIsReadyToPayResponse,
    type GooglePaymentAuthorizationResult,
    type GooglePaymentData,
    type GooglePaymentDataRequest,
    type GooglePaymentDataRequestUpdate,
    type GooglePaymentsClient,
} from './GooglePayTypes';
import { type GooglePayClientCallbacks, loadGooglePayClient } from './GooglePayClientLoader';
import {
    buildGooglePayRequests,
    buildOfferInfo,
    buildShippingOptionParameters,
    buildTransactionInfo,
    type GooglePayTransactionState,
    validateTotalStatus,
} from './GooglePayRequestBuilder';
import {
    createDefaultSheetError,
    getTriggerIntent,
    isGooglePayCancellation,
    mapAuthorizationResult,
    mapGooglePayError,
    mapPaymentDataChange,
    mapPaymentResult,
    mapSheetError,
    type GooglePayPaymentState,
} from './GooglePayEventMapper';
import { Util } from '../utils/Util';
import { TypedEventHandlers } from '../utils/TypedEventHandlers';

type PaymentSheetState = GooglePayPaymentState & GooglePayTransactionState;

export class DefaultGooglePayService implements GooglePayService {
    private button: HTMLElement | null = null;
    private paymentInProgress = false;
    private callbackIntents: string[] = [];
    private sheetState: PaymentSheetState;
    private readonly handlers = new TypedEventHandlers<GooglePayEventHandlers>();

    constructor(
        private readonly specificData: PaymentProduct320SpecificData,
        private readonly context: PaymentContextWithAmount,
        private readonly config: GooglePayConfig,
        private readonly loadClient: (
            config: GooglePayConfig,
            callbacks?: GooglePayClientCallbacks,
        ) => Promise<GooglePaymentsClient> = loadGooglePayClient,
    ) {
        this.sheetState = this.createInitialSheetState();
    }

    on<E extends GooglePayEvent>(event: E, handler: GooglePayEventHandlers[E]): GooglePayService {
        this.handlers.set(event, handler);

        return this;
    }

    async mount(container: HTMLElement): Promise<void> {
        try {
            const { isReadyToPayRequest, paymentDataRequest, buttonOptions } = buildGooglePayRequests(
                this.specificData,
                this.context,
                this.config,
            );

            this.callbackIntents = paymentDataRequest.callbackIntents ?? [];

            const client = await this.loadClient(this.config, this.createClientCallbacks(paymentDataRequest));

            await this.ensureAvailable(client, isReadyToPayRequest);

            const button = client.createButton({
                ...buttonOptions,
                onClick: () => void this.processPayment(client, paymentDataRequest),
            });

            this.button = button;
            container.appendChild(button);
        } catch (error) {
            this.resetState();

            throw error instanceof SdkError
                ? error
                : new ConfigurationError('Failed to initialize Google Pay component', undefined, { cause: error });
        }
    }

    unmount(): void {
        this.button?.remove();
        this.resetState();
    }

    private async ensureAvailable(
        client: GooglePaymentsClient,
        isReadyToPayRequest: GoogleIsReadyToPayRequest,
    ): Promise<void> {
        let response: GoogleIsReadyToPayResponse;

        try {
            response = await client.isReadyToPay(isReadyToPayRequest);
        } catch (error) {
            throw mapGooglePayError(error);
        }

        if (!response.result) {
            throw new GooglePayError('Google Pay is not available for this customer.', {
                reason: GooglePayErrorReason.NOT_AVAILABLE,
            });
        }
    }

    private async processPayment(
        client: GooglePaymentsClient,
        paymentDataRequest: GooglePaymentDataRequest,
    ): Promise<void> {
        if (this.paymentInProgress) {
            return;
        }

        const button = this.button;

        this.paymentInProgress = true;
        this.sheetState = this.createInitialSheetState();

        try {
            const paymentData = await client.loadPaymentData(paymentDataRequest);
            const { encryptedPaymentData, ...resultWithoutToken } = mapPaymentResult(
                paymentData,
                this.sheetState,
                this.context.amountOfMoney.currencyCode,
            );
            // With authorizePayment the merchant already received the token there, so it is not sent again.
            const result = this.config.authorizePayment
                ? resultWithoutToken
                : { encryptedPaymentData, ...resultWithoutToken };

            if (this.isMounted(button)) {
                this.dispatch('paymentSuccess', (handler) => handler(result));
            }
        } catch (error) {
            if (!this.isMounted(button)) {
                return;
            }

            if (isGooglePayCancellation(error)) {
                this.dispatch('paymentCancel', (handler) => handler());
            } else {
                this.dispatch('paymentError', (handler) => handler(mapGooglePayError(error)));
            }
        } finally {
            this.paymentInProgress = false;
        }
    }

    private createClientCallbacks(paymentDataRequest: GooglePaymentDataRequest): GooglePayClientCallbacks | undefined {
        const { authorizePayment, updatePaymentData } = this.config;

        if (!authorizePayment && !updatePaymentData) {
            return undefined;
        }

        return {
            merchantInfo: paymentDataRequest.merchantInfo,
            paymentDataCallbacks: {
                ...(authorizePayment
                    ? { onPaymentAuthorized: (paymentData) => this.handlePaymentAuthorized(paymentData) }
                    : {}),
                ...(updatePaymentData ? { onPaymentDataChanged: (data) => this.handlePaymentDataChanged(data) } : {}),
            },
        };
    }

    private async handlePaymentAuthorized(paymentData: GooglePaymentData): Promise<GooglePaymentAuthorizationResult> {
        const registeredIntents = this.callbackIntents;
        const authorizePayment = this.config.authorizePayment;

        if (!this.button || !authorizePayment) {
            return {
                transactionState: 'ERROR',
                error: createDefaultSheetError(GoogleCallbackIntent.PAYMENT_AUTHORIZATION, registeredIntents),
            };
        }

        try {
            const result = await authorizePayment(
                mapPaymentResult(paymentData, this.sheetState, this.context.amountOfMoney.currencyCode),
            );

            return mapAuthorizationResult(result, registeredIntents);
        } catch (error) {
            this.reportCallbackError(error);

            return {
                transactionState: 'ERROR',
                error: createDefaultSheetError(GoogleCallbackIntent.PAYMENT_AUTHORIZATION, registeredIntents),
            };
        }
    }

    private async handlePaymentDataChanged(
        data: GoogleIntermediatePaymentData,
    ): Promise<GooglePaymentDataRequestUpdate> {
        const registeredIntents = this.callbackIntents;
        const change = mapPaymentDataChange(data);
        const callbackIntent = getTriggerIntent(change.callbackTrigger);
        const updatePaymentData = this.config.updatePaymentData;

        if (!this.button || !updatePaymentData) {
            return { error: createDefaultSheetError(callbackIntent, registeredIntents) };
        }

        try {
            const update = await updatePaymentData(change);

            return this.applyPaymentDataUpdate(update, callbackIntent, registeredIntents);
        } catch (error) {
            this.reportCallbackError(error);

            return { error: createDefaultSheetError(callbackIntent, registeredIntents) };
        }
    }

    private applyPaymentDataUpdate(
        update: GooglePayPaymentDataUpdate,
        callbackIntent: string,
        registeredIntents: string[],
    ): GooglePaymentDataRequestUpdate {
        if (typeof update !== 'object' || update === null) {
            throw new ConfigurationError('Google Pay updatePaymentData returned an invalid result.');
        }

        const nextState: PaymentSheetState = {
            ...this.sheetState,
            ...(update.total != null ? { total: update.total } : {}),
            ...(update.totalStatus != null ? { totalStatus: update.totalStatus } : {}),
            ...(update.displayItems != null ? { displayItems: update.displayItems } : {}),
            ...(update.offers != null ? { offers: update.offers } : {}),
        };

        validateTotalStatus(this.config.checkoutOption, nextState.totalStatus);

        const transactionChanged = update.total != null || update.totalStatus != null || update.displayItems != null;
        const googleUpdate: GooglePaymentDataRequestUpdate = {
            ...(transactionChanged
                ? { newTransactionInfo: buildTransactionInfo(this.context, this.config, nextState) }
                : {}),
            ...(update.shippingOptions?.length
                ? { newShippingOptionParameters: buildShippingOptionParameters(update.shippingOptions) }
                : {}),
            ...(update.offers != null ? { newOfferInfo: buildOfferInfo(update.offers) } : {}),
            ...(update.error != null
                ? { error: mapSheetError('updatePaymentData', update.error, callbackIntent, registeredIntents) }
                : {}),
        };

        this.sheetState = nextState;

        return googleUpdate;
    }

    private createInitialSheetState(): PaymentSheetState {
        const { offers } = this.config;

        return {
            total: this.context.amountOfMoney.amount,
            totalStatus: this.config.totalStatus ?? GooglePayTotalStatus.FINAL,
            displayItems: this.config.displayItems ?? [],
            ...(offers?.length ? { offers } : {}),
        };
    }

    private reportCallbackError(error: unknown): void {
        Util.invokeSafely(() => {
            throw error;
        }, 'Google Pay');
    }

    private isMounted(button: HTMLElement | null): boolean {
        return button !== null && this.button === button;
    }

    private resetState(): void {
        this.button = null;
    }

    private dispatch<E extends GooglePayEvent>(event: E, invoke: (handler: GooglePayEventHandlers[E]) => void): void {
        const handler = this.handlers.get(event);

        if (handler) {
            Util.invokeSafely(() => invoke(handler), 'Google Pay');
        }
    }
}
