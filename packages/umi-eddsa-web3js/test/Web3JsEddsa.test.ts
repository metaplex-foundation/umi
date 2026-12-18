import { isPublicKey, publicKey, utf8 } from '@metaplex-foundation/umi';
import {
  Keypair as Web3JsKeypair,
  PublicKey as Web3JsPublicKey,
} from '@solana/web3.js';
import test from 'ava';
import { createWeb3JsEddsa } from '../src';

test('it can create a new private key', async (t) => {
  // Given an EDDSA interface.
  const eddsa = createWeb3JsEddsa();

  // When we generate a new keypair.
  const keypair = eddsa.generateKeypair();

  // Then the public key is valid.
  t.true(isPublicKey(keypair.publicKey));
  t.true(eddsa.isOnCurve(keypair.publicKey));

  // And the secret key is valid.
  t.true(
    typeof keypair.secretKey === 'object' &&
      typeof keypair.secretKey.BYTES_PER_ELEMENT === 'number' &&
      typeof keypair.secretKey.length === 'number' &&
      keypair.secretKey.BYTES_PER_ELEMENT === 1 &&
      keypair.secretKey.length === 64
  );
});

test('it can sign and verify messages', async (t) => {
  // Given a keypair.
  const eddsa = createWeb3JsEddsa();
  const keypair = eddsa.generateKeypair();

  // When that keypair signs a message and then verifies it.
  const message = utf8.serialize('Hello world!');
  const signature = eddsa.sign(message, keypair);
  const verified = eddsa.verify(message, signature, keypair.publicKey);

  // Then we expect the signature to be valid.
  t.true(verified);
});

test('it derives keypairs exactly like @solana/web3.js', async (t) => {
  // Given a seed and the keypair web3.js derives from it.
  const eddsa = createWeb3JsEddsa();
  const seed = new Uint8Array(32).map((_, i) => i * 7);
  const web3JsKeypair = await Web3JsKeypair.fromSeed(seed);

  // When Umi derives a keypair from the same seed and secret key.
  const fromSeed = eddsa.createKeypairFromSeed(seed);
  const fromSecretKey = eddsa.createKeypairFromSecretKey(
    web3JsKeypair.secretKey
  );

  // Then both match the web3.js keypair.
  t.is<string, string>(fromSeed.publicKey, web3JsKeypair.publicKey.toBase58());
  t.deepEqual(fromSeed.secretKey, new Uint8Array(web3JsKeypair.secretKey));
  t.deepEqual(fromSecretKey, fromSeed);
});

test('it rejects a secret key whose public half does not match', (t) => {
  const eddsa = createWeb3JsEddsa();
  const { secretKey } = eddsa.generateKeypair();
  secretKey[63] ^= 1;
  t.throws(() => eddsa.createKeypairFromSecretKey(secretKey), {
    message: /does not match/,
  });
});

test('it finds the same PDAs as @solana/web3.js', async (t) => {
  // Given a program ID and a few sets of seeds.
  const eddsa = createWeb3JsEddsa();
  const programId = publicKey('BGUMAp9Gq7iTEuizy4pqaxsTyUCBK68MDfK752saRPUY');
  const seedSets = [
    [],
    [utf8.serialize('metadata')],
    [utf8.serialize('a'), new Uint8Array(32).fill(1)],
    [new Uint8Array(32).fill(255), new Uint8Array([0])],
  ];

  for (const seeds of seedSets) {
    // When Umi and web3.js both derive the PDA.
    const [pda, bump] = eddsa.findPda(programId, seeds);
    // eslint-disable-next-line no-await-in-loop
    const [web3JsPda, web3JsBump] = await Web3JsPublicKey.findProgramAddress(
      seeds,
      new Web3JsPublicKey(programId)
    );

    // Then they agree and the PDA is off the curve.
    t.is<string, string>(pda, web3JsPda.toBase58());
    t.is(bump, web3JsBump);
    t.false(eddsa.isOnCurve(pda));
  }
});

test('it rejects seeds longer than 32 bytes', (t) => {
  const eddsa = createWeb3JsEddsa();
  t.throws(
    () =>
      eddsa.findPda(publicKey('11111111111111111111111111111111'), [
        new Uint8Array(33),
      ]),
    { message: /Max seed length/ }
  );
});
