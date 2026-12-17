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

- The web3.js-backed packages now require `@solana/web3.js` `^3.2.1` as a peer dependency.
- Umi's `PublicKey` type now carries the same structural brand as Kit's `Address` (still without depending on Kit), so Kit / web3.js v3 addresses such as `PublicKey.toBase58()` and `Keypair.address` can be passed, compared and used as map keys wherever Umi expects a `PublicKey`, and vice versa.
- `toWeb3JsKeypair` is now async, because web3.js v3 keypairs are WebCrypto-backed.
- `toWeb3JsTransactionConfig` / `fromWeb3JsTransactionConfig` use web3.js v3's `V1TransactionConfig` (`priorityFeeLamports` as a `bigint`), so priority fees above `Number.MAX_SAFE_INTEGER` now round-trip.
- `SerializableMessageV1` and `SerializableVersionedTransaction` are deprecated: web3.js v3 serializes V1 messages natively.
- `umi-eddsa-web3js` no longer depends on `@solana/web3.js`; it derives keys and PDAs with `@noble/curves` and `@noble/hashes`.
- `umi-rpc-web3js` keeps Umi's `RpcInterface` unchanged: bigints returned by web3.js v3 are converted back where Umi exposes numbers, and new connections still default to the `finalized` commitment.
- The Irys and Turbo uploaders keep using `@solana/web3.js` v1 internally, as their SDKs require, as a regular dependency instead of a peer.
- `umi.rpc.connection` is the raw web3.js v3 `Connection`, so calling it directly returns web3.js v3 types (bigint slots, lamports and block heights, readonly arrays). It is intentionally not wrapped, so it can still be passed to web3.js and Kit APIs. Prefer `umi.rpc` methods, which keep Umi's types.
