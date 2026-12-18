/* eslint-disable import/no-extraneous-dependencies */

import { publicKey } from '@metaplex-foundation/umi';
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
  toWeb3JsInstruction,
  toWeb3JsKeypair,
  toWeb3JsPublicKey,
  toWeb3JsTransaction,
  Web3JsCompatPublicKey,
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

// The other direction: what toWeb3Js* returns goes into web3.js v1 code.

test('toWeb3JsPublicKey returns keys that web3.js v1 accepts', (t) => {
  const key = toWeb3JsPublicKey(publicKey(PAYER));
  const v1Key = new v1.PublicKey(PAYER);

  // Typed as a v1 key without casts.
  const asV1: v1.PublicKey = key;
  t.truthy(asV1);

  // Equality works both ways, and against v3 keys.
  t.true(key.equals(v1Key));
  t.true(v1Key.equals(key));
  t.false(v1Key.equals(toWeb3JsPublicKey(publicKey(OTHER))));
  t.true(key.equals(new v3.PublicKey(PAYER)));

  // v1 can copy it and read its bytes.
  t.is(new v1.PublicKey(key).toBase58(), PAYER);
  t.deepEqual(key.toBuffer(), v1Key.toBuffer());
  t.true(Buffer.isBuffer(key.toBuffer()));
  t.deepEqual(new Uint8Array(key.encode()), new Uint8Array(v1Key.encode()));

  // What spl-token's getAssociatedTokenAddressSync does with the owner/mint.
  const tokenProgram = toWeb3JsPublicKey(
    publicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
  );
  const ataProgram = new v1.PublicKey(
    'ATokenGPvbdGVxr1b2hdZsJbhoGs5b5PmGcU3u6K4n6'
  );
  t.true(v1.PublicKey.isOnCurve(key.toBuffer()));
  const [ata] = v1.PublicKey.findProgramAddressSync(
    [key.toBuffer(), tokenProgram.toBuffer(), key.toBuffer()],
    ataProgram
  );
  const [expected] = v1.PublicKey.findProgramAddressSync(
    [v1Key.toBuffer(), tokenProgram.toBuffer(), v1Key.toBuffer()],
    ataProgram
  );
  t.true(ata.equals(expected));

  // It is still a v3 key for v3 APIs.
  t.true(key instanceof v3.PublicKey);
});

test('toWeb3JsInstruction returns instructions that web3.js v1 decodes', (t) => {
  const from = publicKey(PAYER);
  const to = publicKey(OTHER);
  const umiInstruction = fromWeb3JsInstruction(
    v1.SystemProgram.transfer({
      fromPubkey: new v1.PublicKey(from),
      toPubkey: new v1.PublicKey(to),
      lamports: 42,
    })
  );
  const instruction = toWeb3JsInstruction(umiInstruction);

  // Typed as a v1 instruction without casts.
  const asV1: v1.TransactionInstruction = instruction;

  // v1's SystemInstruction checks the program id with equals() and decodes.
  t.is(v1.SystemInstruction.decodeInstructionType(asV1), 'Transfer');
  const decoded = v1.SystemInstruction.decodeTransfer(asV1);
  t.is(decoded.fromPubkey.toBase58(), PAYER);
  t.is(decoded.toPubkey.toBase58(), OTHER);
  t.is(Number(decoded.lamports), 42);

  // And a v1 transaction can hold and compile it.
  const legacy = new v1.Transaction({
    feePayer: new v1.PublicKey(PAYER),
    recentBlockhash: BLOCKHASH,
  }).add(asV1);
  t.is(legacy.compileMessage().accountKeys.length, 3);
});

test('toWeb3JsKeypair returns keypairs that work as web3.js v1 signers', async (t) => {
  const v1Keypair = v1.Keypair.generate();
  const keypair = await toWeb3JsKeypair(fromWeb3JsKeypair(v1Keypair));

  const signer: v1.Signer = keypair;
  t.true(signer.publicKey.equals(v1Keypair.publicKey));
  t.true(v1Keypair.publicKey.equals(signer.publicKey));
  t.deepEqual(
    new Uint8Array(signer.secretKey),
    new Uint8Array(v1Keypair.secretKey)
  );
  t.true(keypair instanceof v3.Keypair);
  t.is<string, string>(keypair.address, v1Keypair.publicKey.toBase58());

  // v1 can sign a transaction with it.
  const transaction = new v1.Transaction({
    feePayer: v1Keypair.publicKey,
    recentBlockhash: BLOCKHASH,
  }).add(
    v1.SystemProgram.transfer({
      fromPubkey: v1Keypair.publicKey,
      toPubkey: new v1.PublicKey(OTHER),
      lamports: 1,
    })
  );
  transaction.sign(signer);
  t.true(transaction.verifySignatures());
});

test('Web3JsCompatPublicKey decodes strings like web3.js and rejects bad input', (t) => {
  const keys = [
    PAYER,
    OTHER,
    PROGRAM,
    'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
    v1.Keypair.generate().publicKey.toBase58(),
  ];
  for (const key of keys) {
    const compat = toWeb3JsPublicKey(publicKey(key));
    t.deepEqual(compat.toBytes(), new v3.PublicKey(key).toBytes());
    t.true(compat.equals(new v3.PublicKey(key)));
    t.true(compat.equals(new v1.PublicKey(key)));
    t.true(compat.equals({ toBase58: () => key }));
    t.false(compat.equals(new v1.PublicKey(key === OTHER ? PAYER : OTHER)));
    t.false(compat.equals(new v3.PublicKey(key === OTHER ? PAYER : OTHER)));
  }
  t.throws(() => new Web3JsCompatPublicKey('not-base58!'));
  t.throws(() => new Web3JsCompatPublicKey('1111'));
  t.true(
    new Web3JsCompatPublicKey(new Uint8Array(32)).equals(
      new v1.PublicKey(PROGRAM)
    )
  );
});
