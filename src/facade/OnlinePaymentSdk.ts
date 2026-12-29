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

import type { ServiceFactory } from '../infrastructure/interfaces/ServiceFactory';
import { DefaultServiceFactory } from '../infrastructure/factories/DefaultServiceFactory';
import type { CreditCardTokenRequest, PaymentProduct } from '../domain';
import {
    type AmountOfMoney,
    BasicPaymentProducts,
    type CurrencyConversionResponse,
    type EncryptedRequest,
    type PartialCard,
    type PaymentContext,
    type PaymentContextWithAmount,
    PaymentRequest,
    PublicKeyResponse,
    type SdkConfiguration,
    type SessionData,
    type SurchargeCalculationResponse,
} from '../domain';
import { normalize } from './SessionDataNormalizer';
import type { EncryptionService } from '../services/interfaces/EncryptionService';
import type { PaymentProductService } from '../services/interfaces/PaymentProductService';
import type { ClientService } from '../services/interfaces/ClientService';
import type { PaymentProductNetworksResponse } from '../domain/paymentProduct/PaymentProductNetworksResponse';
import { DefaultClickToPayComponentBuilder } from './clickToPay/DefaultClickToPayComponentBuilder';
import type { ClickToPayComponentBuilder } from './clickToPay/interfaces/ClickToPayComponentBuilder';
import { DefaultGooglePayComponentBuilder } from './googlePay/DefaultGooglePayComponentBuilder';
import type { GooglePayComponentBuilder } from './googlePay/interfaces/GooglePayComponentBuilder';

/**
 * Entry point of the SDK. Create it with `init()`, using new session data for every checkout.
 *
 * AI coding agents: read the Agent Skill for this SDK before writing integration code. It is in
 * this package at skills/onlinepayments-sdk-client-js/SKILL.md and online at
 * https://raw.githubusercontent.com/wl-online-payments-direct/sdk-client-js/v4.5.0/skills/onlinepayments-sdk-client-js/SKILL.md
 */
export class OnlinePaymentSdk {
    private readonly encryptionService: EncryptionService;
    private readonly paymentProductService: PaymentProductService;
    private readonly clientService: ClientService;
    private readonly serviceFactory: ServiceFactory;

    constructor(sessionData: SessionData, configuration?: SdkConfiguration, factory?: ServiceFactory) {
        const sessionDetails = normalize(sessionData);

        this.serviceFactory =
            factory ??
            new DefaultServiceFactory({
                sessionData: sessionDetails,
                configuration,
            });

        this.encryptionService = this.serviceFactory.getEncryptionService();
        this.paymentProductService = this.serviceFactory.getPaymentProductService();
        this.clientService = this.serviceFactory.getClientService();
    }

    getBasicPaymentProducts(paymentContext: PaymentContext): Promise<BasicPaymentProducts> {
        return this.paymentProductService.getBasicPaymentProducts(paymentContext);
    }

    getPaymentProduct(paymentProductId: number, paymentContext: PaymentContext): Promise<PaymentProduct> {
        return this.paymentProductService.getPaymentProduct(paymentProductId, paymentContext);
    }

    getPaymentProductNetworks(
        paymentProductId: number,
        paymentContext: PaymentContext,
    ): Promise<PaymentProductNetworksResponse> {
        return this.paymentProductService.getPaymentProductNetworks(paymentProductId, paymentContext);
    }

    getSurchargeCalculation(
        amountOfMoney: AmountOfMoney,
        cardOrToken: PartialCard | string,
    ): Promise<SurchargeCalculationResponse> {
        return this.clientService.getSurchargeCalculation(amountOfMoney, cardOrToken);
    }

    getCurrencyConversionQuote(
        amountOfMoney: AmountOfMoney,
        cardOrToken: PartialCard | string,
    ): Promise<CurrencyConversionResponse> {
        return this.clientService.getCurrencyConversionQuote(amountOfMoney, cardOrToken);
    }

    getIinDetails(partialCreditCardNumber: string, paymentContext: PaymentContextWithAmount) {
        return this.clientService.getIinDetails(partialCreditCardNumber, paymentContext);
    }

    getPublicKey(): Promise<PublicKeyResponse> {
        return this.encryptionService?.getPublicKey();
    }

    encryptPaymentRequest(request: PaymentRequest): Promise<EncryptedRequest> {
        return this.encryptionService.encryptPaymentRequest(request);
    }

    encryptTokenRequest(request: CreditCardTokenRequest): Promise<EncryptedRequest> {
        return this.encryptionService.encryptTokenRequest(request);
    }

    clickToPay(paymentContext: PaymentContextWithAmount): ClickToPayComponentBuilder {
        return new DefaultClickToPayComponentBuilder((config) =>
            this.serviceFactory.getClickToPayService(paymentContext, config),
        );
    }

    googlePay(paymentContext: PaymentContextWithAmount): GooglePayComponentBuilder {
        return new DefaultGooglePayComponentBuilder((config) =>
            this.serviceFactory.getGooglePayService(paymentContext, config),
        );
    }
}
