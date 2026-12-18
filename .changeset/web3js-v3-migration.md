---
'@metaplex-foundation/umi-web3js-adapters': major
'@metaplex-foundation/umi-eddsa-web3js': major
'@metaplex-foundation/umi-rpc-web3js': major
'@metaplex-foundation/umi-transaction-factory-web3js': major
'@metaplex-foundation/umi-signer-wallet-adapters': major
'@metaplex-foundation/umi-bundle-defaults': major
'@metaplex-foundation/umi-bundle-tests': major
'@metaplex-foundation/umi-public-keys': minor
'@metaplex-foundation/umi': minor
'@metaplex-foundation/umi-serializer-beet': patch
'@metaplex-foundation/umi-uploader-irys': patch
'@metaplex-foundation/umi-uploader-arweave-via-turbo': patch
'@metaplex-foundation/umi-uploader-cascade': patch
---

Move to `@solana/web3.js` v3 (the Kit-based rebuild of the classic API).

- Umi now ships `@solana/web3.js` `^3.2.1` as a regular dependency instead of a peer, so apps can upgrade Umi while keeping web3.js v1. Only `umi-web3js-adapters` depends on it; the other packages import web3.js through its new `Web3Js*` re-exports, so npm and yarn install a single copy. Apps already on web3.js v3 or Kit 8 share Umi's copy.
- The `fromWeb3Js*` adapters accept web3.js objects by shape (`Web3JsPublicKeyLike`, `Web3JsVersionedTransactionLike`, ...), so web3.js v1 and v3 objects both work.
- The `toWeb3Js*` adapters return web3.js v3 objects that web3.js v1 code also accepts: `toWeb3JsPublicKey` returns a `Web3JsCompatPublicKey` (a v3 `PublicKey` with v1's `toBuffer()` and `_bn`, whose `equals` works against keys from either version), `toWeb3JsInstruction` uses those keys and a `Buffer` for its data, and `toWeb3JsKeypair`'s keypair works as a v1 `Signer`. So their output can be passed to v1 libraries such as `@solana/spl-token` 0.4 or v1's `SystemInstruction`. Messages and transactions from `toWeb3JsMessage` / `toWeb3JsTransaction` are still v3-typed (v1's message classes are nominal), though their keys are compatible.
- `createSignerFromWalletAdapter` accepts wallets typed against web3.js v1 or v3, such as `useWallet()` from `@solana/wallet-adapter-react`, without casts.
- With npm, an app that keeps web3.js v1 can end up with many nested copies of `@solana/errors` (v1 pulls in its 2.x line). Adding `"@solana/errors": "^8"` to the app's dependencies dedupes them.
- Umi's `PublicKey` type now carries the same structural brand as Kit's `Address` (still without depending on Kit), so Kit / web3.js v3 addresses such as `PublicKey.toBase58()` and `Keypair.address` can be passed, compared and used as map keys wherever Umi expects a `PublicKey`, and vice versa.
- `toWeb3JsKeypair` is now async, because web3.js v3 keypairs are WebCrypto-backed.
- `toWeb3JsTransactionConfig` / `fromWeb3JsTransactionConfig` use web3.js v3's `V1TransactionConfig` (`priorityFeeLamports` as a `bigint`), so priority fees above `Number.MAX_SAFE_INTEGER` now round-trip.
- `SerializableMessageV1` and `SerializableVersionedTransaction` are deprecated: web3.js v3 serializes V1 messages natively.
- `umi-eddsa-web3js` no longer depends on `@solana/web3.js`; it derives keys and PDAs with `@noble/curves` and `@noble/hashes`.
- `umi-rpc-web3js` keeps Umi's `RpcInterface` unchanged: bigints returned by web3.js v3 are converted back where Umi exposes numbers, and new connections still default to the `finalized` commitment.
- The Irys and Turbo uploaders keep using `@solana/web3.js` v1 internally, as their SDKs require, as a regular dependency instead of a peer.
- `umi.rpc.connection` is the raw web3.js v3 `Connection`, so calling it directly returns web3.js v3 types (bigint slots, lamports and block heights, readonly arrays). It is intentionally not wrapped, so it can still be passed to web3.js and Kit APIs. Prefer `umi.rpc` methods, which keep Umi's types. Apps on web3.js v1 that need a v1 `Connection` should create their own from `umi.rpc.getEndpoint()` (see the `umi-rpc-web3js` README).
