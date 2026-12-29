# 4.5.0

## Added

- Added Google Pay support.
- `OnlinePaymentSdk`: added `googlePay(paymentContext)`, which returns a `GooglePayComponentBuilder`:
    - `config(googlePayConfig)` - sets the `GooglePayConfig` for the checkout (required)
    - `on(event, handler)` - registers a handler for a `GooglePayEvent`: `paymentSuccess`, `paymentCancel`,
      `paymentError`
    - `mount(containerId)` - checks that Google Pay is available, renders the Google Pay button into the given
      container and resolves a `GooglePayInstance`
- `GooglePayInstance`:
    - `unmount()` - removes the Google Pay button
- `GooglePayConfig` accepts:
    - `pspid`, `merchantName` and, for the `PRODUCTION` environment, `googleMerchantId`
    - `environment` - `TEST` (default) or `PRODUCTION`
    - `acquirerCountryCode`, `checkoutOption` and `cspNonce`
    - `cards` - the card types and issuer countries you accept
    - `button` - the appearance of the Google Pay button
    - `emailRequired`, `shipping` and `billingAddress` - request customer data, returned on
      `GooglePayPaymentResult`
    - `displayItems`, `totalLabel` and `totalStatus` - the line items and the total shown in the payment sheet
    - `authorizePayment` - accepts or declines the payment while the payment sheet is open
    - `updatePaymentData` - updates the total, line items and shipping options while the payment sheet is open
- Added `GooglePayConfig`, `GooglePayPaymentResult`, `GooglePayPaymentDataChange`, `GooglePayPaymentDataUpdate`,
  `GooglePayAuthorizationResult`, and other supporting Google Pay types.
- Added `GOOGLE_PAY_BUTTON_LOCALES`, the list of locales accepted by `GooglePayButtonOptions.locale`.
- Added `GooglePayError`, thrown when Google Pay cannot be used and for errors returned by Google Pay. Its `reason`
  tells the cases apart: a `GooglePayErrorReason` (`NOT_AVAILABLE`, `LIBRARY_LOAD_FAILED`, `LIBRARY_LOAD_TIMEOUT`,
  `LIBRARY_UNAVAILABLE`) or the error code of Google. The original error is kept in `cause`.
- Added `ComponentBuilder`, the builder interface shared by Click to Pay and Google Pay.

## Changed

- Changed Click to Pay to throw a `ConfigurationError` for amounts that are not safe integers instead
  of sending them in an incorrect format.
- Changed Click to Pay to throw a `ConfigurationError` for a currency code in lower-case letters, for example `eur`.

# 4.4.1

## Changed

- Updated `AccountOnFile` handling to support accounts on file with attributes that have no value, such as tokens
  without a cardholder name. Such an attribute is treated as if it was not stored: `AccountOnFile.isWritable()`
  returns `true` for it and `PaymentRequest.validate()` checks it.
- Updated `AccountOnFile` attributes with a missing or unknown status to be treated as `CAN_WRITE`, consistent with
  the other client SDKs.
- Updated dependencies to resolve reported security vulnerabilities.

# 4.4.0

## Added

- An Agent Skill for AI coding agents in `skills/onlinepayments-sdk-client-js/`. It is included in the npm package.
  See "Working with AI agents" in `README.md`.

## Fixed

- `CurrencyConversionResponse`: fixed the misspelled property `docSessionId`. It is now `dccSessionId`, the name
  the API returns. The value was always `undefined` under the old name. TypeScript code that names `docSessionId`
  must use `dccSessionId`.

# 4.3.1

## Changed

- Replaced `microbundle` with `vite` for building the SDK.
- Updated dependencies to resolve reported security vulnerabilities.

# 4.3.0

## Added

- Added Click to Pay support for Mastercard and Visa.
- `OnlinePaymentSdk`: added `clickToPay(paymentContext)`, which returns a
  `ClickToPayComponentBuilder`:
    - `config(clickToPayConfig)` - sets the `ClickToPayConfig` for the checkout
    - `on(event, handler)` - registers a handler for a `ClickToPayEvent`: `customerStatus`,
      `cardSelection`, `paymentSuccess`, `paymentError`, `unbindCustomer`, `generalEvents`
    - `mount(containerId)` - mounts the component into the given container and resolves a
      `ClickToPayInstance`
- `ClickToPayInstance`:
    - `processManualCardEntry(card, options?)` - checks out using manually entered card details
    - `processSavedCard()` - checks out using the customer's selected saved card
    - `displayClickToPayExplanationModal()` - shows the Click to Pay explanation modal
    - `getComplianceResourceURLsForVisa(country)` and `getComplianceResourceURLsForMastercard()` -
      retrieve compliance resource URLs
    - `unmount()` - tears down the mounted component
- Added `ClickToPayConfig`, `ClickToPayPaymentResult`, `ClickToPayCustomerStatus`,
  `ClickToPayCardSelection`, and other supporting Click to Pay types.
