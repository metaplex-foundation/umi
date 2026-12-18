import { PublicKey, publicKey } from '@metaplex-foundation/umi';
import { Keypair, PublicKey as Web3JsPublicKey } from '@solana/web3.js';
import test from 'ava';
import { fromWeb3JsPublicKey, toWeb3JsPublicKey } from '../src';

const takesUmiPublicKey = (key: PublicKey): PublicKey => key;
const takesKitAddress = (key: ReturnType<Web3JsPublicKey['toBase58']>) => key;

test('Umi public keys and Kit addresses are interchangeable', async (t) => {
  // Given a web3.js v3 public key, whose toBase58() returns a Kit Address.
  const web3JsKey = new Web3JsPublicKey(
    '4HM9LW2rm3SR2ZdBiFK3D21ENmQWpqEJEhx1nfgcC3r9'
  );
  const address = web3JsKey.toBase58();
  const umiKey = publicKey('4HM9LW2rm3SR2ZdBiFK3D21ENmQWpqEJEhx1nfgcC3r9');

  // Then a Kit Address can be used as a Umi PublicKey and vice versa.
  t.is(takesUmiPublicKey(address), umiKey);
  t.is(takesKitAddress(umiKey), address);
  t.true(umiKey === address);
  t.true(new Map<PublicKey, number>([[umiKey, 1]]).has(address));
  t.is((await Keypair.generate()).address.length > 0, true);
  t.is(fromWeb3JsPublicKey(toWeb3JsPublicKey(address)), umiKey);
});
