import {
  getTransactionV1MessageSerializer,
  getTransactionV1Serializer,
  lamports,
  publicKey,
  Transaction,
  TransactionMessage,
} from '@metaplex-foundation/umi';
import {
  Blockhash,
  MessageV1,
  PublicKey as Web3JsPublicKey,
  VersionedTransaction,
} from '@solana/web3.js';
import test from 'ava';
import {
  fromWeb3JsMessage,
  fromWeb3JsTransaction,
  fromWeb3JsTransactionConfig,
  SerializableMessageV1,
  toWeb3JsMessage,
  toWeb3JsTransaction,
  toWeb3JsTransactionConfig,
} from '../src';

const V1_WEB3JS_MESSAGE = new MessageV1({
  header: {
    numRequiredSignatures: 1,
    numReadonlySignedAccounts: 0,
    numReadonlyUnsignedAccounts: 1,
  },
  staticAccountKeys: [
    new Web3JsPublicKey('GmaDrppBC7P5ARKV8g3djiwP89vz1jLK23V2GBjuAEGB'),
    new Web3JsPublicKey('11111111111111111111111111111111'),
  ],
  recentBlockhash: 'GeyAFFRY3WGpmam2hbgrKw4rbU2RKzfVLm5QLSeZwTZE' as Blockhash,
  compiledInstructions: [
    { programIdIndex: 1, accountKeyIndexes: [0], data: new Uint8Array([1, 2]) },
  ],
  transactionConfig: {
    computeUnitLimit: 30_000,
    priorityFeeLamports: BigInt(5_000),
  },
});

const V1_MESSAGE: TransactionMessage = {
  version: 1,
  header: {
    numRequiredSignatures: 1,
    numReadonlySignedAccounts: 0,
    numReadonlyUnsignedAccounts: 1,
  },
  accounts: [
    publicKey('GmaDrppBC7P5ARKV8g3djiwP89vz1jLK23V2GBjuAEGB'),
    publicKey('11111111111111111111111111111111'),
  ],
  blockhash: 'GeyAFFRY3WGpmam2hbgrKw4rbU2RKzfVLm5QLSeZwTZE',
  instructions: [
    { programIndex: 1, accountIndexes: [0], data: new Uint8Array([1, 2]) },
  ],
  addressLookupTables: [],
  transactionConfig: { priorityFee: lamports(5_000), computeUnitLimit: 30_000 },
};

const V1_TRANSACTION: Transaction = {
  message: V1_MESSAGE,
  serializedMessage: getTransactionV1MessageSerializer().serialize(V1_MESSAGE),
  signatures: [new Uint8Array(64).fill(7)],
};

test('it can convert a V1 message from web3.js', (t) => {
  t.deepEqual(fromWeb3JsMessage(V1_WEB3JS_MESSAGE), V1_MESSAGE);
});

test('it can convert a V1 message to a web3.js message that serializes like Umi', (t) => {
  const web3JsMessage = toWeb3JsMessage(V1_MESSAGE);
  t.true(web3JsMessage instanceof SerializableMessageV1);
  t.deepEqual(fromWeb3JsMessage(web3JsMessage), V1_MESSAGE);
  t.deepEqual(web3JsMessage.serialize(), V1_TRANSACTION.serializedMessage);
});

test('it can convert a V1 transaction to a web3.js transaction that serializes like Umi', (t) => {
  const web3JsTransaction = toWeb3JsTransaction(V1_TRANSACTION);
  t.is(web3JsTransaction.message.version, 1);
  t.deepEqual(
    web3JsTransaction.serialize(),
    getTransactionV1Serializer().serialize(V1_TRANSACTION)
  );
});

test('it can convert a V1 transaction parsed by web3.js', (t) => {
  const serialized = getTransactionV1Serializer().serialize(V1_TRANSACTION);
  const web3JsTransaction = VersionedTransaction.deserialize(serialized);
  t.deepEqual(fromWeb3JsTransaction(web3JsTransaction), V1_TRANSACTION);
});

test('it round-trips a priority fee above Number.MAX_SAFE_INTEGER', (t) => {
  // web3.js v3 models the priority fee as a bigint, so nothing is lost.
  const config = { priorityFee: lamports(BigInt(2) ** BigInt(60)) };
  t.deepEqual(
    fromWeb3JsTransactionConfig(toWeb3JsTransactionConfig(config)),
    config
  );
});

test('it serializes V1 messages exactly like Umi does', (t) => {
  const message = { ...V1_MESSAGE, transactionConfig: {} };
  t.deepEqual(
    toWeb3JsMessage(message).serialize(),
    getTransactionV1MessageSerializer().serialize(message)
  );
});

test('it converts every transaction config field in both directions', (t) => {
  const config = {
    priorityFee: lamports(5_000),
    computeUnitLimit: 30_000,
    loadedAccountsDataSizeLimit: 1024 * 1024,
    heapSize: 65_536,
  };
  const web3JsConfig = toWeb3JsTransactionConfig(config);
  t.deepEqual(web3JsConfig, {
    priorityFeeLamports: BigInt(5_000),
    computeUnitLimit: 30_000,
    loadedAccountsDataSizeLimit: 1024 * 1024,
    heapSize: 65_536,
  });
  t.deepEqual(fromWeb3JsTransactionConfig(web3JsConfig), config);
});

test('it converts empty and zero configs without inventing values', (t) => {
  t.deepEqual(toWeb3JsTransactionConfig(undefined), {});
  t.deepEqual(fromWeb3JsTransactionConfig(undefined), {});
  t.deepEqual(fromWeb3JsTransactionConfig({}), {});
  t.deepEqual(
    fromWeb3JsTransactionConfig(
      toWeb3JsTransactionConfig({ priorityFee: lamports(0) })
    ),
    { priorityFee: lamports(0) }
  );
});
