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

const BASE58_ALPHABET =
  '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const BASE58_MAP = new Uint8Array(128).fill(255);
for (let i = 0; i < BASE58_ALPHABET.length; i += 1) {
  BASE58_MAP[BASE58_ALPHABET.charCodeAt(i)] = i;
}

/**
 * Decodes a base58 string into bytes (the base-x algorithm, as in `bs58`).
 * web3.js v3's string constructor is ~10x slower than v1's, and Umi keys are
 * base58 strings, so the compat key is built from bytes decoded here.
 * Returns `null` for invalid characters.
 */
/* eslint-disable no-bitwise */
function decodeBase58(value: string): Uint8Array | null {
  let zeros = 0;
  while (zeros < value.length && value[zeros] === '1') zeros += 1;
  const size = Math.ceil(((value.length - zeros) * 733) / 1000) + 1;
  const bytes = new Uint8Array(size);
  let length = 0;
  for (let i = zeros; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    let carry = code < 128 ? BASE58_MAP[code] : 255;
    if (carry === 255) return null;
    let j = 0;
    for (let k = size - 1; (carry !== 0 || j < length) && k >= 0; k -= 1) {
      carry += 58 * bytes[k];
      bytes[k] = carry & 0xff;
      carry >>= 8;
      j += 1;
    }
    length = j;
  }
  const result = new Uint8Array(zeros + length);
  result.set(bytes.subarray(size - length), zeros);
  return result;
}
/* eslint-enable no-bitwise */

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

  constructor(value: ConstructorParameters<typeof Web3JsPublicKey>[0]) {
    // Decode strings here: much faster than web3.js v3's string path.
    // Invalid input falls through so web3.js throws its usual error.
    const bytes =
      typeof value === 'string' && value.length <= 44
        ? decodeBase58(value)
        : null;
    super(bytes && bytes.length === 32 ? bytes : value);
  }

  /** The key as a big-endian `BN`, which web3.js v1 compares and copies. */
  get _bn(): BN {
    if (!this.cachedBn) {
      this.cachedBn = new BN(this.toBytes());
    }
    return this.cachedBn;
  }

  equals(publicKey: Web3JsPublicKeyLike): boolean {
    if ((this as unknown) === publicKey) return true;
    // web3.js v1 message compilation calls this O(n^2) times, so compare
    // raw bytes or BNs rather than base58 strings.
    const other = publicKey as {
      _publicKeyBytes?: Uint8Array;
      _bn?: BN;
    };
    if (other._publicKeyBytes) {
      // A web3.js v3 key (or another compat key).
      const left = (this as unknown as { _publicKeyBytes: Uint8Array })
        ._publicKeyBytes;
      const right = other._publicKeyBytes;
      if (left.length !== right.length) return false;
      for (let i = 0; i < left.length; i += 1) {
        if (left[i] !== right[i]) return false;
      }
      return true;
    }
    if (other._bn) {
      // A web3.js v1 key: compare BNs as v1 itself does.
      return this._bn.eq(other._bn);
    }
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
