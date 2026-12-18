import {
  PublicKey as Web3JsPublicKey,
  TransactionInstruction as Web3JsTransactionInstruction,
} from '@solana/web3.js';
import BN from 'bn.js';
import { Buffer } from 'buffer';
import type { Web3JsPublicKeyLike } from './Web3JsLike';

/**
 * Node's `Buffer` type when the app has Node types (as every web3.js v1 app
 * does), otherwise `Uint8Array`. Lets the compat types below satisfy
 * web3.js v1's `Buffer`-typed fields without Umi requiring `@types/node`.
 */
export type Web3JsCompatBuffer = typeof globalThis extends {
  Buffer: { prototype: infer B };
}
  ? B
  : Uint8Array;

/**
 * A web3.js v3 `PublicKey` that also works where web3.js v1 expects its own
 * `PublicKey`, such as `@solana/spl-token` 0.4 or v1's `SystemInstruction`.
 *
 * It adds v1's `toBuffer()` and `_bn`, and its `equals` accepts keys from
 * either version. A v1 key's `equals` and `new PublicKey(...)` read `_bn`,
 * so they accept it too.
 */
export class Web3JsCompatPublicKey extends Web3JsPublicKey {
  private cachedBn: BN | undefined;

  /** The key as a big-endian `BN`, which web3.js v1 compares and copies. */
  get _bn(): BN {
    if (!this.cachedBn) {
      this.cachedBn = new BN(this.toBytes());
    }
    return this.cachedBn;
  }

  equals(publicKey: Web3JsPublicKeyLike): boolean {
    return this.toBase58() === publicKey.toBase58();
  }

  toBuffer(): Web3JsCompatBuffer {
    return Buffer.from(this.toBytes()) as unknown as Web3JsCompatBuffer;
  }

  encode(): Web3JsCompatBuffer {
    return Buffer.from(super.encode()) as unknown as Web3JsCompatBuffer;
  }
}

/** A web3.js v3 `TransactionInstruction` that web3.js v1 code also accepts. */
export type Web3JsCompatInstruction = Web3JsTransactionInstruction & {
  keys: Array<{
    pubkey: Web3JsCompatPublicKey;
    isSigner: boolean;
    isWritable: boolean;
  }>;
  programId: Web3JsCompatPublicKey;
  data: Web3JsCompatBuffer;
};
