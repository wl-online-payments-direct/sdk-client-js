# Online Payments JavaScript SDK

The Online Payments JavaScript SDK helps you with accepting payments on your website through the
Online Payments platform.

The SDKs’ main function is to establish a secure channel between your web app and our server. This
channel processes security credentials to guarantee the safe transit of your customers’ data
during the payment process.

**The OnlinePayments SDK helps you with**

- handling encryption of payment context
- convenient JavaScript wrappers for API responses
- user-friendly formatting of payment data such as card numbers and expiry dates
- validation of input
- determining to which payment provider a card number is associated
- letting recognized customers check out with Click to Pay, without re-entering card details

## Table of Contents

- [Online Payments JavaScript SDK](#online-payments-javascript-sdk)
    - [Table of Contents](#table-of-contents)
    - [Requirements](#requirements)
    - [Installation](#installation)
    - [Distributed packages](#distributed-packages)
        - [Usage Universal Module Definition (UMD)](#usage-universal-module-definition-umd)
        - [Usage ES module (ESM)](#usage-es-module-esm)
    - [Working with AI agents](#working-with-ai-agents)
    - [Getting started](#getting-started)
    - [Type definitions](#type-definitions)
        - [OnlinePaymentsSdk](#onlinepaymentssdk)
        - [PaymentContext](#paymentcontext)
        - [BasicPaymentProduct](#basicpaymentproduct)
        - [AccountOnFile](#accountonfile)
        - [PaymentProduct](#paymentproduct)
        - [PaymentProductField](#paymentproductfield)
        - [PaymentRequest](#paymentrequest)
            - [Tokenize payment request](#tokenize-payment-request)
            - [Set field values to the payment request](#set-field-values-to-the-payment-request)
            - [Validate payment request](#validate-payment-request)
            - [AccountOnFile with read-only fields](#accountonfile-with-READ_ONLY-fields)
            - [Encrypt payment request](#encrypt-payment-request)
        - [IINDetails](#iindetails)
        - [ClickToPayConfig](#clicktopayconfig)
        - [ClickToPayPaymentResult](#clicktopaypaymentresult)
        - [ClickToPayCustomerStatus](#clicktopaycustomerstatus)
        - [ClickToPayCardSelection](#clicktopaycardselection)
        - [GooglePayConfig](#googlepayconfig)
        - [GooglePayPaymentResult](#googlepaypaymentresult)
        - [GooglePayPaymentDataChange](#googlepaypaymentdatachange)
        - [GooglePayPaymentDataUpdate](#googlepaypaymentdataupdate)
        - [GooglePayAuthorizationResult](#googlepayauthorizationresult)
    - [Payment steps](#payment-steps)
        - [1. Initialize the JavaScript SDK for this payment](#1-initialize-the-javascript-sdk-for-this-payment)
        - [2. Retrieve the payment products](#2-retrieve-the-payment-products)
        - [3. Retrieve payment product details](#3-retrieve-payment-product-details)
        - [4. Encrypt payment information](#4-encrypt-payment-information)
        - [5. Response from the Server API call](#5-response-from-the-server-api-call)
    - [Click to Pay](#click-to-pay)
        - [Initialising Click to Pay](#initialising-click-to-pay)
        - [Configuring Click to Pay](#configuring-click-to-pay)
        - [Listening to Click to Pay events](#listening-to-click-to-pay-events)
        - [Using stored cards](#using-stored-cards)
        - [Using a custom pay button](#using-a-custom-pay-button)
        - [Using manual card entry](#using-manual-card-entry)
        - [Sending the result to your server](#sending-the-result-to-your-server)
        - [Using the mounted component](#using-the-mounted-component)
        - [Error handling](#error-handling)
    - [Google Pay](#google-pay)
        - [Initialising Google Pay](#initialising-google-pay)
        - [Configuring Google Pay](#configuring-google-pay)
        - [Listening to Google Pay events](#listening-to-google-pay-events)
        - [Requesting customer data](#requesting-customer-data)
        - [Authorising the payment in the payment sheet](#authorising-the-payment-in-the-payment-sheet)
        - [Updating the payment sheet](#updating-the-payment-sheet)
        - [Completing the payment](#completing-the-payment)
        - [Using the mounted Google Pay component](#using-the-mounted-google-pay-component)
        - [Google Pay error handling](#google-pay-error-handling)
    - [Testing](#testing)
        - [Unit tests](#unit-tests)

## Requirements

The minimum supported browser versions are based on the latest implemented feature
of ["private class fields"](https://caniuse.com/?search=private%20class%20fields):

- Chrome 74+
- Edge 79+
- Safari 14.1+
- Firefox 90+
- Chrome for Android 109+
- Safari on iOS 14.8+
- Opera Mobile 72+
- Android Browser 109+
- Firefox for Android 107+

## Installation

Install this SDK using your preferred node package manager `npm`, `yarn`, or `pnpm`.

```bash
npm install onlinepayments-sdk-client-js
```

## Distributed packages

The SDK can be used as a UMD module or as an ES module.

### Usage Universal Module Definition (UMD)

The SDK is available under global namespace `onlinepaymentssdk` and can be used in the following
way:

```html
<!DOCTYPE html>
<html lang="en">
    <head>
        ...
    </head>
    <body>
        <script src="./node_modules/onlinepayments-sdk-client-js/dist/onlinepayments-sdk-client-js.umd.js"></script>
        <script>
            const sdk = window.onlinepaymentssdk.init({
                ...
            })
        </script>
    </body>
</html>
```

### Usage ES module (ESM)

Most bundlers (webpack, rollup, parcel, etc.) support ES Modules. The SDK can be imported in the
following way:

```js
import * as OnlinePaymentsSdk from 'onlinepayments-sdk-client-js';
```

## Working with AI agents

This package includes an [Agent Skill](https://agentskills.io) with the rules and tested code for
integrating this SDK. AI coding agents (Claude Code, Codex, Cursor, GitHub Copilot and others) should
read it before writing code that uses the SDK.

- In your project, after installation:
  `node_modules/onlinepayments-sdk-client-js/skills/onlinepayments-sdk-client-js/SKILL.md`
- Online, for this SDK version:
  https://raw.githubusercontent.com/wl-online-payments-direct/sdk-client-js/v4.5.0/skills/onlinepayments-sdk-client-js/SKILL.md

To load it in every session, add this line to your project's `AGENTS.md` or `CLAUDE.md`:

```
For Online Payments checkout code, read node_modules/onlinepayments-sdk-client-js/skills/onlinepayments-sdk-client-js/SKILL.md first and follow it.
```

## Getting started

To accept your first payment using the SDK, complete the steps below. Also, see the section "Payment
Steps" for more details on these steps.

1. Request your server to create a Client Session, using the Server API Create Client Session call.
   Return the session data to your web app.
2. Initialize the SDK with the session data:

    ```typescript
    import * as OnlinePaymentsSdk from 'onlinepayments-sdk-client-js';

    const sdk = OnlinePaymentsSdk.init(
        {
            clientSessionId: '47e9dc332ca24273818be2a46072e006',
            customerId: '9991-0d93d6a0e18443bd871c89ec6d38a873',
            clientApiUrl: 'https://clientapi.com',
            assetUrl: 'https://asset.com',
        },
        {
            appIdentifier: 'MyShopIntegration', // this identifies your application
        },
    );
    ```

3. Use the `sdk` object to retrieve the available Payment Products for a provided context. Display
   the `BasicPaymentProduct` and `AccountOnFile` lists and request your customer to select one.
   Note that you can skip this step if you want to use a specific payment product.

    ```typescript
    const paymentContext: PaymentContextWithAmount = {
        countryCode: 'BE',
        amountOfMoney: { amount: 1000, currencyCode: 'EUR' },
        isRecurring: false,
    };

    sdk.getBasicPaymentProducts(paymentContext)
        .then(({ paymentProducts, accountsOnFile }) => {
            // Display the payment products and/or accounts on file.
        })
        .catch((error) => {
            // handle error state
        });
    ```

4. Make a call for the selected product to retrieve what information should be asked from your
   customer. Display the returned field information to your user to request their details.

    ```typescript
    sdk.getPaymentProduct(1, paymentContext)
        .then((paymentProduct) => {
            const {
                getFields, // array of all the fields the user needs to fill out.
                getRequiredFields, // array of all the required fields the user needs to fill out.
                getField, // returns a single PaymentProductField by id
            } = paymentProduct;

            // Display the form with fields to your user.
            // Use the field helper functions to format and validate data.
        })
        .catch((error) => {
            // handle error state
        });
    ```

5. While the user is filling out their details, save them to a `PaymentRequest`.
   See the [PaymentRequest](#PaymentRequest) section for more info.

    ```typescript
    import { PaymentRequest } from 'onlinepayments-sdk-client-js';

    // paymentProduct is retrieved in the previous step.
    const paymentRequest = new PaymentRequest(paymentProduct);

    // set values directly on the corresponding PaymentProductField instances.
    paymentRequest.getField('cardNumber').setValue('1245 1254 4575 45');
    paymentRequest.getField('cvv').setValue('123');
    paymentRequest.getField('expiryDate').setValue('12/2027');

    // OR with a helper method
    paymentRequest.setValue('cardNumber', '1245 1254 4575 45');
    paymentRequest.setValue('cvv', '123');
    paymentRequest.setValue('expiryDate', '12/2027');
    ```

    Note that the format of the expiry date for the Credit Card payment products depends on
    settings in your merchant account, so it can be either MM/yyyy OR MM/yy. The exact format is
    returned from the API, and the field validation and payment request validation will ensure that
    the format is correct. See the validation section below for `PaymentProductField` for more info.

6. Validate and encrypt the payment request and send the encrypted customer data to your server.

    ```typescript
    sdk.encryptPaymentRequest(paymentRequest)
        .then((encryptedRequest) => {
            /*
             * enrcyptedRequest is the encrypted payment request which can safely be send to your
             * server. It consists of two parts: encryptedCustomerInput and encodedClientMetaInfo.
             */
        })
        .catch((err) => {
            // payment request can not be encrypted, handle error state
        });
    ```

7. From your server, make a Create Payment request, providing the encrypted data in the
   `encryptedCustomerInput` field.

## Type definitions

### OnlinePaymentsSdk

For all interaction with the SDK an instance of OnlinePaymentSdk is required. The following code
fragment shows how `OnlinePaymentsSdk` is initialized. The session data is obtained by performing a
Create Client Session call via the Server API, along with optional `SdkConfiguration` that includes
`appIdentifier`, an identifier of your app.

```typescript
import * as OnlinePaymentsSdk from 'onlinepayments-sdk-client-js';

const sdk = OnlinePaymentsSdk.init(
    {
        clientSessionId: '47e9dc332ca24273818be2a46072e006',
        customerId: '9991-0d93d6a0e18443bd871c89ec6d38a873',
        clientApiUrl: 'https://clientapi.com',
        assetUrl: 'https://asset.com',
    },
    {
        appIdentifier: 'MyShopIntegration', // this identifies your application
    },
);
```

Almost all methods that are offered by `OnlinePaymentsSdk` are simple wrappers around the Client
API. They make the request and convert the response to JavaScript objects that may contain
convenience functions.

### PaymentContext

The `PaymentContext` is an object that contains the context/settings of the upcoming payment. It is
required as an argument to some methods of the `OnlinePaymentsSdk` instance. This object can contain
the following details:

```typescript
export interface PaymentContext {
    countryCode: string; // ISO 3166-1 alpha-2 country code
    amountOfMoney: {
        amount?: number; // Total amount in the smallest denominator of the currency
        currencyCode: string; // ISO 4217 currency code
    };
    isRecurring?: boolean; // Set `true` when payment is recurring. Default false.
}
```

This interface can be imported as a type when using TypeScript:

```typescript
import type { PaymentContext } from 'onlinepayments-sdk-client-js';

const paymentContext: PaymentContext = {
    // ...
};
```

### BasicPaymentProduct

The SDK offers two types to represent information about payment products: `BasicPaymentProduct` and
`PaymentProduct`.
Practically speaking, instances of `BasicPaymentProduct` contain only the information that is
required to display a simple list of payment products from which the user can select one.

Below is an example of how to get display names and assets for the Visa product.

```typescript
const basicPaymentProduct = basicPaymentProducts.paymentProducts.find((p) => p.id === 1);

basicPaymentProduct.id; // 1
basicPaymentProduct.label; // VISA
basicPaymentProduct.logo; // https://www.domain.com/path/to/visa/logo.gif
// this is valid only if there is saved account on file
basicPaymentProduct.accountsOnFile[0].label; // e.g. 4242 **** **** 4242
```

### PaymentProduct

However, once a payment item or an account on file has been
selected, the customer must provide additional information, such as a bank account number, a credit
card number, or an expiry date, before a payment can be processed. Each payment item can have
several fields that need to be completed to process a payment. The instance of the `PaymentProduct`
class contains a list of fields that a user must fill in to complete the payment. For this, there
are several helper methods that retrieve the `PaymentProductField`.

```typescript
sdk.getPaymentProduct(1, paymentContext)
    .then((paymentProduct) => {
        const {
            getField, // array of all the fields available in the payment product.
            getRequiredFields, // array of all the required fields the user needs to fill out.
            getFields, // returns a single PaymentProductField by id
        } = paymentProduct;
    })
    .catch((error) => {
        // handle error state
    });
```

### PaymentProductField

The fields of payment products are represented by instances of `PaymentProductField`. Each field has
an identifier, a type, a definition of restrictions that apply to the value of the field, and a set
of helper methods for formatting and validating an input value.

In the code fragment below, the field with identifier `expiryDate` is retrieved from a payment
product. Methods are available to determine whether the field is required or optional, and
whether its values should be obfuscated in the user interface.

```typescript
const field = paymentProduct.getField('expiryDate');

field.isRequired(); // true if value is required.
field.shouldObfuscate(); // true if needs to be obfuscated.
field.applyMask('0628'); // returns 06/28
field.removeMask('06/28'); // returns 0628
field.validate('06/28'); // returns a list of validation errors (empty list if the value is valid)
```

### AccountOnFile

An instance of `AccountOnFile` (AOF) represents information about a stored card product for the
current user. Available AOF for the current session are available if the Create Client Session call
on the server side had the saved tokens provided. You can find more information in the
[API reference](https://docs.direct.worldline-solutions.com/en/api-reference#tag/Sessions/operation/CreateSessionApi).

The code fragment below shows how display data for an account on file can be retrieved. This label
can be shown to the customer, along with the logo of the corresponding payment product.

```typescript
// This contains all unique saved payment accounts from across all available payment products
const aof = paymentProduct.accountsOnFile[0];

// get display value of a field
accountOnFile.getValue('cardNumber'); // returns masked card number
accountOnFile.getValue('cardholderName'); // returns the cardholder name, if set
accountOnFile.getValue('expiryDate'); // returns the expiry date, if set
```

### PaymentRequest

Once a payment product has been selected and an instance of `PaymentProduct` has been retrieved, a
payment request can be constructed. This class must be used as a container for all the values the
customer provided.

```typescript
import { PaymentRequest } from 'onlinepayments-sdk-client-js';

// paymentProduct is an instance of the PaymentProduct class (not BasicPaymentProduct).
const paymentRequest = new PaymentRequest(paymentProduct);
```

When the payment product is instantiated, methods such as masking and unmasking values, validation,
and encryption will work.

Setting values is done through the instances of the [PaymentRequestField](#paymentrequestfield)
class.

#### Tokenize payment request

A `PaymentRequest` has a property `tokenize`, which is used to indicate whether a payment request
should be stored as an account on file. The code fragment below shows how a payment request should
be constructed when the request should not be stored as an account on file.

```typescript
import { PaymentRequest } from 'onlinepayments-sdk-client-js';

// create payment requust, if tokenize not provided its default value  is false.
const paymentRequest = new PaymentRequest(paymentProduct);
```

If the customer selected an account on file, this instance needs to be set on the payment request
either when instantiating an object or with a dedicated setter. Instances of
`AccountOnFile` can be retrieved from instances of `BasicPaymentProduct` and `PaymentProduct`.

```typescript
import { PaymentRequest } from 'onlinepayments-sdk-client-js';
// providing paymentProduct and accountOnFile via constructor.
const paymentRequest = new PaymentRequest(paymentProduct, accountOnFile);

// or using setAccountOnFile method:
paymentRequest.setAccountOnFile(accountOnFile);
```

### PaymentRequestField

Payment request fields are represented by instances of `PaymentRequestField`. Each field
provides methods to set and retrieve values, get the field label, obtain masked values for display,
and validate user input against the field's restrictions.

#### Set field values to the payment request

Once a payment request has been created, the values for the payment request fields can be
supplied as follows.

```typescript
paymentRequest.getField('cardNumber').setValue('1245 1254 4575 45');
paymentRequest.getField('cvv').setValue('123');
```

#### Validate field values

Once a value is set, it can be validated. The system will validate the value using predefined
data restrictions set on each field. This ensures only valid values could be encrypted for the
payment request.

```typescript
const field = paymentRequest.getField('cardNumber');
field.setValue('1245 1254 4575 45');
if (field.validate().isValid) {
    // the value is in the correct format.
}

// or use chained methods
paymentRequest.getField('cvv').setValue('123').validate();
```

#### Validate payment request

Once all values have been supplied, the payment request can be validated. The `PaymentRequest` calls
validation on each of its `PaymentRequestField` instances, which use their internal
`DataRestrictions` and validation logic to verify that field values meet all requirements. After the
validation, a list of errors is returned, with errors specifying which requirements were
not met for each field. If there are no errors, the payment request can be encrypted
and sent to our platform via your e-commerce server. If there are validation errors, the customer
should be provided with feedback about these errors as explained above. Each
`ValidationErrorMessage` contains the error message and error type for each field to help display
appropriate feedback.

```typescript
const validationResult = paymentRequest.validate();

if (!validationResult.isValid) {
    console.log('the following fields are invalid', validationResult.errors);
}
```

Validations are defined in the `PaymentProductField` (contained within each `PaymentRequestField`)
and they return `ValidationErrorMessage` such as:

```typescript
paymentRequest.setValue('cardNumber', '456735000042797');
paymentRequest.validate();
/*
 * {
 *      errorMessage: "Card number is in invalid format.",
 *      paymentProductFieldId: "cardNumber",
 *      type: "luhn"
 *  }
 */
```

#### AccountOnFile with READ_ONLY fields

When no `AccountOnFile` is selected for the specific `PaymentRequest`, all payment request fields(
such as cardNumber) are writable and can be set normally.
Once an `AccountOnFile` is set on the `PaymentRequest`, the SDK enforces the following behavior:

- All previously set unwritable field values are cleared from the `PaymentRequest`.
- Read-only fields cannot be set manually anymore. Calling setter will throw `InvalidArgumentError`.
- Calling `paymentRequest.getField(readOnlyFieldId).getValue()` will return `undefined`.

This ensures only values that can be changed are submitted.

#### Encrypt payment request

When the `PaymentRequest` has been initialized with the selected payment product, the payment
product field values, potentially the selected account on file info and tokenization info, you can
encrypt it by calling `sdk.encryptPaymentRequest(request)`:

> Although it's possible to use your own encryption algorithms to encrypt a payment request, we
> advise you to use the encryption functionality offered by the SDK.

When the `sdk.encryptPaymentRequest` runs, the `PaymentRequest` is first validated for potential
issues with the data. This makes sure we're not spending time encrypting invalid data that our
platform will not be able to process in the Server API.

### CreditCardTokenRequest

This class is used to create a Card Tokenization request. It contains the essential credit card
fields: card number, cardholder name, expiry date, cvv, and payment product id.

```typescript
const tokenRequest = new CreditCardTokenRequest();

tokenRequest.setCardholderName('test');
tokenRequest.setExpiryDate('122026');
tokenRequest.setCardNumber('12451254457545');
tokenRequest.setSecurityCode('123');
tokenRequest.setProductPaymentId(1);
```

Note that there are no validation rules applied for values set in the token request since it is
detached from the instance of the payment product. This class is meant to be used as a helper for
encrypting data required for creating a token using Server SDK. However, if the invalid data is
provided, the Create Token request will fail.

#### Encrypt token request

```typescript
sdk.encryptTokenRequest(tokenRequest)
    .then((encryptedRequest) => {
        /*
         * enrcyptedRequest is the encrypted token request which can safely be send to your
         * server.
         * It consists of two parts: encryptedCustomerInput and encodedClientMetaInfo.
         */
    })
    .catch((err) => {
        // token request can not be encrypted, handle error state
    });
```

### IINDetails

The first six digits of a payment card number are known as the **Issuer Identification Number
(IIN)**. The `sdk.getIinDetails()` call can be used to retrieve the payment product and network that
are associated with the provided IIN.

An instance of `OnlinePaymentsSdk` can be used to check which payment product is associated with an
IIN. The result of this check is an instance of `IinDetailsResponse`. This class has a property
`status` that indicates the result of the check and a property `paymentProductId` that indicates
which payment product is associated with the IIN, if recognized.

The property status can have several values:

- `"SUPPORTED"` indicates that the IIN is associated with a payment product supported by our
  platform.
- `"UNKNOWN"` indicates that the IIN is not recognized.
- `"NOT_ENOUGH_DIGITS"` indicates that fewer than six digits have been provided, and that the IIN
  check cannot be performed.
- `"EXISTING_BUT_NOT_ALLOWED"` indicates that the provided IIN is recognized, but that the
  corresponding product is not allowed for the current payment or merchant.

```typescript
const partialCreditCardNumber = '456735';
const paymentContext: PaymentContextWithAmount = {
    countryCode: 'BE',
    amountOfMoney: { amount: 1000, currencyCode: 'EUR' },
    isRecurring: false,
};

sdk.getIinDetails(partialCreditCardNumber, paymentContext)
    .then((response) => {
        // response is an instance of `IinDetailsResponse`
        const isSupported = response.status === IinDetailsStatus.SUPPORTED;

        // the list of co-brands, if available:
        const coBrands = response.coBrands;
    })
    .catch((error) => {
        // handle error state
    });
```

Some cards are co-branded and could be processed as either a local card _(with a local brand)_ or an
international card _(with an international brand)_. In case you are not set up to process these
local cards, this API call will not return that card type in its response. As soon as the first
six digits of the card number have been captured, you can use the method `sdk.getIinDetails()`
to verify the card type and check if you can accept this card. The returned `paymentProductId` can
be used to retrieve the payment product and provide visual feedback to the user by showing the
appropriate payment product logo.

### ClickToPayConfig

The `ClickToPayConfig` object configures how [Click to Pay](#click-to-pay) behaves for a checkout,
and is passed to `.config()` when [initialising Click to Pay](#initialising-click-to-pay).

```typescript
export interface ClickToPayConfig {
    email?: string; // pre-fills the email address used to recognize a returning customer
    locale?: string; // required to offer Mastercard; also the display locale for Visa
    sandbox?: boolean; // set to `true` to run against the Click to Pay test environment
    hidePayButton?: boolean; // hides the built-in pay button, see "Using a custom pay button"
    enablePerformanceMeasurement?: boolean; // adds a `performance` snapshot to the payment result
    // Provide a scheme's object to offer that scheme; omit it and the scheme is not offered.
    mastercard?: {
        recognitionToken?: string; // from a previous `ClickToPayPaymentResult.recognitionToken`
        dpaData?: ClickToPayMastercardDpaData; // overrides your registered DPA presentation name/website
    };
    visa?: {
        dpaData?: ClickToPayVisaDpaData; // overrides your registered DPA presentation name/website
        authenticationOptions?: {
            // provide this object to request 3DS authentication for Visa
            payloadRequested: 'AUTHENTICATED' | 'NON_AUTHENTICATED';
            challengeIndicator: '01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09';
        };
    };
    uiCustomizations?: ClickToPayUiCustomizations; // matches the component to your checkout page
}
```

### ClickToPayPaymentResult

The `ClickToPayPaymentResult` interface represents the outcome of a Click to Pay session. It is returned by the
`processManualCardEntry()` method and is also provided as the payload for the `paymentSuccess` event. It contains the
following details:

```typescript
export interface ClickToPayPaymentResult {
    userAction: 'COMPLETE' | 'CANCEL' | 'ERROR'; // Outcome of the Click to Pay checkout.
    checkoutResponseSignature: string; // Signature of the checkout response. Send it to your server, which passes it as checkoutResponseSignature in paymentProduct5002SpecificInput.
    cardScheme: 'Visa' | 'Mastercard'; // Card scheme used for the payment.
    performance?: ClickToPayPerformance; // Present when performance measurement is enabled.
    recognitionToken?: string; // Mastercard recognition token that can be reused for a future checkout.
}
```

> The `paymentSuccess` event also fires when the customer cancels the checkout, so check `userAction` before you create
> a payment. For saved cards, the result is delivered only to the `paymentSuccess` event. To create the payment, see
> [Sending the result to your server](#sending-the-result-to-your-server).

You can import this interface as a type within your TypeScript project:

```typescript
import type { ClickToPayPaymentResult } from 'onlinepayments-sdk-client-js';

const handlePaymentSuccess = (result: ClickToPayPaymentResult) => {
    // ...
};
```

### ClickToPayCustomerStatus

The `ClickToPayCustomerStatus` interface represents the payload of the `customerStatus` event. It indicates whether the
current customer is recognised by Click to Pay and provides details regarding their profile status.
`ClickToPayCustomerStatus` contains the following details:

```typescript
export interface ClickToPayCustomerStatus {
    isRecognized: boolean; // Whether the customer is recognised by Click to Pay.
    hasProfile: boolean; // Whether the customer has a Click to Pay profile.
    hasCards: boolean; // Whether the customer has saved cards.
    hasProfileInSchemes: ('Visa' | 'Mastercard')[]; // Schemes in which the customer has a profile.
    manualCardEntryMandatory?: boolean; // Whether manual card entry is required.
    maskedEmailAddress?: string; // Masked email address associated with the customer profile.
    validationChannel?: 'EMAIL_ADDRESS' | 'MOBILE_PHONE_NUMBER'; // Channel used for customer validation.
}
```

You can import this interface directly in your TypeScript project:

```typescript
import type { ClickToPayCustomerStatus } from 'onlinepayments-sdk-client-js';

const handleCustomerStatus = (status: ClickToPayCustomerStatus) => {
    // ...
};
```

### ClickToPayCardSelection

An instance of `ClickToPayCardSelection` is delivered as the payload of the `cardSelection` event,
when the customer selects one of their saved cards.

```typescript
export interface ClickToPayCardSelection {
    cardScheme: ClickToPayCardScheme; // 'Visa' | 'Mastercard'
    maskedCard: ClickToPayMaskedCard; // masked PAN, expiry, billing address, and digital card art
}
```

### GooglePayConfig

The `GooglePayConfig` object configures how [Google Pay](#google-pay) behaves for a checkout. It is passed to
`.config()` when [initialising Google Pay](#initialising-google-pay).

```typescript
export interface GooglePayConfig {
    environment?: GooglePayEnvironment; // TEST (default) or PRODUCTION.
    pspid: string; // Your PSPID on our platform.
    merchantName: string; // Your business name.
    googleMerchantId?: string; // Your Google merchant ID. Required for the PRODUCTION environment.
    acquirerCountryCode?: string; // Upper-case ISO 3166-1 alpha-2 country code. Defaults to the country code of the payment context.
    checkoutOption?: GooglePayCheckoutOption; // Text of the button in the payment sheet.
    cspNonce?: string; // Nonce for the Google Pay script when your page uses a Content Security Policy.
    cards?: GooglePayCardOptions; // Card types and issuer countries you accept.
    button?: GooglePayButtonOptions; // Appearance of the Google Pay button.
    emailRequired?: boolean; // Requests the customer's e-mail address.
    shipping?: GooglePayShippingConfig; // Requests a shipping address and, optionally, a shipping option.
    billingAddress?: GooglePayBillingAddressConfig; // Requests a billing address.
    displayItems?: GooglePayDisplayItem[]; // Line items shown in the payment sheet.
    totalLabel?: string; // Label of the total amount in the payment sheet.
    totalStatus?: GooglePayTotalStatus; // FINAL (default) or ESTIMATED.
    authorizePayment?: (payment: GooglePayPaymentResult) => Promise<GooglePayAuthorizationResult>; // See "Authorising the payment in the payment sheet".
    updatePaymentData?: (change: GooglePayPaymentDataChange) => Promise<GooglePayPaymentDataUpdate>; // See "Updating the payment sheet".
}
```

### GooglePayPaymentResult

The `GooglePayPaymentResult` interface is the result of a Google Pay checkout. You receive it as the payload for the
`paymentSuccess` event, and it is passed to `authorizePayment`. It contains the following details:

```typescript
export interface GooglePayPaymentResult {
    encryptedPaymentData?: string; // Google Pay payment token. Send it to your server to create the payment. Not present in paymentSuccess when you use authorizePayment.
    cardDescription?: string; // Card description provided by Google for display, for example "Visa •••• 1111".
    total: { amount: number; currencyCode: string }; // Total amount in the smallest currency unit and its currency code.
    email?: string; // Present when emailRequired is set.
    shippingAddress?: GooglePayAddress; // Present when shipping is set.
    billingAddress?: GooglePayAddress; // Present when billingAddress is set.
    shippingOptionId?: string; // ID of the selected shipping option. Present when shipping options are set.
}
```

> Use `cardDescription` only to display the card to your customer. Google defines its format, which may change. To
> create the payment, see [Completing the payment](#completing-the-payment).

You can import this interface as a type within your TypeScript project:

```typescript
import type { GooglePayPaymentResult } from 'onlinepayments-sdk-client-js';

const handlePaymentSuccess = (result: GooglePayPaymentResult) => {
    // ...
};
```

### GooglePayPaymentDataChange

The `GooglePayPaymentDataChange` interface describes what the customer changed in the payment sheet. It is passed to
`updatePaymentData`. See [Updating the payment sheet](#updating-the-payment-sheet).

```typescript
export interface GooglePayPaymentDataChange {
    callbackTrigger: GooglePayCallbackTrigger; // INITIALIZE, SHIPPING_ADDRESS, SHIPPING_OPTION or PAYMENT_METHOD.
    shippingAddress?: GooglePayPartialAddress; // Locality, administrative area, postal code and country code of the shipping address.
    shippingOptionId?: string; // ID of the selected shipping option.
    card?: GooglePayCardInfo; // Network, type and partial billing address of the selected card.
}
```

### GooglePayPaymentDataUpdate

The `GooglePayPaymentDataUpdate` interface contains the changes you make to the payment sheet. Return it from
`updatePaymentData`. Fields you do not return keep their previous values.

```typescript
export interface GooglePayPaymentDataUpdate {
    total?: number; // New total amount in the smallest unit of the currency of the payment context.
    totalStatus?: GooglePayTotalStatus; // FINAL or ESTIMATED.
    displayItems?: GooglePayDisplayItem[]; // New line items.
    shippingOptions?: GooglePayShippingOption[]; // New shipping options.
    error?: GooglePaySheetError; // Error shown in the payment sheet.
}
```

### GooglePayAuthorizationResult

The `GooglePayAuthorizationResult` type is the result you return from `authorizePayment`. See
[Authorising the payment in the payment sheet](#authorising-the-payment-in-the-payment-sheet).

```typescript
export type GooglePayAuthorizationResult =
    | { success: true } // The payment is accepted and the payment sheet closes.
    | { success: false; message: string; reason?: GooglePaySheetErrorReason }; // The message is shown in the payment sheet.
```

### Masking

To help in formatting field values based on masks, the SDK offers a base set of masking functions in
`PaymentProductField`.

```typescript
const field = paymentProduct.getField('cardNumber');
// applying mask on a field.
field.applyMask('1234123412341234');

// removing mask from a field.
field.removeMask('1234 1234 1234 1234');

// getting masked value from `PaymentRequestField`
const maskedValue = paymentRequest.getField('cardNumber').getMaskedValue();
```

## Payment steps

Setting up and completing a payment using the JavaScript SDK involves the following steps:

### 1. Initialize the JavaScript SDK for this payment

This is done using information such as _session and customer identifiers_, connection URLs and
payment information like currency and total amount.

```typescript
import { init, PaymentContext } from 'onlinepayments-sdk-client-js';

// create sdk
const sdk = init({
    clientSessionId: '47e9dc332ca24273818be2a46072e006',
    customerId: '9991-0d93d6a0e18443bd871c89ec6d38a873',
    clientApiUrl: 'https://clientapi.com',
    assetUrl: 'https://asset.com',
});

// payment information
const paymentContext: PaymentContext = {
    countryCode: 'NL',
    amountOfMoney: {
        amount: 1000,
        currencyCode: 'EUR',
    },
};
```

> A successful response from Create Session can be used directly as input for the SDK init method.

- `clientSessionId` / `customerId` properties are used for authentication. These can be
  obtained by your e-commerce server using one of the Server SDKs or directly using the Create
  Session API.
- The `clientApiUrl` and `assetUrl` that the SDK should connect to. The SDK communicates with two
  types of servers to perform its tasks. One type of server offers the Client API discussed above,
  and the other type of server stores the static resources used by the SDK, such as the logos of
  payment products.
- _Payment information_ (`paymentContext`): This information is not needed to construct an SDK,
  but you will need to provide it when requesting any payment product information. The payment
  products that the customer can choose from depend on payment information, so the Client SDK needs
  this information to be able to do its job.
  What is needed is:
    - the total amount of the payment, defined as property `amountOfMoney.amount`
    - the currency that should be used, defined as property `amountOfMoney.currencyCode`
    - the country of the person that is performing the payment, defined as property `countryCode`
    - whether the payment is a single payment or a recurring payment.

### 2. Retrieve the payment products

Retrieve the payment products and accounts on file that can be used for this payment from the Client
API. Your application can use this data to create the payment product selection screen.

```typescript
sdk.getBasicPaymentProducts(paymentContext)
    .then(({ paymentProducts, accountsOnFile }) => {
        // list of `BasicPaymentProduct`
        console.log(paymentProducts);
    })
    .catch(console.error);
```

After initialization, the JavaScript SDK offers easy access to all the payment items that can be
used for this payment. Payment products are instances of BasicPaymentProduct. Your app can use these
products to create a screen that lists them all.

For some payment products, customers can indicate that they want our platform to store part of the
data they enter while using such a payment product. For example, it is possible to store the
cardholder name and the card number for most credit card payment products. The stored data is
referred to as an account on file or token. When the customer wants to use the same payment
product for another payment, it is possible to select one of the stored accounts on file for
this payment. In such cases, the customer doesn't have to enter the information already stored in
the account on file. The list of available payment products that the SDK receives from the
Client API also contains the accounts on file for each payment product. Your application can  
present this list of payment products and accounts on file to the customer.

### 3. Retrieve payment product details

Retrieve all the details about the payment product fields from the Client API that the customer
needs to provide based on the selected payment product or account on file. Your application can
use this information to create the payment product details screen.

```typescript
// you can use ID from the selected payment product retrieved in the previous step
const paymentProductId = 1;
try {
    let paymentProduct = await sdk.getPaymentProduct(id, paymentContext);
    renderFields(paymentProduct.getFields());
} catch (e) {
    // handle error
    console.error(e);
}

function renderFields(fields: PaymentProductField[]) {
    // each field value needs to be set to the `paymentRequest` with `setValue`
    // example: `paymentRequest.getField('cardholderName').setValue(form.cardholderName)`
    // .. render fields to screen
}
```

Once the customer has selected a payment item or a stored account on file, the SDK can request which
information needs to be provided by the customer to perform a payment. When a single product is
retrieved, the SDK provides a list of all the fields that should be rendered, including display
hints and validation rules. If the customer selected an account on file, information already in
this account on file can be prefilled in the input fields, instead of requesting it from the
customer. The data that can be stored and prefilled on behalf of the customer is, of course, in
line with applicable regulation. For a credit card transaction, for instance, the customer is
still expected to input the CVC.
Again, the example app can be used as the starting point to create your screen. If there is no
additional information that needs to be entered, this screen can be skipped.

### 4. Encrypt payment information

Encrypt all the provided payment information with `sdk.encryptPaymentRequest`. Your application
sends the encrypted result to your e-commerce server, which sends it to the Server API.

```typescript
import { PaymentRequest } from 'onlinepayments-sdk-client-js';

const paymentRequest = new PaymentRequest(paymentProduct);
// get field value from your input component
paymentRequest.getField('cardholderName').setValue('John Do');
// set other fields...

const validationResult = paymentRequest.validate();

if (!validationResult.isValid) {
    // use validationResult.errors to display errors to the user.
} else {
    sdk.encryptPaymentRequest(paymentRequest)
        .then((encryptedRequest: EncryptedRequest) => {
            // encryptedRequest.encryptedCustomerInput can be used to send the encrypted input data
            // to the Server SDK to create a payment
        })
        .catch(console.error);
}
```

All the heavy lifting, such as requesting a public key from the Client API, performing the
encryption, and BASE-64 encoding the result into one string, is done for you by the SDK. You
only need to make sure that the `PaymentRequest` object contains all the information entered by
the user. The encrypted payload needs to be sent to your e-commerce server where it can be
forwarded to the Server API.

### 5. Response from the Server API call

It's up to you and your application to show the customer the correct screens based on the response
of the Server API call. In some cases, the payment hasn't finished just yet as the customer must
be redirected to a third party (such as a bank or PayPal) to authorize the payment. See the
Server API documentation on what kinds of responses the Server API can provide. The Client API
has no part in the remainder of the payment.

## Click to Pay

Click to Pay is a streamlined checkout experience powered directly by card networks, such as Mastercard and Visa. If a
customer has previously registered their card with Click to Pay - on any merchant platform - our SDK automatically
recognises them. This allows customers to complete their purchase using saved cards without the need to re-enter
sensitive details.

Learn more about Click to Pay, its activation and its availability in our dedicated Click to Pay guide. It also contains
a step-by-step integration guide, including the request your server sends to our platform.

Use the `sdk.clickToPay(paymentContext)` method to initiate a Click to Pay checkout. This returns a builder object you
use to configure and mount the Click to Pay component.

> As with the IIN check, `paymentContext` must be a `PaymentContextWithAmount`, as the transaction amount and currency
> are fundamental components of the Click to Pay checkout flow.

Your customers can pay in two ways:

- **Stored cards** - The component recognises your customer and lets them select a saved card. See
  [Using stored cards](#using-stored-cards).
- **Manual card entry** - Your customer enters a card in your own card form. See
  [Using manual card entry](#using-manual-card-entry).

In both cases, you send the result to your server.

This chapter takes you through the integration in the following order:

- [Initialising Click to Pay](#initialising-click-to-pay) - Create the builder and add the Click to Pay component to
  your page.
- [Configuring Click to Pay](#configuring-click-to-pay) - Choose the card networks you want to support and configure
  options such as locale.
- [Listening to Click to Pay events](#listening-to-click-to-pay-events) - Listen for component events to respond to
  what happens during checkout. The `paymentSuccess` and `paymentError` events are required to receive the payment
  result. All other events are optional.
- [Using stored cards](#using-stored-cards) and [Using a custom pay button](#using-a-custom-pay-button) - Allow
  recognised customers to select a saved card and pay using either the built-in button or your own custom button.
- [Using manual card entry](#using-manual-card-entry) - Allow customers to enter their card details using your own card
  form.
- [Sending the result to your server](#sending-the-result-to-your-server) - Send the payment result to your server to
  create the payment.
- [Using the mounted component](#using-the-mounted-component) - Explore additional component features, such as the
  explanation dialogue and compliance links.
- [Error handling](#error-handling) - Understand the errors that may occur during integration and what causes them.

### Initialising Click to Pay

Calling `sdk.clickToPay(paymentContext)` returns a builder immediately - no request is sent yet. Configure it through a
short chain of calls, then call `.mount()` when you are ready to show the component to your customer:

```typescript
const paymentContext: PaymentContextWithAmount = {
    countryCode: 'NL',
    amountOfMoney: {
        amount: 1000,
        currencyCode: 'EUR',
    },
    isRecurring: false,
};

sdk.clickToPay(paymentContext)
    .config({ locale: 'en_US', mastercard: {}, visa: {} })
    .on('paymentSuccess', (result) => {
        // result is an instance of `ClickToPayPaymentResult`
    })
    .on('paymentError', (error) => {
        // handle error state
    })
    .mount('click-to-pay-container')
    .then((clickToPayInstance) => {
        // clickToPayInstance is ready to use
    })
    .catch((error) => {
        // handle error state
    });
```

- `.config(config)` sets the options for this checkout. See [Configuring Click to Pay](#configuring-click-to-pay)
  below.
- `.on(event, handler)` lets you listen for a Click to Pay event. Call it more than once to listen for different
  events - registering the same event twice replaces the earlier handler.
- `.mount(containerId)` shows the Click to Pay component inside the DOM element with that ID, and resolves once it is
  ready to use. That element must already exist on the page.

> Call `.config()` and `.on()` before `.mount()` starts - calling them afterwards throws a `ConfigurationError`. If
> `.mount()` fails, the builder stays usable, so you can fix your configuration or container and call it again.

### Configuring Click to Pay

The configuration object passed to `.config()` defines the behaviour of your Click to Pay integration. Refer to
[ClickToPayConfig](#clicktopayconfig) for the complete interface definition.

Your session determines which card networks are available; you decide which of those to offer. Every network works the
same way: provide its object to offer it, and omit it to leave it out.

```typescript
sdk.clickToPay(paymentContext).config({
    locale: 'en_US',
    mastercard: {},
    // no `visa` object, so Visa is not offered even if it is available for your session
});
```

You do not need to configure every available network, and leaving one out does not affect the other. `mastercard: {}`
and `visa: {}` can be empty when you do not need to provide any network-specific options.

| Options                      | Description                                                                                                                                                                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mastercard`, `visa`         | Provide the object of a network to offer it. If you configure no network at all, `.mount()` rejects with a `ConfigurationError`.                                                                                                                                                |
| `locale`                     | Required to offer Mastercard. Initialising Mastercard without a valid locale will prevent it from showing. The property also sets the display locale for Visa. All provided locales are validated against `CLICK_TO_PAY_LOCALES`, the SDK's exported list of supported locales. |
| `visa.authenticationOptions` | Optional. Provide this object to set specific 3DS preferences. If omitted, Visa will apply its own risk-based 3DS defaults.                                                                                                                                                     |
| `email`                      | Optional. The customer's e-mail address, so that your customer does not have to enter it again.                                                                                                                                                                                 |
| `sandbox`                    | Set to `true` to use the Click to Pay test environment.                                                                                                                                                                                                                         |
| `hidePayButton`              | Set to `true` to hide the built-in pay button. See [Using a custom pay button](#using-a-custom-pay-button).                                                                                                                                                                     |

> Omitting a network is a standard practice and will not trigger errors. The `.mount()` method only throws a
> `ConfigurationError` if the configuration cannot produce a valid checkout (for example, if no eligible networks are
> provided). See [Error handling](#error-handling) below for the full list of causes.

### Listening to Click to Pay events

You can register handlers for the following events with `.on(event, handler)`:

| Events           | Description                                                                                                                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `customerStatus` | Fires once the SDK determines whether the current customer is recognised by Click to Pay and, if so, what they have on file. Its payload is a [ClickToPayCustomerStatus](#clicktopaycustomerstatus). |
| `cardSelection`  | Fires when the customer picks one of their saved cards. Its payload is a [ClickToPayCardSelection](#clicktopaycardselection).                                                                        |
| `paymentSuccess` | Fires when a payment completes, whether the customer approved or cancelled it. Its payload is a [ClickToPayPaymentResult](#clicktopaypaymentresult).                                                 |
| `paymentError`   | Fires whenever something goes wrong during checkout. Its payload is an `SdkError`. See [Error handling](#error-handling).                                                                            |
| `unbindCustomer` | Fires when the customer's device or profile is unbound from Click to Pay recognition (e.g., after they sign out).                                                                                    |
| `generalEvents`  | Fires with informational text about the customer's navigation through the checkout dialog (e.g., when they close it without completing a payment).                                                   |

### Using stored cards

When the customer is recognised, the component shows their saved cards and its own pay button. With the
`customerStatus` and `cardSelection` events, you can react to what your customer sees:

```typescript
sdk.clickToPay(paymentContext)
    .config({ locale: 'en_US', mastercard: {}, visa: {} })
    .on('customerStatus', (status) => {
        if (status.manualCardEntryMandatory) {
            // show your manual card entry form
        }
    })
    .on('cardSelection', ({ cardScheme, maskedCard }) => {
        // for example, show the masked card number next to your order summary
    })
    .on('paymentSuccess', (result) => {
        // see "Sending the result to your server"
    })
    .mount('click-to-pay-container');
```

When the customer clicks the pay button, the checkout runs, and the result arrives in the `paymentSuccess` event.

### Using a custom pay button

By default, the Click to Pay component renders its own pay button. To trigger the checkout process from your own UI, set
`hidePayButton: true` in your configuration and invoke `processSavedCard()` manually:

```typescript
sdk.clickToPay(paymentContext)
    .config({ locale: 'en_US', mastercard: {}, visa: {}, hidePayButton: true })
    .mount('click-to-pay-container')
    .then((clickToPayInstance) => {
        document.getElementById('my-pay-button').addEventListener('click', () => {
            clickToPayInstance.processSavedCard().catch(console.error);
        });
    })
    .catch(console.error);
```

If you call `processSavedCard()` without having configured `hidePayButton: true`, the SDK will throw a
`ClickToPayError`, as the built-in button remains the designated trigger for checkout.

> `processSavedCard()` does not return the result. Read it in the `paymentSuccess` event.

### Using manual card entry

To let customers pay with a card that is not saved, build your own card form and pass the card to
`processManualCardEntry()` on the mounted instance:

```typescript
clickToPayInstance
    .processManualCardEntry({
        cardNumber: '4111111111111111',
        expiryDate: '1230', // MMYY or MMYYYY; non-digit characters are stripped automatically
        securityCode: '123',
    })
    .then((result) => {
        // result is a `ClickToPayPaymentResult`. It is also delivered to the `paymentSuccess` event
    })
    .catch((error) => {
        // handle error state
    });
```

If the card number, expiry date or security code is invalid, the call is rejected with an `InvalidArgumentError`.

`processManualCardEntry(card, options)` accepts the following optional `options`:

| Options                    | Description                                                                                                                                                                                                 |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profileDetails`           | Prefills the customer's profile details.                                                                                                                                                                    |
| `complianceResourceURLs`   | Contains the terms and conditions and privacy policy URLs that certain card networks require. Retrieve them with `getComplianceResourceURLsForVisa(country)` or `getComplianceResourceURLsForMastercard()`. |
| `skipVerificationNextTime` | Lets the customer skip verification on a future payment.                                                                                                                                                    |
| `iframeRef`                | The iframe to use when you embed the card form in an iframe.                                                                                                                                                |

### Sending the result to your server

Both ways to pay produce a [ClickToPayPaymentResult](#clicktopaypaymentresult). To create the payment, send two of its
values to your server:

1. Check `result.userAction` and continue only if it is `'COMPLETE'`. Mind that the `paymentSuccess` event also fires
   when the customer cancels.
2. Send `result.checkoutResponseSignature` and `result.cardScheme` to your server.
3. From your server, make a Create Payment request with `paymentProductId` `5002` and the
   `paymentProduct5002SpecificInput` object:
    - `checkoutResponseSignature` is `result.checkoutResponseSignature`.
    - `creditCardBrand` is `VISA` for `'Visa'` and `MASTERCARD` for `'Mastercard'`.

```typescript
const BRANDS = { Visa: 'VISA', Mastercard: 'MASTERCARD' } as const;

const onPaymentSuccess = async (result: ClickToPayPaymentResult) => {
    if (result.userAction !== 'COMPLETE') {
        return;
    }

    await fetch('/your-server/create-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            creditCardBrand: BRANDS[result.cardScheme],
            checkoutResponseSignature: result.checkoutResponseSignature,
        }),
    });
};
```

Find the request your server sends to our platform in the Server-to-server chapter of our Click to Pay guide.

### Using the mounted component

Once `.mount()` resolves, it provides a `ClickToPayInstance` object. You can use this instance to programmatically
interact with the component. Besides `processManualCardEntry()` and `processSavedCard()`, which are described above, it
offers the following methods:

| Methods                                     | Description                                                                                                            |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `displayClickToPayExplanationModal()`       | Displays the standard Click to Pay explanation dialogue (e.g., triggered by an "info" icon).                           |
| `getComplianceResourceURLsForVisa(country)` | Returns the required Terms & Conditions and Privacy Policy URLs for Visa. Requires an ISO 3166-1 alpha-2 country code. |
| `getComplianceResourceURLsForMastercard()`  | Returns the required Terms & Conditions and Privacy Policy URLs for Mastercard.                                        |
| `unmount()`                                 | Removes the component from the DOM.                                                                                    |

> The `unmount()` method can only be called once. Subsequent calls or calling any instance method after the unmount will
> trigger a `ConfigurationError`. To restart the flow, initialise a new checkout via `sdk.clickToPay(paymentContext)`.

### Error handling

All errors raised by the Click to Pay component are instances of `SdkError`. These are categorised as follows:

- `ConfigurationError`: Indicates that the component is misconfigured or being used improperly. Common causes include:
    - No networks were configured for the session.
    - An unsupported locale was provided.
    - The `paymentContext` contains an invalid amount or currency code.
    - Click to Pay is not enabled for the current session.
    - The component failed to load.
    - Attempting to mount into a container that already hosts a component.
    - Calling a method during an invalid lifecycle stage (e.g., calling an instance method after `unmount()`).
- `InvalidArgumentError`: Indicates invalid input was provided to a method. This includes malformed card data (number,
  expiry, or security code) or providing a `containerId` that does not exist in the DOM.
- `ClickToPayError`: Covers general runtime failures during the checkout process, such as a declined payment or
  requesting compliance URLs for an unsupported country.

> Omitting a specific network from your configuration is not an error.

Errors that occur while mounting are delivered both as a failed `.mount()` call and, if you registered one, to your
`paymentError` handler.

## Google Pay

Google Pay lets your customers pay with a card saved in their Google account. Customers without a saved card can add
one in the Google Pay payment sheet. Our SDK shows the Google Pay button on your page and opens the Google Pay payment
sheet when your customer clicks it. When the customer confirms the payment, you receive the Google Pay payment token you
use to create the payment.

Learn more about Google Pay, its activation and its availability in our dedicated Google Pay guide.

Use the `sdk.googlePay(paymentContext)` method to initiate a Google Pay checkout. Doing so returns a builder object you
use to configure and mount the Google Pay component.

> `paymentContext` must be a `PaymentContextWithAmount`, as the transaction amount and currency are shown in the
> Google Pay payment sheet.

This chapter guides you through the following parts of the Google Pay integration:

- [Initialising Google Pay](#initialising-google-pay) - Create the builder and add the Google Pay button to your page.
- [Configuring Google Pay](#configuring-google-pay) - Set your merchant details and configure options such as
  environment and button.
- [Listening to Google Pay events](#listening-to-google-pay-events) - Listen for component events to receive the
  payment result.
- [Completing the payment](#completing-the-payment) - Send the payment token to your server to create the payment.
- [Using the mounted component](#using-the-mounted-google-pay-component) - Remove the component from your page.
- [Error handling](#google-pay-error-handling) - Learn about errors that may occur during integration and their causes.

Optionally, you can also:

- [Requesting customer data](#requesting-customer-data) - Request the customer's e-mail address, shipping address and
  billing address.
- [Authorising the payment in the payment sheet](#authorising-the-payment-in-the-payment-sheet) - Accept or reject the
  payment before the payment sheet closes.
- [Updating the payment sheet](#updating-the-payment-sheet) - Update the price and the shipping options when your
  customer changes the shipping address, the shipping option or the card.

### Initialising Google Pay

To initialise the Google Pay component, call `sdk.googlePay(paymentContext)`. Doing that returns a builder you use to
configure the component and subscribe to its events. When the configuration is complete, call `.mount()` to render the
component:

```typescript
const paymentContext: PaymentContextWithAmount = {
    countryCode: 'NL',
    amountOfMoney: {
        amount: 1000,
        currencyCode: 'EUR',
    },
    isRecurring: false,
};

sdk.googlePay(paymentContext)
    .config({ pspid: 'YourPSPID', merchantName: 'Your Shop' })
    .on('paymentSuccess', (result) => {
        // result is an instance of `GooglePayPaymentResult`
    })
    .on('paymentCancel', () => {
        // the customer closed the payment sheet
    })
    .on('paymentError', (error) => {
        // handle an error during the payment
    })
    .mount('google-pay-container')
    .then((googlePayInstance) => {
        // googlePayInstance is ready to use
    })
    .catch((error) => {
        // the Google Pay button could not be shown
    });
```

- You must call `.config(config)` before mounting. It sets the options for the Google Pay component. If it is missing,
  `.mount()` throws a `ConfigurationError`. See [Configuring Google Pay](#configuring-google-pay) below.
- `.on(event, handler)` lets you listen for a Google Pay event. Call it more than once to listen for different events -
  registering for the same event twice replaces the earlier handler.
- `.mount(containerId)` checks that Google Pay is available for your customer and shows the Google Pay button inside
  the DOM element with that ID. It resolves once the button is shown. That element must already exist on the page. If
  Google Pay is not available, `.mount()` throws a `GooglePayError`, and nothing is displayed.

> Call `.config()` and `.on()` before `.mount()` starts - calling them afterwards throws a `ConfigurationError`. If
> `.mount()` fails, the builder stays usable, so you can fix your configuration or container and call it again.

### Configuring Google Pay

The configuration object passed to `.config()` defines the behaviour of your Google Pay integration. Refer to
[GooglePayConfig](#googlepayconfig) for the complete interface definition.

`pspid` is your PSPID on our platform. `googleMerchantId` is the merchant ID you receive from Google in the Google
Pay & Wallet Console. It is required for the `PRODUCTION` environment:

```typescript
sdk.googlePay(paymentContext).config({
    environment: GooglePayEnvironment.PRODUCTION,
    pspid: 'YourPSPID',
    merchantName: 'Your Shop',
    googleMerchantId: 'YourGoogleMerchantId',
});
```

| Options                                                              | Description                                                                                                                                                                                                                           |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pspid`                                                              | Required. Your PSPID on our platform.                                                                                                                                                                                                 |
| `merchantName`                                                       | Required. Your business name.                                                                                                                                                                                                         |
| `environment`                                                        | `GooglePayEnvironment.TEST` or `GooglePayEnvironment.PRODUCTION`. Defaults to `TEST`.                                                                                                                                                 |
| `googleMerchantId`                                                   | Your Google merchant ID. Required for the `PRODUCTION` environment.                                                                                                                                                                   |
| `acquirerCountryCode`                                                | Optional. The country code sent to Google instead of the payment context country code. Must be an upper-case ISO 3166-1 alpha-2 code, for example `BE`.                                                                               |
| `checkoutOption`                                                     | Optional. Sets the text of the button in the payment sheet: `GooglePayCheckoutOption.DEFAULT`, `COMPLETE_IMMEDIATE_PURCHASE` or `CONTINUE_TO_REVIEW`. `COMPLETE_IMMEDIATE_PURCHASE` cannot be used with the `ESTIMATED` total status. |
| `cspNonce`                                                           | Optional. The nonce of your Content Security Policy. The SDK adds it to the Google Pay script it loads.                                                                                                                               |
| `cards.allowsCredit`, `cards.allowsPrepaid`                          | Optional. Set to `false` to decline credit or prepaid cards. Both are accepted by default.                                                                                                                                            |
| `cards.allowedIssuerCountryCodes`, `cards.blockedIssuerCountryCodes` | Optional. Upper-case ISO 3166-1 alpha-2 codes of the card issuer countries you accept or decline. You can set only one of the two lists.                                                                                              |
| `button.type`                                                        | Optional. The text of the Google Pay button, for example `GooglePayButtonType.BUY` (default), `CHECKOUT`, `PAY` or `PLAIN`.                                                                                                           |
| `button.color`                                                       | Optional. `GooglePayButtonColor.DEFAULT` (default, selected by Google), `BLACK` or `WHITE`.                                                                                                                                           |
| `button.borderType`                                                  | Optional. `GooglePayButtonBorderType.DEFAULT_BORDER` (default, thin border) or `NO_BORDER`.                                                                                                                                           |
| `button.sizeMode`                                                    | Optional. `GooglePayButtonSizeMode.STATIC` (default) or `FILL` to fill the container.                                                                                                                                                 |
| `button.locale`                                                      | Optional. The button's language. Defaults to the language of the browser or operating system. All provided locales are validated against `GOOGLE_PAY_BUTTON_LOCALES`, the SDK's exported list of supported locales.                   |
| `button.radius`                                                      | Optional. The corner radius of the button in pixels.                                                                                                                                                                                  |
| `emailRequired`, `shipping`, `billingAddress`                        | Optional. See [Requesting customer data](#requesting-customer-data).                                                                                                                                                                  |
| `authorizePayment`, `displayItems`, `totalLabel`, `totalStatus`      | Optional. See [Authorising the payment in the payment sheet](#authorising-the-payment-in-the-payment-sheet).                                                                                                                          |
| `updatePaymentData`                                                  | Optional. See [Updating the payment sheet](#updating-the-payment-sheet).                                                                                                                                                              |

> The `.mount()` method checks the configuration before it loads Google Pay and throws a `ConfigurationError` if
> the configuration is not valid. See [Error handling](#google-pay-error-handling) below for the common causes.

### Listening to Google Pay events

Register handlers with `.on(event, handler)` to track the status of the payment and receive the payment token you need
to complete it. The following events are available:

| Events           | Description                                                                                                                                                                                                                                                                         |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `paymentSuccess` | Fires when the customer confirms the payment and the payment sheet closes. The payload is a [GooglePayPaymentResult](#googlepaypaymentresult), which contains the payment token you need to complete the payment. If you use `authorizePayment`, the token is passed there instead. |
| `paymentCancel`  | Fires when the customer closes the payment sheet without paying.                                                                                                                                                                                                                    |
| `paymentError`   | Fires when something goes wrong during the payment. Its payload is an `SdkError`. Errors while mounting are not sent here. See [Error handling](#google-pay-error-handling).                                                                                                        |

### Completing the payment

The `paymentSuccess` event delivers a [GooglePayPaymentResult](#googlepaypaymentresult). Send its
`encryptedPaymentData` to your server to create the payment. If you use `authorizePayment`, take `encryptedPaymentData`
from the result passed to `authorizePayment`. You can send it in one of two ways:

1. Send `encryptedPaymentData` to your server as it is. Make a Create Payment request from your server with the
   `paymentProductId` `320` and the `mobilePaymentMethodSpecificInput` object, where `encryptedPaymentData` is
   the payment token.
2. Encrypt it with the SDK, the same way as card data in [Encrypt payment information](#4-encrypt-payment-information),
   and send the `encryptedCustomerInput` to your server. Make a Create Payment request from your server with the
   `encryptedCustomerInput` and the `mobilePaymentMethodSpecificInput` object, where `paymentProductId` is `320`.

```typescript
const createPayment = async (encryptedPaymentData: string) => {
    const paymentProduct = await sdk.getPaymentProduct(320, paymentContext);
    const paymentRequest = new PaymentRequest(paymentProduct);

    paymentRequest.setValue('encryptedPaymentData', encryptedPaymentData);

    const encryptedRequest = await sdk.encryptPaymentRequest(paymentRequest);

    await fetch('/your-server/create-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ encryptedCustomerInput: encryptedRequest.encryptedCustomerInput }),
    });
};
```

Find the request your server sends to our platform in the Server-to-server chapter of our Google Pay guide.

### Requesting customer data

If your checkout needs customer details, you can request them through Google Pay instead of collecting them in a
separate form. The customer confirms the requested details in the payment sheet, and you receive them in the
[GooglePayPaymentResult](#googlepaypaymentresult):

```typescript
sdk.googlePay(paymentContext)
    .config({
        pspid: 'YourPSPID',
        merchantName: 'Your Shop',
        emailRequired: true,
        shipping: { allowedCountryCodes: ['BE', 'NL'], phoneNumberRequired: true },
        billingAddress: { format: GooglePayAddressFormat.FULL, phoneNumberRequired: true },
    })
    .on('paymentSuccess', (result) => {
        // result.email, result.shippingAddress and result.billingAddress
    })
    .mount('google-pay-container');
```

| Options                              | Description                                                                                                                                                          |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `emailRequired`                      | Set to `true` to receive the customer's e-mail address in `email`.                                                                                                   |
| `shipping`                           | Provide this object to receive a shipping address in `shippingAddress`.                                                                                              |
| `shipping.allowedCountryCodes`       | Upper-case ISO 3166-1 alpha-2 codes of the countries you ship to. The customer can only select an address in these countries. If omitted, all countries are allowed. |
| `shipping.phoneNumberRequired`       | Set to `true` to receive a phone number with the shipping address.                                                                                                   |
| `billingAddress`                     | Provide this object to receive a billing address in `billingAddress`.                                                                                                |
| `billingAddress.format`              | `GooglePayAddressFormat.MIN` (default) for the name, country code and postal code, or `FULL` for the full address.                                                   |
| `billingAddress.phoneNumberRequired` | Set to `true` to receive a phone number with the billing address.                                                                                                    |

### Authorising the payment in the payment sheet

By default, the payment sheet closes as soon as the customer confirms the payment. If you need to run your own checks
before accepting the payment, provide `authorizePayment`. The SDK calls it when the customer confirms the payment and
keeps the sheet open until you accept or reject it. It receives a [GooglePayPaymentResult](#googlepaypaymentresult)
with the payment token. The `paymentSuccess` event then delivers the same result without `encryptedPaymentData`:

```typescript
sdk.googlePay(paymentContext)
    .config({
        pspid: 'YourPSPID',
        merchantName: 'Your Shop',
        displayItems: [{ label: 'Subtotal', type: GooglePayDisplayItemType.SUBTOTAL, amount: 1000 }],
        totalLabel: 'Total',
        authorizePayment: async (payment) => {
            // check the order, for example on your server
            return { success: true };
        },
    })
    .mount('google-pay-container');
```

- Return `{ success: true }` to accept the payment. The payment sheet closes and the `paymentSuccess` event fires.
- Return `{ success: false, message }` to reject the payment. The payment sheet stays open and shows your message, so
  your customer can change their details and confirm again. Optionally, set `reason` to a
  `GooglePaySheetErrorReason`, for example `PAYMENT_DATA_INVALID`.
- Respond within 30 seconds. If `authorizePayment` throws an error or returns an invalid result, the payment sheet shows
  the message "The payment could not be completed. Please try again." The error is not delivered to the `paymentError`
  event. It is logged to the console and rethrown asynchronously so it reaches your global error handler.

When you use `authorizePayment`, you must also set `displayItems` and `totalLabel`. They define the line items and the
label of the total amount in the payment sheet:

| Options        | Description                                                                                                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `displayItems` | Line items shown in the payment sheet. Each item has a `label`, a `type` (`GooglePayDisplayItemType`) and an `amount` in the smallest unit of the currency of the payment context. Only `DISCOUNT` items can have a negative amount. |
| `totalLabel`   | Label of the total amount. Required when `displayItems` are set.                                                                                                                                                                     |
| `totalStatus`  | `GooglePayTotalStatus.FINAL` (default) or `ESTIMATED`.                                                                                                                                                                               |

### Updating the payment sheet

To update the price and the shipping options while the customer is in the payment sheet, provide `updatePaymentData`.
The SDK calls it when the payment sheet opens and whenever the customer changes the shipping address, the shipping
option or the card. It receives a
[GooglePayPaymentDataChange](#googlepaypaymentdatachange) and returns a
[GooglePayPaymentDataUpdate](#googlepaypaymentdataupdate):

```typescript
const SHIPPING_COSTS: Record<string, number> = { standard: 500, express: 1000 };

sdk.googlePay(paymentContext)
    .config({
        pspid: 'YourPSPID',
        merchantName: 'Your Shop',
        shipping: {
            options: [
                { id: 'standard', label: 'Standard', description: 'Delivery in 3-5 business days' },
                { id: 'express', label: 'Express', description: 'Delivery in 1-2 business days' },
            ],
            defaultSelectedOptionId: 'standard',
        },
        displayItems: [{ label: 'Subtotal', type: GooglePayDisplayItemType.SUBTOTAL, amount: 1000 }],
        totalLabel: 'Total',
        authorizePayment: async () => ({ success: true }),
        updatePaymentData: async (change) => {
            const shippingCost = SHIPPING_COSTS[change.shippingOptionId ?? 'standard'];

            return {
                total: 1000 + shippingCost,
                displayItems: [
                    { label: 'Subtotal', type: GooglePayDisplayItemType.SUBTOTAL, amount: 1000 },
                    { label: 'Shipping', type: GooglePayDisplayItemType.SHIPPING_OPTION, amount: shippingCost },
                ],
            };
        },
    })
    .mount('google-pay-container');
```

To offer shipping options, set them in `shipping`:

| Options                            | Description                                                                                                                |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `shipping.options`                 | The shipping options the customer can select. Each option has a unique `id`, a `label` and an optional `description`.      |
| `shipping.defaultSelectedOptionId` | Optional. The `id` of the shipping option selected when the payment sheet opens. Must match one of the `shipping.options`. |

The `callbackTrigger` of the change tells you what happened:

| Triggers           | Description                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `INITIALIZE`       | The payment sheet opened.                                                                                                                        |
| `SHIPPING_ADDRESS` | The customer selected another shipping address. `shippingAddress` contains only the locality, administrative area, postal code and country code. |
| `SHIPPING_OPTION`  | The customer selected another shipping option. `shippingOptionId` contains its ID.                                                               |
| `PAYMENT_METHOD`   | The customer selected another card. `card` contains its network, type and partial billing address.                                               |

When you request a shipping address, each change also contains the current shipping address and the selected
shipping option (when shipping options are included). In your update, return only what changes:

| Fields            | Description                                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `total`           | The new total amount in the smallest currency unit. The currency cannot change.                                                                   |
| `totalStatus`     | `GooglePayTotalStatus.FINAL` or `ESTIMATED`.                                                                                                      |
| `displayItems`    | The new line items.                                                                                                                               |
| `shippingOptions` | The new list of shipping options.                                                                                                                 |
| `error`           | An error shown in the payment sheet, with a `reason` (`GooglePaySheetErrorReason`, for example `SHIPPING_ADDRESS_UNSERVICEABLE`) and a `message`. |

The following rules apply:

- `updatePaymentData` requires `shipping`, or `authorizePayment` together with `billingAddress`. With `shipping`, it
  also requires `authorizePayment`, `displayItems` and `totalLabel`.
- `shipping.options` requires `updatePaymentData`, so that you can return the price of the selected option.
- The `PAYMENT_METHOD` trigger is only used when you request a billing address with `billingAddress`.
- Respond within 30 seconds. If `updatePaymentData` throws an error or returns an invalid update, the payment sheet
  shows the message "The payment could not be completed. Please try again." and nothing changes. The error is not
  delivered to the `paymentError` event. It is logged to the console and rethrown asynchronously so it reaches your
  global error handler.

The [GooglePayPaymentResult](#googlepaypaymentresult) contains the `total` of your last successful update and the
`shippingOptionId` of the shipping option the customer selected.

### Using the mounted Google Pay component

Once `.mount()` resolves, it provides a `GooglePayInstance` object, which offers the following method:

| Methods     | Description                                 |
| ----------- | ------------------------------------------- |
| `unmount()` | Removes the Google Pay button from the DOM. |

> You can only call the `unmount()` method once. Subsequent calls will trigger a `ConfigurationError`. If the payment
> sheet is open when you call `unmount()`, its outcome is not delivered to your event handlers. To restart the flow,
> initialise a new checkout via `sdk.googlePay(paymentContext)`.

### Google Pay error handling

All errors raised by the Google Pay component are instances of `SdkError`. These are categorised as follows:

- `ConfigurationError`: Indicates that the component is misconfigured or being used improperly. Common causes include:
    - No configuration was provided.
    - The configuration is not valid (for example, a missing `pspid`, a lower-case country code, a value that is not
      supported or a missing `googleMerchantId` for the `PRODUCTION` environment).
    - The `paymentContext` contains an invalid amount or currency code, or a currency with more than two decimals.
    - Calling a method during an invalid lifecycle stage (e.g., calling `.config()` after `.mount()` has started or
      calling `unmount()` twice).
- `InvalidArgumentError`: Indicates that the `containerId` does not exist in the DOM.
- `GooglePayError`: Covers every case where Google Pay cannot be used, and the errors returned by Google Pay. Read
  `error.reason` to tell them apart:
    - `NOT_AVAILABLE`: Google Pay is not enabled for your session, or your customer cannot use it. Hide the Google Pay
      button.
    - `LIBRARY_LOAD_FAILED`, `LIBRARY_LOAD_TIMEOUT` or `LIBRARY_UNAVAILABLE`: The Google Pay script could not be
      loaded or does not offer the Google Pay API, for example because the customer is offline or blocks it, or your
      Content Security Policy does not allow it. Hide the Google Pay button. These values are in
      `GooglePayErrorReason`.
    - Any other reason is the error code of Google, for example `DEVELOPER_ERROR`. It points to a problem in your
      integration, such as a wrong `googleMerchantId`.

    The original error is in `error.cause` when there is one.

> The customer closing the payment sheet is not an error and fires the `paymentCancel` event.

Errors that occur while mounting are delivered only as a failed `.mount()` call. The `paymentError` event receives only
errors that occur during the payment.

## Testing

This library contains unit- and integration tests written with [Vitest](https://vitest.dev).
Vitest starts in _watch mode_ by default in development environment and _run mode_ in CI
environment _(when `process.env.CI` presents)_
smartly, [see documentation](https://vitest.dev/guide/features.html#watch-mode).

### Unit tests

Testing input and output of small isolated functions (units) can be found in `./tests/unit`.
You don't need to expose any environment variables to execute unit tests, you can run them by using:

```bash
yarn run test
```
