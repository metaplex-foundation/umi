/* eslint-disable import/no-extraneous-dependencies */
import {
  createBaseUmi,
  generateSigner,
  publicKey,
  signTransaction,
  Umi,
} from '@metaplex-foundation/umi';
import { web3JsEddsa } from '@metaplex-foundation/umi-eddsa-web3js';
import { web3JsTransactionFactory } from '@metaplex-foundation/umi-transaction-factory-web3js';
import { PublicKey, Transaction, VersionedTransaction } from '@solana/web3-v1';
import test from 'ava';
import { createSignerFromWalletAdapter } from '../src';

// The shape of `useWallet()` from `@solana/wallet-adapter-react`, which is
// typed against web3.js v1.
type V1WalletContextState = {
  publicKey: PublicKey | null;
  signTransaction:
    | (<T extends Transaction | VersionedTransaction>(
        transaction: T
      ) => Promise<T>)
    | undefined;
  signAllTransactions:
    | (<T extends Transaction | VersionedTransaction>(
        transactions: T[]
      ) => Promise<T[]>)
    | undefined;
  signMessage: ((message: Uint8Array) => Promise<Uint8Array>) | undefined;
};

const createUmi = (): Umi =>
  createBaseUmi().use(web3JsEddsa()).use(web3JsTransactionFactory());

/**
 * A wallet that does what `StandardWalletAdapter` from
 * `@solana/wallet-adapter-base` does with web3.js v1: it serializes the
 * transaction it is given synchronously, sends the bytes to a wallet-standard
 * `solana:signTransaction` feature, and deserializes the signed bytes with
 * its own (v1) `VersionedTransaction`.
 */
const createV1Wallet = (
  umi: Umi,
  signer: ReturnType<typeof generateSigner>
): V1WalletContextState => {
  // The wallet-standard feature, which only sees bytes. Real wallets parse
  // them with their own code, so this one uses Umi rather than web3.js v1
  // (which cannot serialize V1 messages).
  const signTransactionFeature = async (bytes: Uint8Array) => {
    const parsed = umi.transactions.deserialize(bytes);
    const signed = await signTransaction(parsed, [signer]);
    return umi.transactions.serialize(signed);
  };

  const isVersionedTransaction = (
    transaction: Transaction | VersionedTransaction
  ): transaction is VersionedTransaction => 'version' in transaction;

  const signV1 = async <T extends Transaction | VersionedTransaction>(
    transaction: T
  ): Promise<T> => {
    if (!isVersionedTransaction(transaction)) {
      throw new Error('This test only covers versioned transactions');
    }
    // Synchronous, like the adapter: a Promise here would break it.
    const bytes = transaction.serialize();
    if (!(bytes instanceof Uint8Array)) {
      throw new Error('serialize() did not return bytes synchronously');
    }
    return VersionedTransaction.deserialize(
      await signTransactionFeature(bytes)
    ) as T;
  };

  return {
    publicKey: new PublicKey(signer.publicKey),
    signTransaction: signV1,
    signAllTransactions: (transactions) =>
      Promise.all(transactions.map(signV1)),
    signMessage: async (message) => umi.eddsa.sign(message, signer),
  };
};

for (const version of ['legacy', 0, 1] as const) {
  test(`a web3.js v1 wallet adapter signs ${version} transactions`, async (t) => {
    // Given a v1 wallet, passed straight to Umi with no casts.
    const umi = createUmi();
    const payer = generateSigner(umi);
    const other = generateSigner(umi);
    const signer = createSignerFromWalletAdapter(createV1Wallet(umi, payer));
    t.is(signer.publicKey, payer.publicKey);

    // And a transaction that needs the wallet and a second signer.
    const transaction = umi.transactions.create({
      version,
      payer: payer.publicKey,
      blockhash: 'GeyAFFRY3WGpmam2hbgrKw4rbU2RKzfVLm5QLSeZwTZE',
      instructions: [
        {
          programId: publicKey('11111111111111111111111111111111'),
          keys: [
            { pubkey: payer.publicKey, isSigner: true, isWritable: true },
            { pubkey: other.publicKey, isSigner: true, isWritable: false },
          ],
          data: new Uint8Array([1, 2, 3]),
        },
      ],
    });

    // When the wallet and Umi both sign it.
    const walletSigned = await signer.signTransaction(transaction);
    const fullySigned = await signTransaction(walletSigned, [other]);

    // Then the message is unchanged and both signatures verify.
    t.deepEqual(walletSigned.message, transaction.message);
    t.deepEqual(walletSigned.serializedMessage, transaction.serializedMessage);
    [payer, other].forEach((s, i) =>
      t.true(
        umi.eddsa.verify(
          fullySigned.serializedMessage,
          fullySigned.signatures[i],
          s.publicKey
        )
      )
    );
    t.deepEqual(await signer.signAllTransactions([transaction]), [
      walletSigned,
    ]);
    t.deepEqual(
      await signer.signMessage(new Uint8Array([1])),
      umi.eddsa.sign(new Uint8Array([1]), payer)
    );
  });
}
