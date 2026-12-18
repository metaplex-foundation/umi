import type { PublicKey, Signer, Transaction } from '@metaplex-foundation/umi';
import {
  fromWeb3JsPublicKey,
  fromWeb3JsTransaction,
  toWeb3JsTransaction,
  type Web3JsPublicKeyLike,
  type Web3JsVersionedTransaction,
  type Web3JsVersionedTransactionLike,
} from '@metaplex-foundation/umi-web3js-adapters';
import {
  OperationNotSupportedByWalletAdapterError,
  UninitializedWalletAdapterError,
} from './errors';

/**
 * The parts of a wallet adapter that Umi uses.
 *
 * This is structural so that wallets built on web3.js v1 (such as
 * `@solana/wallet-adapter-react`'s `useWallet()`) or on web3.js v3 can both
 * be passed in. Umi hands the wallet a web3.js v3 `VersionedTransaction`,
 * whose `serialize()` is synchronous and wire-compatible with v1, and reads
 * back whatever `VersionedTransaction` the wallet returns by its shape.
 */
export type WalletAdapter = {
  publicKey: Web3JsPublicKeyLike | null;
  signMessage?: (message: Uint8Array) => Promise<Uint8Array>;
  // `never` parameters let any wallet's generic signature be assigned here.
  signTransaction?: (
    transaction: never
  ) => Promise<Web3JsVersionedTransactionLike>;
  signAllTransactions?: (
    transactions: never[]
  ) => Promise<Web3JsVersionedTransactionLike[]>;
};

type SignTransaction = (
  transaction: Web3JsVersionedTransaction
) => Promise<Web3JsVersionedTransactionLike>;
type SignAllTransactions = (
  transactions: Web3JsVersionedTransaction[]
) => Promise<Web3JsVersionedTransactionLike[]>;

export const createSignerFromWalletAdapter = (
  walletAdapter: WalletAdapter
): Signer => ({
  get publicKey(): PublicKey {
    if (!walletAdapter.publicKey) {
      throw new UninitializedWalletAdapterError();
    }

    return fromWeb3JsPublicKey(walletAdapter.publicKey);
  },

  async signMessage(message: Uint8Array): Promise<Uint8Array> {
    if (walletAdapter.signMessage === undefined) {
      throw new OperationNotSupportedByWalletAdapterError('signMessage');
    }

    return walletAdapter.signMessage(message);
  },

  async signTransaction(transaction: Transaction): Promise<Transaction> {
    if (walletAdapter.signTransaction === undefined) {
      throw new OperationNotSupportedByWalletAdapterError('signTransaction');
    }

    const signTransaction = walletAdapter.signTransaction as SignTransaction;
    return fromWeb3JsTransaction(
      await signTransaction(toWeb3JsTransaction(transaction))
    );
  },

  async signAllTransactions(
    transactions: Transaction[]
  ): Promise<Transaction[]> {
    if (walletAdapter.signAllTransactions === undefined) {
      throw new OperationNotSupportedByWalletAdapterError(
        'signAllTransactions'
      );
    }

    const signAllTransactions =
      walletAdapter.signAllTransactions as SignAllTransactions;
    const signedTransactions = await signAllTransactions(
      transactions.map(toWeb3JsTransaction)
    );

    return signedTransactions.map(fromWeb3JsTransaction);
  },
});