- Added `CLICK_TO_PAY_LOCALES`, the list of locales accepted by `ClickToPayConfig.locale`.
- `ClickToPayConfig` selects which card schemes to offer: provide a scheme's object
  (`mastercard`, `visa`) to offer that scheme, and omit it to leave the scheme out. `visa`
  accepts the optional `visa.authenticationOptions` to state your 3DS preferences, while
  `mastercard` also accepts `recognitionToken`. `mastercard.dpaData` and `visa.dpaData`
  optionally override your registered DPA presentation name/website. `locale` is required for
  Mastercard and used as the display locale by Visa. Configuring none of the available schemes
  or providing an unsupported `locale` each reject with a `ConfigurationError`.
- `ClickToPayConfig` also accepts:
    - `email` - the customer's email address, so Click to Pay can look up their profile without
      asking for it again
    - `hidePayButton` - hides the component's own pay button so you can drive the checkout from
      your own UI with `processSavedCard()` or `processManualCardEntry()`
    - `uiCustomizations` - a `ClickToPayUiCustomizations` object styling the component: color
      scheme, brand, background, text, link and border colors, font family, size and weights,
      line height, border radii, button text case, and full-width layout
    - `enablePerformanceMeasurement` - collects timing data for the checkout, returned as
      `performance` on `ClickToPayPaymentResult`
- `BasicPaymentProduct` and `PaymentProduct` now expose `paymentProduct5002SpecificData`.
- Added `ClickToPayError`, thrown for Click to Pay specific failures.
- Click to Pay is powered by the Netcetera Click to Pay SDK, bundled into the distributed SDK.

# 4.2.1

## Added

- Significantly expanded integration test coverage across all major SDK components.

# 4.2.0

## Fixed

- Fixed typo in `ValidationRuleRange` error message.
- `SessionDataNormalizer` now throws `ConfigurationError` when `clientApiUrl` contains a query
  string or fragment.
- Fixed incorrect falsy check in `CacheManager` and `UrlUtil` that caused numeric `0` and boolean
  `false` values to be dropped when building cache keys and query parameters.
- Apple Pay availability is now evaluated when calling `getBasicPaymentProducts()` and
  `getPaymentProduct()` instead of at SDK initialization time.

## Added

- Significantly expanded unit and integration test coverage across all major SDK components.

# 4.1.3

## Changed

- Updated copyright notices

# 4.1.2

## Added

- Added more unit tests
- `getAttribute()`, `getWritableAttributes()` and `getReadOnlyAttributes()` methods in AccountOnFile

## Changed

- Fixed bug in `PaymentRequest` validation method. Validation now also checks fields with values
  when `AccountOnFile` present.

# 4.1.1

## Changed

- Fixed bug in fetching IIN details. The service URL has been updated.

# 4.1.0

## Changed

- Reduced code by extracting common logic.
- The `EncryptionService.encrypt` will now throw `InvalidArgumentError` instead of
  `EncryptionError` if the payment request is not valid.
- Fixed bug in caching payment products that might not be available.
- Reorganized code internally. This does not affect external usage.

## Added

- Added `CommunicationError` that is thrown when the communication with the API cannot be
  established.
- Added more unit tests

# 4.0.0

The SDK was internally refactored to be unified with Client SDKs in other technologies.
This log states only externally visible changes. For usage example, check the [README.md](README.md)
file.

## Changed

- The main entry `Session` class changed to `OnlinePaymentSdk`. It is instantiated with
  `init(sessionData, configuration?)` provided in the main SDK export.
- Fluent API added for domain models:
    - `PaymentProductField`:
        - `validate(value)` returns array of `ValidationErrorMessage` (previously `isValid()`).
        - Added methods: `getLabel()`, `getPlaceholder()`, `getDisplayOrder()`, `isRequired()`,
          `shouldObfuscate()`, `applyMask(value)`, `removeMask(value)`
    - `PaymentRequest`:
        - Constructor now requires `PaymentProduct` (previously optional).
        - `validate()` returns `ValidationResult` containing validation errors.
        - Field values managed through `PaymentRequestField` instances.
        - Setting `AccountOnFile` automatically clears non-writable field values set previously
          on the payment request.
        - Setting a value to a READ_ONLY field throws `InvalidArgumentError`.
- The `EncryptedRequest` object's `encryptedFields` property is renamed to
  `encryptedCustomerInput` to match the property name for the Create Payment Request.

## Added

- `PaymentProduct`: added methods for field access:
    - `getFields()` - returns all fields
    - `getRequiredFields()` - returns only required fields
    - `getField(id)` - returns specific field by ID
- `PaymentRequestField` - Internal class for field value management with methods:
    - `getValue()`, `setValue(value)`, `clearValue()`
    - `getMaskedValue()`, `getType()`
    - `getId()`, `getLabel()`, `getPlaceholder()`, `isRequired()`, `shouldObfuscate()`
    - `validate()` - validates individual field value
