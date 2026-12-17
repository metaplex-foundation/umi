/* eslint-disable import/no-extraneous-dependencies */

import * as v1 from '@solana/web3-v1';
import * as v3 from '@solana/web3.js';
import test from 'ava';
import {
  fromWeb3JsInstruction,
  fromWeb3JsKeypair,
  fromWeb3JsLegacyTransaction,
  fromWeb3JsMessage,
  fromWeb3JsPublicKey,
  fromWeb3JsTransaction,
  toWeb3JsTransaction,
} from '../src';

// Apps may keep web3.js v1 while Umi depends on v3. These tests pass v1
// objects to the adapters and check they give the same result as v3 ones.

const PAYER = 'GmaDrppBC7P5ARKV8g3djiwP89vz1jLK23V2GBjuAEGB';
const OTHER = 'Ay3hdNcMfAy4Aj3iVAAgrqSWx8B3m6Sbn8JWodKZgrby';
const PROGRAM = '11111111111111111111111111111111';
const BLOCKHASH = 'GeyAFFRY3WGpmam2hbgrKw4rbU2RKzfVLm5QLSeZwTZE';

const v1Instruction = () =>
  new v1.TransactionInstruction({
    programId: new v1.PublicKey(PROGRAM),
    keys: [
      { pubkey: new v1.PublicKey(PAYER), isSigner: true, isWritable: true },
      { pubkey: new v1.PublicKey(OTHER), isSigner: false, isWritable: true },
    ],
    data: Buffer.from([2, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]),
  });

const v3Instruction = () =>
  new v3.TransactionInstruction({
    programId: new v3.PublicKey(PROGRAM),
    keys: [
      { pubkey: new v3.PublicKey(PAYER), isSigner: true, isWritable: true },
      { pubkey: new v3.PublicKey(OTHER), isSigner: false, isWritable: true },
    ],
    data: Buffer.from([2, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]),
  });

const v1Message = (version: 'legacy' | 0) => {
  const message = new v1.TransactionMessage({
    payerKey: new v1.PublicKey(PAYER),
    recentBlockhash: BLOCKHASH,
    instructions: [v1Instruction()],
  });
  return version === 'legacy'
    ? message.compileToLegacyMessage()
    : message.compileToV0Message();
};

const v3Message = (version: 'legacy' | 0) => {
  const message = new v3.TransactionMessage({
    payerKey: new v3.PublicKey(PAYER),
    recentBlockhash: BLOCKHASH as v3.Blockhash,
    instructions: [v3Instruction()],
  });
  return version === 'legacy'
    ? message.compileToLegacyMessage()
    : message.compileToV0Message();
};

test('it accepts web3.js v1 public keys and keypairs', (t) => {
  t.is<string, string>(fromWeb3JsPublicKey(new v1.PublicKey(PAYER)), PAYER);

  const keypair = v1.Keypair.generate();
  const umiKeypair = fromWeb3JsKeypair(keypair);
  t.is<string, string>(umiKeypair.publicKey, keypair.publicKey.toBase58());
  t.deepEqual(umiKeypair.secretKey, new Uint8Array(keypair.secretKey));
});

test('it accepts web3.js v1 instructions', (t) => {
  const fromV1 = fromWeb3JsInstruction(v1Instruction());
  const fromV3 = fromWeb3JsInstruction(v3Instruction());
  t.deepEqual(fromV1, fromV3);
});

test('it accepts web3.js v1 legacy and V0 messages and transactions', (t) => {
  for (const version of ['legacy', 0] as const) {
    const fromV1 = v1Message(version);
    const fromV3 = v3Message(version);

    const umiMessage = fromWeb3JsMessage(fromV1);
    t.deepEqual(umiMessage, fromWeb3JsMessage(fromV3));
    t.is(umiMessage.version, version);

    const umiTransaction = fromWeb3JsTransaction(
      new v1.VersionedTransaction(fromV1)
    );
    t.deepEqual(
      umiTransaction,
      fromWeb3JsTransaction(new v3.VersionedTransaction(fromV3))
    );

    // Umi's v3 output is wire-compatible with v1.
    const backToV1 = v1.VersionedTransaction.deserialize(
      toWeb3JsTransaction(umiTransaction).serialize()
    );
    t.deepEqual(
      backToV1.serialize(),
      new v1.VersionedTransaction(fromV1).serialize()
    );
  }
});

test('it accepts web3.js v1 legacy transactions', (t) => {
  const legacy = new v1.Transaction({
    feePayer: new v1.PublicKey(PAYER),
    recentBlockhash: BLOCKHASH,
  }).add(v1Instruction());

  const transaction = fromWeb3JsLegacyTransaction(legacy);
  t.is(transaction.message.version, 'legacy');
  t.is<string, string>(transaction.message.accounts[0], PAYER);
  t.is(transaction.signatures.length, 1);
});

test('it matches v3 for web3.js v1 legacy transactions', (t) => {
  const fromV1 = fromWeb3JsLegacyTransaction(
    new v1.Transaction({
      feePayer: new v1.PublicKey(PAYER),
      recentBlockhash: BLOCKHASH,
    }).add(v1Instruction())
  );
  const fromV3 = fromWeb3JsLegacyTransaction(
    new v3.Transaction({
      feePayer: new v3.PublicKey(PAYER),
      recentBlockhash: BLOCKHASH as v3.Blockhash,
    }).add(v3Instruction())
  );
  t.deepEqual(fromV1, fromV3);
});
