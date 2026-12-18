import {
  base58,
  getTransactionV1MessageSerializer,
  Transaction,
} from '@metaplex-foundation/umi';
import {
  SIGNATURE_LENGTH_IN_BYTES,
  Transaction as Web3JsLegacyTransaction,
  Message as Web3JsMessage,
  VersionedTransaction as Web3JsTransaction,
} from '@solana/web3.js';
import { fromWeb3JsMessage, toWeb3JsMessage } from './TransactionMessage';
import type {
  Web3JsLegacyTransactionLike,
  Web3JsVersionedTransactionLike,
} from './Web3JsLike';

/**
 * @deprecated `@solana/web3.js` v3 serializes V1 transactions natively,
 * so this subclass no longer overrides anything. Use `VersionedTransaction`
 * from `@solana/web3.js` instead. Kept for backwards compatibility.
 */
export class SerializableVersionedTransaction extends Web3JsTransaction {}

export function fromWeb3JsTransaction(
  web3JsTransaction: Web3JsVersionedTransactionLike
): Transaction {
  const message = fromWeb3JsMessage(web3JsTransaction.message);
  return {
    message,
    // web3.js v1 cannot serialize V1 messages, so Umi does it.
    serializedMessage:
      message.version === 1
        ? getTransactionV1MessageSerializer().serialize(message)
        : new Uint8Array(web3JsTransaction.message.serialize()),
    signatures: web3JsTransaction.signatures.map(
      (signature) => new Uint8Array(signature)
    ),
  };
}

export function toWeb3JsTransaction(
  transaction: Transaction
): Web3JsTransaction {
  return new SerializableVersionedTransaction(
    toWeb3JsMessage(transaction.message),
    transaction.signatures
  );
}

export function fromWeb3JsLegacyTransaction(
  web3JsLegacyTransaction: Web3JsLegacyTransactionLike
): Transaction {
  const web3JsMessage = web3JsLegacyTransaction.compileMessage();
  const web3JsLegacySignatures = web3JsLegacyTransaction.signatures.reduce(
    (all, one) => {
      all[one.publicKey.toBase58()] = one.signature
        ? new Uint8Array(one.signature)
        : null;
      return all;
    },
    {} as Record<string, Uint8Array | null>
  );

  const signatures = [];
  for (let i = 0; i < web3JsMessage.header.numRequiredSignatures; i += 1) {
    const pubkey = web3JsMessage.staticAccountKeys[i].toBase58();
    const signature = web3JsLegacySignatures[pubkey] ?? null;
    signatures.push(signature ?? new Uint8Array(SIGNATURE_LENGTH_IN_BYTES));
  }

  return {
    message: fromWeb3JsMessage(web3JsMessage),
    serializedMessage: new Uint8Array(web3JsMessage.serialize()),
    signatures,
  };
}

export function toWeb3JsLegacyTransaction(
  transaction: Transaction
): Web3JsLegacyTransaction {
  const web3JsTransaction = toWeb3JsTransaction({
    ...transaction,
    message: { ...transaction.message, version: 'legacy' },
  });
  return Web3JsLegacyTransaction.populate(
    web3JsTransaction.message as Web3JsMessage,
    web3JsTransaction.signatures.map(
      (signature) => base58.deserialize(signature)[0]
    )
  );
}
