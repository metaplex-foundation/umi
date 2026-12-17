import {
  EddsaInterface,
  Keypair,
  Pda,
  publicKey,
  PublicKey,
  publicKeyBytes,
  PublicKeyInput,
  SdkError,
} from '@metaplex-foundation/umi';
import { ed25519 } from '@noble/curves/ed25519';
import { sha256 } from '@noble/hashes/sha256';

const MAX_SEED_LENGTH = 32;
const PDA_MARKER = new TextEncoder().encode('ProgramDerivedAddress');

/**
 * Creates an EDDSA interface for Solana keys.
 *
 * Umi's `EddsaInterface` is synchronous, whereas `@solana/web3.js` v3
 * moved keypairs and PDA derivation to async WebCrypto APIs. This
 * implementation therefore uses `@noble/curves` and `@noble/hashes`
 * directly, following the same rules as `@solana/web3.js`.
 */
export function createWeb3JsEddsa(): EddsaInterface {
  const createKeypairFromSeed = (seed: Uint8Array): Keypair => {
    const secretKey = new Uint8Array(64);
    secretKey.set(seed.slice(0, 32));
    secretKey.set(ed25519.getPublicKey(secretKey.slice(0, 32)), 32);
    return { publicKey: publicKey(secretKey.slice(32)), secretKey };
  };

  const generateKeypair = (): Keypair =>
    createKeypairFromSeed(ed25519.utils.randomPrivateKey());

  const createKeypairFromSecretKey = (secretKey: Uint8Array): Keypair => {
    if (secretKey.length !== 64) {
      throw new SdkError('Invalid secret key: expected 64 bytes.');
    }
    const keypair = createKeypairFromSeed(secretKey.slice(0, 32));
    if (
      publicKeyBytes(keypair.publicKey).some((b, i) => b !== secretKey[32 + i])
    ) {
      throw new SdkError(
        'Invalid secret key: provided public key does not match.'
      );
    }
    return keypair;
  };

  const isOnCurveBytes = (bytes: Uint8Array): boolean => {
    try {
      ed25519.ExtendedPoint.fromHex(bytes);
      return true;
    } catch {
      return false;
    }
  };

  const isOnCurve = (input: PublicKeyInput): boolean =>
    isOnCurveBytes(publicKeyBytes(publicKey(input)));

  const createProgramAddress = (
    seeds: Uint8Array[],
    programId: Uint8Array
  ): Uint8Array | null => {
    const hash = sha256.create();
    seeds.forEach((seed) => {
      if (seed.length > MAX_SEED_LENGTH) {
        throw new SdkError('Max seed length exceeded.');
      }
      hash.update(seed);
    });
    hash.update(programId).update(PDA_MARKER);
    const address = hash.digest();
    return isOnCurveBytes(address) ? null : address;
  };

  const findPda = (programId: PublicKeyInput, seeds: Uint8Array[]): Pda => {
    const programIdBytes = publicKeyBytes(publicKey(programId));
    for (let bump = 255; bump >= 0; bump -= 1) {
      const address = createProgramAddress(
        [...seeds, new Uint8Array([bump])],
        programIdBytes
      );
      if (address) {
        return [publicKey(address), bump] as Pda;
      }
    }
    throw new SdkError('Unable to find a viable program address bump.');
  };

  const sign = (message: Uint8Array, keypair: Keypair): Uint8Array =>
    ed25519.sign(message, keypair.secretKey.slice(0, 32));

  const verify = (
    message: Uint8Array,
    signature: Uint8Array,
    publicKey: PublicKey
  ): boolean => ed25519.verify(signature, message, publicKeyBytes(publicKey));

  return {
    generateKeypair,
    createKeypairFromSecretKey,
    createKeypairFromSeed,
    isOnCurve,
    findPda,
    sign,
    verify,
  };
}
