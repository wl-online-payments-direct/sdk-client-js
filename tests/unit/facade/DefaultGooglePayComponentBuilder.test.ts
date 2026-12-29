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

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    ConfigurationError,
    type GooglePayConfig,
    GooglePayError,
    type GooglePayInstance,
    InvalidArgumentError,
} from '../../../src';
import { DefaultGooglePayComponentBuilder } from '../../../src/facade/googlePay/DefaultGooglePayComponentBuilder';
import { DefaultGooglePayInstance } from '../../../src/facade/googlePay/DefaultGooglePayInstance';
import type { GooglePayService } from '../../../src/services/interfaces/GooglePayService';

describe('DefaultGooglePayComponentBuilder', () => {
    const CONTAINER_ID = 'google-pay-container';
    const CONFIG: GooglePayConfig = { pspid: 'TestPSPID', merchantName: 'Test Merchant' };

    let mockGooglePayService: GooglePayService;
    let loadGooglePayServiceSpy: ReturnType<typeof vi.fn<(config: GooglePayConfig) => Promise<GooglePayService>>>;

    const createComponent = () => new DefaultGooglePayComponentBuilder(loadGooglePayServiceSpy);

    /** Builds a configured component, mounts it, and returns the resolved post-mount handle. */
    const mountComponent = async (): Promise<GooglePayInstance> => createComponent().config(CONFIG).mount(CONTAINER_ID);

    beforeEach(() => {
        document.body.innerHTML = `<div id="${CONTAINER_ID}"></div>`;

        mockGooglePayService = {
            on: vi.fn().mockReturnThis(),
            mount: vi.fn().mockResolvedValue(undefined),
            unmount: vi.fn(),
        };

        loadGooglePayServiceSpy = vi.fn().mockResolvedValue(mockGooglePayService);
    });

    afterEach(() => {
        vi.restoreAllMocks();
        document.body.innerHTML = '';
    });

    describe('construction and configuration', () => {
        it('should be constructed synchronously without loading the GooglePayService', () => {
            const component = createComponent();

            expect(component).toBeInstanceOf(DefaultGooglePayComponentBuilder);
            expect(loadGooglePayServiceSpy).not.toHaveBeenCalled();
        });

        it('should return this from config() and on() to support chaining', () => {
            const component = createComponent();

            expect(component.config(CONFIG)).toBe(component);
            expect(component.on('paymentError', vi.fn())).toBe(component);
        });
    });

    describe('mount()', () => {
        it('should load the service with the configuration, delegate to it, and resolve to a handle', async () => {
            const component = createComponent().config(CONFIG);

            const api = await component.mount(CONTAINER_ID);

            expect(loadGooglePayServiceSpy).toHaveBeenCalledWith(CONFIG);
            expect(mockGooglePayService.mount).toHaveBeenCalledWith(document.getElementById(CONTAINER_ID));
            expect(api).not.toBe(component);
            expect(api).toBeInstanceOf(DefaultGooglePayInstance);
        });

        it('should register handlers added before mount on the resolved service', async () => {
            const component = createComponent().config(CONFIG);
            const handler = vi.fn();

            component.on('paymentSuccess', handler);
            await component.mount(CONTAINER_ID);

            expect(mockGooglePayService.on).toHaveBeenCalledWith('paymentSuccess', handler);
        });

        it('should reject without paymentError when the container id is not found', async () => {
            const component = createComponent().config(CONFIG);
            const paymentErrorHandler = vi.fn();

            component.on('paymentError', paymentErrorHandler);

            const rejection = await component.mount('does-not-exist').catch((error) => error);

            expect(rejection).toBeInstanceOf(InvalidArgumentError);
            expect(rejection.message).toBe('Google Pay: no element found with id "does-not-exist".');
            expect(paymentErrorHandler).not.toHaveBeenCalled();
            expect(loadGooglePayServiceSpy).not.toHaveBeenCalled();
        });

        it('should reject without paymentError when no configuration is set', async () => {
            const component = createComponent();
            const paymentErrorHandler = vi.fn();

            component.on('paymentError', paymentErrorHandler);

            const rejection = await component.mount(CONTAINER_ID).catch((error) => error);

            expect(rejection).toBeInstanceOf(ConfigurationError);
            expect(rejection.message).toBe('Google Pay configuration is required.');
            expect(paymentErrorHandler).not.toHaveBeenCalled();
            expect(loadGooglePayServiceSpy).not.toHaveBeenCalled();
        });

        it('should reject with ConfigurationError when document is not available', async () => {
            const component = createComponent().config(CONFIG);

            vi.stubGlobal('document', undefined);

            try {
                const rejection = await component.mount(CONTAINER_ID).catch((error) => error);

                expect(rejection).toBeInstanceOf(ConfigurationError);
                expect(rejection.message).toBe('Google Pay can only be mounted in a browser.');
            } finally {
                vi.unstubAllGlobals();
            }

            expect(loadGooglePayServiceSpy).not.toHaveBeenCalled();
        });

        it('should wrap a non-SdkError failure as ConfigurationError with the cause', async () => {
            const cause = new Error('factory failed');

            loadGooglePayServiceSpy.mockReset().mockRejectedValue(cause);

            const component = createComponent().config(CONFIG);
            const paymentErrorHandler = vi.fn();

            component.on('paymentError', paymentErrorHandler);

            const rejection = await component.mount(CONTAINER_ID).catch((error) => error);

            expect(rejection).toBeInstanceOf(ConfigurationError);
            expect(rejection.message).toBe('Failed to initialize Google Pay component');
            expect(rejection.cause).toBe(cause);
            expect(paymentErrorHandler).not.toHaveBeenCalled();
        });

        it('should pass an SdkError failure through unchanged', async () => {
            const error = new GooglePayError('Google Pay is not available for this customer.');

            vi.mocked(mockGooglePayService.mount).mockRejectedValue(error);

            const component = createComponent().config(CONFIG);
            const paymentErrorHandler = vi.fn();

            component.on('paymentError', paymentErrorHandler);

            await expect(component.mount(CONTAINER_ID)).rejects.toBe(error);
            expect(paymentErrorHandler).not.toHaveBeenCalled();
        });

        it('should allow retrying mount after a failed attempt', async () => {
            loadGooglePayServiceSpy
                .mockReset()
                .mockRejectedValueOnce(new Error('temporary failure'))
                .mockResolvedValueOnce(mockGooglePayService);

            const component = createComponent().config(CONFIG);

            await expect(component.mount(CONTAINER_ID)).rejects.toThrow('Failed to initialize Google Pay component');
            await expect(component.mount(CONTAINER_ID)).resolves.toBeInstanceOf(DefaultGooglePayInstance);
            expect(loadGooglePayServiceSpy).toHaveBeenCalledTimes(2);
        });

        it('should reject with ConfigurationError when mounting an already mounted component', async () => {
            const component = createComponent().config(CONFIG);

            await component.mount(CONTAINER_ID);

            await expect(component.mount(CONTAINER_ID)).rejects.toThrow(
                'Google Pay configuration cannot be changed after mounting has started.',
            );
        });
    });

    describe('configuration after mounting has started', () => {
        it('should throw ConfigurationError when config() is called after mount', async () => {
            const component = createComponent().config(CONFIG);

            await component.mount(CONTAINER_ID);

            expect(() => component.config(CONFIG)).toThrow(
                'Google Pay configuration cannot be changed after mounting has started.',
            );
        });

        it('should throw ConfigurationError when on() is called after mount', async () => {
            const component = createComponent().config(CONFIG);

            await component.mount(CONTAINER_ID);

            expect(() => component.on('paymentError', vi.fn())).toThrow(
                'Google Pay configuration cannot be changed after mounting has started.',
            );
        });
    });

    describe('unmount()', () => {
        it('should delegate to the service', async () => {
            const api = await mountComponent();

            api.unmount();

            expect(mockGooglePayService.unmount).toHaveBeenCalledTimes(1);
        });

        it('should throw ConfigurationError when unmount is called twice', async () => {
            const api = await mountComponent();

            api.unmount();

            expect(() => api.unmount()).toThrow('Google Pay component has been unmounted.');
            expect(mockGooglePayService.unmount).toHaveBeenCalledTimes(1);
        });
    });
});
