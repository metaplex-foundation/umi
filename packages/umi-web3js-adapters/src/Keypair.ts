import { Keypair } from '@metaplex-foundation/umi';
import { Keypair as Web3JsKeypair } from '@solana/web3.js';
import { Web3JsCompatPublicKey } from './compat';
import { fromWeb3JsPublicKey } from './PublicKey';
import type { Web3JsKeypairLike } from './Web3JsLike';

export function fromWeb3JsKeypair(keypair: Web3JsKeypairLike): Keypair {
  return {
    publicKey: fromWeb3JsPublicKey(keypair.publicKey),
    secretKey: new Uint8Array(keypair.secretKey),
  };
}

/** A web3.js v3 `Keypair` whose `publicKey` web3.js v1 code also accepts. */
export type Web3JsCompatKeypair = Web3JsKeypair & {
  readonly publicKey: Web3JsCompatPublicKey;
};

/**
 * Converts a Umi keypair into a `@solana/web3.js` keypair.
 *
 * This is async because `@solana/web3.js` v3 keypairs are backed by
 * WebCrypto keys, which can only be imported asynchronously. Its `publicKey`
 * is a {@link Web3JsCompatPublicKey}, so the keypair can also be used as a
 * web3.js v1 `Signer` (`{ publicKey, secretKey }`).
 */
export async function toWeb3JsKeypair(
  keypair: Keypair
): Promise<Web3JsCompatKeypair> {
  const web3JsKeypair = await Web3JsKeypair.fromSecretKey(keypair.secretKey);
  const publicKey = new Web3JsCompatPublicKey(
    web3JsKeypair.publicKey.toBytes()
  );
  Object.defineProperty(web3JsKeypair, 'publicKey', {
    get: () => publicKey,
    enumerable: true,
  });
  return web3JsKeypair as Web3JsCompatKeypair;
}
