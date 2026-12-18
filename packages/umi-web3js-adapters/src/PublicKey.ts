import { PublicKey } from '@metaplex-foundation/umi';
import { Web3JsCompatPublicKey } from './compat';
import type { Web3JsPublicKeyLike } from './Web3JsLike';

export function fromWeb3JsPublicKey(publicKey: Web3JsPublicKeyLike): PublicKey {
  return publicKey.toBase58() as PublicKey;
}

/**
 * Converts a Umi public key into a `@solana/web3.js` v3 `PublicKey` that
 * web3.js v1 libraries also accept (see {@link Web3JsCompatPublicKey}).
 */
export function toWeb3JsPublicKey(publicKey: PublicKey): Web3JsCompatPublicKey {
  return new Web3JsCompatPublicKey(publicKey);
}
