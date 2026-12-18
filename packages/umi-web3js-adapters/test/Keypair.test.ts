import { Keypair as Web3JsKeypair } from '@solana/web3.js';
import test from 'ava';
import { fromWeb3JsKeypair, toWeb3JsKeypair } from '../src';

test('it round-trips keypairs between Umi and web3.js', async (t) => {
  // Given a web3.js keypair.
  const web3JsKeypair = await Web3JsKeypair.generate();

  // When we convert it to Umi and back.
  const keypair = fromWeb3JsKeypair(web3JsKeypair);
  const roundTripped = await toWeb3JsKeypair(keypair);

  // Then we get the same keys.
  t.is<string, string>(keypair.publicKey, web3JsKeypair.publicKey.toBase58());
  t.true(roundTripped.publicKey.equals(web3JsKeypair.publicKey));
  t.deepEqual(roundTripped.secretKey, web3JsKeypair.secretKey);
});
