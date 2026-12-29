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

import type { PaymentProductFactory } from '../interfaces/PaymentProductFactory';
import { DefaultPaymentProductFactory } from './DefaultPaymentProductFactory';
import type { ServiceFactory } from '../interfaces/ServiceFactory';
import type { ApiClient } from '../interfaces/ApiClient';
import { DefaultApiClient } from '../DefaultApiClient';
import { CacheManager } from '../utils/CacheManager';
import type { PaymentProductService } from '../../services/interfaces/PaymentProductService';
import type { EncryptionService } from '../../services/interfaces/EncryptionService';
import type { ClientService } from '../../services/interfaces/ClientService';
import type { ClickToPayService } from '../../services/interfaces/ClickToPayService';
import type { GooglePayService } from '../../services/interfaces/GooglePayService';
import { DefaultEncryptionService } from '../../services/DefaultEncryptionService';
import { DefaultClientService } from '../../services/DefaultClientService';
import { DefaultPaymentProductService } from '../../services/DefaultPaymentProductService';
import { NetceteraClickToPayService } from '../clickToPay/NetceteraClickToPayService';
import { DefaultGooglePayService } from '../googlePay/DefaultGooglePayService';
import type {
    ClickToPayConfig,
    GooglePayConfig,
    PaymentContextWithAmount,
    PaymentProduct320SpecificData,
    SdkConfiguration,
    SessionData,
} from '../../domain';
import { ConfigurationError, GooglePayError, GooglePayErrorReason, ResponseError } from '../../domain';

export interface ServiceFactoryProps {
    sessionData: SessionData;
    configuration?: SdkConfiguration;
    paymentProductService?: PaymentProductService;
    encryptionService?: EncryptionService;
    clientService?: ClientService;
    clickToPayService?: ClickToPayService;
    googlePayService?: GooglePayService;
    apiClient?: ApiClient;
    paymentProductFactory?: PaymentProductFactory;
}

export class DefaultServiceFactory implements ServiceFactory {
    private readonly apiClient: ApiClient;
    private readonly encryptionService: EncryptionService;
    private readonly paymentProductService: PaymentProductService;
    private readonly paymentProductFactory: PaymentProductFactory;
    private readonly clientService: ClientService;
    private readonly cacheManager: CacheManager;
    private readonly clickToPayService?: ClickToPayService;
    private readonly googlePayService?: GooglePayService;

    constructor(props: ServiceFactoryProps) {
        this.apiClient =
            props.apiClient ??
            new DefaultApiClient(
                props.sessionData.clientApiUrl,
                props.sessionData.customerId,
                props.sessionData.clientSessionId,
                props.configuration?.appIdentifier,
            );

        this.paymentProductFactory = props.paymentProductFactory ?? new DefaultPaymentProductFactory();
        this.cacheManager = new CacheManager();

        this.encryptionService =
            props.encryptionService ??
            new DefaultEncryptionService(
                props.sessionData,
                this.getCacheManager(),
                this.apiClient,
                props.configuration,
            );

        this.clientService = props.clientService ?? new DefaultClientService(this.getCacheManager(), this.apiClient);

        this.paymentProductService =
            props.paymentProductService ??
            new DefaultPaymentProductService(this.getCacheManager(), this.apiClient, this.paymentProductFactory);

        this.clickToPayService = props.clickToPayService;
        this.googlePayService = props.googlePayService;
    }

    getEncryptionService(): EncryptionService {
        return this.encryptionService;
    }

    getPaymentProductService(): PaymentProductService {
        return this.paymentProductService;
    }

    getCacheManager(): CacheManager {
        return this.cacheManager;
    }

    getClientService(): ClientService {
        return this.clientService;
    }

    async getClickToPayService(
        context: PaymentContextWithAmount,
        config?: ClickToPayConfig,
    ): Promise<ClickToPayService> {
        if (this.clickToPayService) {
            return this.clickToPayService;
        }

        const product = await this.paymentProductService.getPaymentProduct(5002, context);
        const specificData = product.paymentProduct5002SpecificData;

        if (!specificData) {
            throw new ConfigurationError('Click to Pay is not available for this session.');
        }

        return new NetceteraClickToPayService(specificData, context, config ?? {});
    }

    async getGooglePayService(context: PaymentContextWithAmount, config: GooglePayConfig): Promise<GooglePayService> {
        if (this.googlePayService) {
            return this.googlePayService;
        }

        const specificData = await this.getGooglePaySpecificData(context);

        return new DefaultGooglePayService(specificData, context, config);
    }

    private async getGooglePaySpecificData(context: PaymentContextWithAmount): Promise<PaymentProduct320SpecificData> {
        let specificData: PaymentProduct320SpecificData | undefined;

        try {
            const product = await this.paymentProductService.getPaymentProduct(320, context);

            specificData = product.paymentProduct320SpecificData;
        } catch (error) {
            if (error instanceof ResponseError && error.httpStatusCode === 404) {
                throw new GooglePayError(
                    'Google Pay is not available for this session.',
                    { reason: GooglePayErrorReason.NOT_AVAILABLE },
                    { cause: error },
                );
            }

            throw error;
        }

        if (!specificData) {
            throw new GooglePayError('Google Pay is not available for this session.', {
                reason: GooglePayErrorReason.NOT_AVAILABLE,
            });
        }

        return specificData;
    }
}
