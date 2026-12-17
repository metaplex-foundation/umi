import { Keypair } from '@metaplex-foundation/umi';
import { Keypair as Web3JsKeypair } from '@solana/web3.js';
import { fromWeb3JsPublicKey } from './PublicKey';

export function fromWeb3JsKeypair(keypair: Web3JsKeypair): Keypair {
  return {
    publicKey: fromWeb3JsPublicKey(keypair.publicKey),
    secretKey: keypair.secretKey,
  };
}

/**
 * Converts a Umi keypair into a `@solana/web3.js` keypair.
 *
 * This is async because `@solana/web3.js` v3 keypairs are backed by
 * WebCrypto keys, which can only be imported asynchronously.
 */
export function toWeb3JsKeypair(keypair: Keypair): Promise<Web3JsKeypair> {
  return Web3JsKeypair.fromSecretKey(keypair.secretKey);
}
