# umi-rpc-web3js

An RPC implementation relying on Solana's web3.js.

## Installation

```sh
npm install @metaplex-foundation/umi-rpc-web3js
```

## `umi.rpc.connection` and web3.js v1 apps

`umi.rpc.connection` is the raw `@solana/web3.js` v3 `Connection` that Umi uses internally. It is intentionally not wrapped, so it can be passed to web3.js v3 and Kit APIs. Calling it directly returns web3.js v3 types: slots, lamports, block heights and account `space` are `bigint`s, and arrays are readonly.

If your app is still on web3.js v1:

- Prefer `umi.rpc` methods (`getAccount`, `getBalance`, `getLatestBlockhash`, `simulateTransaction`, ...), which keep Umi's types.
- Where you need a web3.js v1 `Connection`, create your own with `new Connection(umi.rpc.getEndpoint())` from your app's web3.js v1, instead of reusing `umi.rpc.connection`.
- Otherwise, convert the results at the call site, e.g. `Number(await umi.rpc.connection.getBlockHeight())`.

## Tests under jsdom

web3.js v3 is built on `@solana/kit`, whose Node build creates `AbortController`s and calls Node's `events.setMaxListeners` on their signals. Under a jsdom test environment, `globalThis.AbortController` is jsdom's, so Node rejects it with unhandled `"eventTargets" must be an instance of EventEmitter or EventTarget` errors. Tests still pass, but the runner may exit with an error. Either run the tests that touch the RPC in the `node` environment, or restore Node's `AbortController` and `AbortSignal` in the jsdom setup file (for example, capture them in a custom environment before jsdom replaces them).
