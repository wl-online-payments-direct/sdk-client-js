# Error handling

All SDK methods that call the Client API return promises. They reject with a subclass of `SdkError`
(exported by the SDK). Each error has a `code` (`SdkErrorType`) and an optional `metadata`.

| Error | When | What to do |
|---|---|---|
| `InvalidArgumentError` | Invalid input: `encryptPaymentRequest` with a request that does not validate (`metadata.data` holds the `ValidationResult`), `setValue` on a `READ_ONLY` field, `getIinDetails` with fewer than 6 digits, invalid Click to Pay card data or container id, an invalid Google Pay container id | Show validation errors; fix the calling code for the other cases |
| `CommunicationError` | No response, a network failure, or a response that is not JSON. `httpStatusCode` and `response` may be set | Let the customer retry |
| `ResponseError` | The Client API returned an error response. `httpStatusCode` is set; `metadata` is an `ErrorResponse` with `errorId` and `errors` | Get new session data, initialise the SDK again and restart the checkout. `getIinDetails` also rejects with this for an unknown card number |
| `EncryptionError` | Encryption failed | Restart the checkout |
| `ConfigurationError` | `init()` with missing session values or a `clientApiUrl` whose path is not empty or `/client`; Click to Pay or Google Pay misconfigured or used at the wrong point (after `mount()` or `unmount()`) | Fix the integration |
| `ClickToPayError` | Any other Click to Pay failure, for example a declined payment | Offer card entry |
| `GooglePayError` | Google Pay cannot be used or returned an error. Read `error.reason`: `NOT_AVAILABLE`, `LIBRARY_LOAD_FAILED`, `LIBRARY_LOAD_TIMEOUT` and `LIBRARY_UNAVAILABLE` mean the customer cannot use Google Pay; any other reason, for example `DEVELOPER_ERROR`, is an error code of Google that points to a problem in the integration | Hide the Google Pay button and offer another payment method |

<!-- region: handle-sdk-error -->
```ts
export type ErrorAction =
    | 'show-validation-errors' // the customer can fix the input
    | 'retry' // a network problem; the same call can be tried again
    | 'restart-checkout' // get new session data from your backend and initialise the SDK again
    | 'offer-other-method' // Click to Pay or Google Pay failed; offer another payment method
    | 'integration-error'; // a bug in the integration; fix the code

export function classifySdkError(error: unknown): ErrorAction {
    if (error instanceof InvalidArgumentError) {
        // Thrown for invalid input, for example by encryptPaymentRequest when the request does not
        // validate, or by setValue on a READ_ONLY field.
        return 'show-validation-errors';
    }
    if (error instanceof CommunicationError) {
        // No response, or a response that is not JSON. error.httpStatusCode may be set.
        return 'retry';
    }
    if (error instanceof ResponseError) {
        // The Client API returned an error, for example because the session is no longer valid.
        // Log only the error id and codes: never log payment data.
        const response = error.metadata as ErrorResponse | undefined;
        console.warn('Client API error', error.httpStatusCode, response?.errorId);
        return 'restart-checkout';
    }
    if (error instanceof EncryptionError) {
        return 'restart-checkout';
    }
    if (error instanceof ClickToPayError) {
        return 'offer-other-method';
    }
    if (error instanceof GooglePayError) {
        return 'offer-other-method';
    }
    if (error instanceof ConfigurationError) {
        // Wrong session data or SDK setup, or a Click to Pay or Google Pay method used at the wrong time.
        return 'integration-error';
    }
    throw error;
}
```

Rules:

- Log only `errorId`, error codes and HTTP status codes. Never log `PaymentRequest` values, form
  values or `metadata` of an `InvalidArgumentError` from `setValue`.
- A failed SDK call never means a payment failed or succeeded. The payment result comes only from
  your backend.
- Click to Pay errors during `mount()` reject the `mount()` promise and are also passed to the
  `paymentError` handler. Google Pay errors during `mount()` only reject the `mount()` promise.
- The customer closing the Google Pay payment sheet is not an error: it fires `paymentCancel`.
