import {
    GooglePayEnvironment,
    PaymentRequest,
    type GooglePayInstance,
    type GooglePayPaymentResult,
    type OnlinePaymentSdk,
    type PaymentContextWithAmount,
} from 'onlinepayments-sdk-client-js';
import { submitGooglePayResult } from './merchant-backend';
import { handlePaymentResult } from './redirect-handling';

declare function showOtherPaymentMethods(): void;
declare function showPaymentFailedMessage(): void;

// [START google-pay-mount]
// The element with id "google-pay-container" must already be in the DOM.
export function mountGooglePay(
    sdk: OnlinePaymentSdk,
    paymentContext: PaymentContextWithAmount,
    isProduction: boolean,
): Promise<GooglePayInstance | undefined> {
    return sdk
        .googlePay(paymentContext)
        .config({
            // TEST is the default. PRODUCTION also requires googleMerchantId from the Google Pay & Wallet Console.
            environment: isProduction ? GooglePayEnvironment.PRODUCTION : GooglePayEnvironment.TEST,
            pspid: 'YourPSPID', // your PSPID on our platform
            merchantName: 'Your Shop',
            ...(isProduction ? { googleMerchantId: 'YourGoogleMerchantId' } : {}),
        })
        .on('paymentSuccess', (result) => {
            void completeGooglePay(result);
        })
        .on('paymentCancel', () => {
            // the customer closed the payment sheet: the button stays, nothing to do
        })
        .on('paymentError', () => {
            showPaymentFailedMessage(); // only errors during the payment; errors are SdkError instances
        })
        .mount('google-pay-container')
        .catch(() => {
            // mount rejects with a GooglePayError when Google Pay cannot be used: see error.reason
            showOtherPaymentMethods();
            return undefined;
        });
}
// [END google-pay-mount]

// [START google-pay-complete]
// Sends the Google Pay token to your backend as it is. Never log or store result.encryptedPaymentData.
export async function completeGooglePay(result: GooglePayPaymentResult): Promise<void> {
    // With authorizePayment the token arrives in authorizePayment, not in paymentSuccess.
    if (!result.encryptedPaymentData) {
        return;
    }

    // Your backend creates the payment with paymentProductId 320 and
    // mobilePaymentMethodSpecificInput.encryptedPaymentData.
    const response = await submitGooglePayResult({ encryptedPaymentData: result.encryptedPaymentData });
    handlePaymentResult(response);
}
// [END google-pay-complete]

// [START google-pay-encrypt]
// Alternative to completeGooglePay: encrypt the Google Pay token with the SDK, like card data.
export async function completeGooglePayEncrypted(
    sdk: OnlinePaymentSdk,
    paymentContext: PaymentContextWithAmount,
    result: GooglePayPaymentResult,
): Promise<void> {
    // With authorizePayment the token arrives in authorizePayment, not in paymentSuccess.
    if (!result.encryptedPaymentData) {
        return;
    }

    const paymentProduct = await sdk.getPaymentProduct(320, paymentContext);
    const paymentRequest = new PaymentRequest(paymentProduct);

    paymentRequest.setValue('encryptedPaymentData', result.encryptedPaymentData);

    const encryptedRequest = await sdk.encryptPaymentRequest(paymentRequest);

    // Your backend creates the payment with encryptedCustomerInput and
    // mobilePaymentMethodSpecificInput.paymentProductId 320.
    const response = await submitGooglePayResult({
        encryptedCustomerInput: encryptedRequest.encryptedCustomerInput,
        encodedClientMetaInfo: encryptedRequest.encodedClientMetaInfo,
    });
    handlePaymentResult(response);
}
// [END google-pay-encrypt]

// [START google-pay-unmount]
// unmount() can be called once. To start again, call sdk.googlePay(paymentContext) again.
export function leaveGooglePayCheckout(instance: GooglePayInstance): void {
    instance.unmount();
}
// [END google-pay-unmount]