- `PaymentRequest`: added methods:
    - `getField(id)` - returns `PaymentRequestField` for fluent API
    - `getValues()` - returns all unmasked values as object
    - `validate()` - validates entire request, returns `ValidationResult` (see below)
- `AccountOnFile`: added methods
    - `getValue(fieldId)` - get stored value for field
    - `getRequiredAttributes()` - get attributes that must be provided
    - `isWritable(fieldId)` - check if field can be modified
- `BasicPaymentProduct`: added method
    - `getAccountOnFile(id)` - retrieve specific account on file
- `ValidationResult` - New class wrapping validation results with:
    - `isValid` - boolean indicating if validation passed
    - `errors` - array of `ValidationErrorMessage`
- Error hierarchy:
    - `SDKError` - Abstract base class for all SDK errors
    - `ConfigurationError` - Invalid session/config data
    - `InvalidArgumentError` - Invalid method arguments
    - `ResponseError` - API request failures (includes HTTP status)
    - `EncryptionError` - Encryption or validation failures
- `SdkConfiguration` parameter with `appIdentifier` property to identify the integrating
  application.

## Removed

- `JSON` properties not returned from methods anymore (direct object access instead).
- `BasicPaymentItems` class removed.
- `getBasicPaymentItems()` method removed from facade. Use `getBasicPaymentProducts()` instead.
- `Session` class removed. Use `init()` function to create `OnlinePaymentSdk` instance. The
  interface of the previous `Session` and new `OnlinePaymentsSdk` instances is mostly the same.

# 3.6.2

## Changed

- Fixed a bug in the JOSEEncryptor.

# 3.6.1

## Changed

- Fixed a bug in serializing the token request.
- Fixed a bug in encoding UTF-8 characters.

# 3.6.0

## Added

A new class `CreditCardTokenRequest` has been added. It is used to create a request for a credit
card tokenization. It works similarly to the `PaymentRequest` class, but it does not validate
values, nor unmasks them. Encryptor class is extended with a new method `encryptTokenRequest`.
You can use it to get the encrypted data for the tokenization request.

## Changed

- `Encryptor.encrypt` now throws an instance of `EncryptionError` if the payment request is not
  valid.
- The following methods will now throw a `ResponseError` when the request failed:
    - `Session.getPublicKey`
    - `Session.getIinDetails`
    - `Session.getPaymentProductNetworks`
    - `Session.getSurchargeCalculation`
    - `Session.getCurrencyConversionQuote`
- Removed support for detached mode from `PaymentRequest`. Previously, the class supported a
  detached mode in which validation behavior differed.
    - The fields `noValidate` and `paymentProductId` have been removed from both the class and its
      constructor.
    - Updated `getPaymentProductId()` to return the ID of the associated PaymentProduct object
      instead of a standalone value.

# 3.5.0

## Changed

- Fixed bug when validating a `PaymentRequest`. Previously, if a mandatory field was not set and
  there was another field that was valid, the request could be validated and encrypted. Now,
  each field must be valid.
- Some payment products are not supported in the encrypted payment request, so they are now filtered
  out from the list of available payment products. These products are filtered:
    - Maestro (id: 117)
    - Intersolve (id: 5700)
    - Sodexo & Sport Culture (id: 5772)
    - VVV Giftcard (id: 5784)
- The property `PaymentProductField.DisplayHints.TooltipDto.image` is marked deprecated and will be
  removed in the next release since it is not being sent from the API.
- The boolean properties of the `BasicPaymentProduct` type were properly marked as undefinable.

# 3.4.0

## Added

- The `PaymentRequest` can now be instantiated in the "detached" mode. Check the README file for
  more info.

## Deprecated

- `PaymentContext.locale` has been marked deprecated and should not be used anymore since it has no
  influence on behavior.

## Changed

- The Google Pay payment data retrieved from the API is properly set to the payment product so that
  `BasicPaymentProduct.paymentProduct320SpecificData` has received values.
- The API requests requiring the `PaymentContext` object data have been aligned with the API
  requirements. For `Session` methods `getBasicPaymentProducts`, `getBasicPaymentItems`,
  `getPaymentProduct`, and `getPaymentProductNetworks` the `paymentContext.amountOfMoney.amount`
  parameter is not mandatory anymore, while it still is for the `getIinDetails`, as per the API
  specification.

# 3.3.0

## Changed

- Removed the Apple Pay types since they were mainly not needed.
- Removed deprecated properties from the Session class.

# 3.2.2

## Changed

- Update the export of the Apple Pay types.

# 3.2.1

Internal maintenance.

# 3.2.0

## Changed

- The type of the `AccountOnFile.id` has been changed to string.

# 3.1.2

## Changed

- Updated and exported all types used externally

# 3.1.1

## Changed:

- Fixed reported issue: [#9](https://github.com/wl-online-payments-direct/sdk-client-js/issues/9)
