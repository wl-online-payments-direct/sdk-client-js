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

import {
    ConfigurationError,
    type GooglePayConfig,
    type GooglePayEvent,
    type GooglePayEventHandlers,
    InvalidArgumentError,
    SdkError,
} from '../../domain';
import type { GooglePayService } from '../../services/interfaces/GooglePayService';
import type { GooglePayInstance } from './interfaces/GooglePayInstance';
import type { GooglePayComponentBuilder } from './interfaces/GooglePayComponentBuilder';
import { TypedEventHandlers } from '../../infrastructure/utils/TypedEventHandlers';
import { DefaultGooglePayInstance } from './DefaultGooglePayInstance';

export class DefaultGooglePayComponentBuilder implements GooglePayComponentBuilder {
    private readonly handlers = new TypedEventHandlers<GooglePayEventHandlers>();
    private configuration?: GooglePayConfig;
    private mountStarted = false;

    constructor(private readonly loadGooglePayService: (config: GooglePayConfig) => Promise<GooglePayService>) {}

    config(config: GooglePayConfig): this {
        this.requireNotMounted();
        this.configuration = config;

        return this;
    }

    on<E extends GooglePayEvent>(event: E, handler: GooglePayEventHandlers[E]): this {
        this.requireNotMounted();
        this.handlers.set(event, handler);

        return this;
    }

    async mount(containerId: string): Promise<GooglePayInstance> {
        this.requireNotMounted();

        if (typeof document === 'undefined') {
            throw new ConfigurationError('Google Pay can only be mounted in a browser.');
        }

        const container = document.getElementById(containerId);

        if (!container) {
            throw new InvalidArgumentError(`Google Pay: no element found with id "${containerId}".`);
        }

        if (!this.configuration) {
            throw new ConfigurationError('Google Pay configuration is required.');
        }

        this.mountStarted = true;

        try {
            const service = await this.loadGooglePayService(this.configuration);

            this.registerHandlers(service);
            await service.mount(container);

            return new DefaultGooglePayInstance(service);
        } catch (error) {
            this.mountStarted = false;

            throw error instanceof SdkError
                ? error
                : new ConfigurationError('Failed to initialize Google Pay component', undefined, { cause: error });
        }
    }

    private requireNotMounted(): void {
        if (this.mountStarted) {
            throw new ConfigurationError('Google Pay configuration cannot be changed after mounting has started.');
        }
    }

    private registerHandlers(service: GooglePayService): void {
        this.handlers.forEach((event, handler) => service.on(event, handler));
    }
}
