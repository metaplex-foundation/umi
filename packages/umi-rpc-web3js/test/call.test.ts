import { createNullContext } from '@metaplex-foundation/umi';
import test from 'ava';
import { createWeb3JsRpc } from '../src';

const DEVNET_ENDPOINT = 'https://api.devnet.solana.com';

test('it calls RPC methods with positional parameters', async (t) => {
  // Given an RPC client
  const rpc = createWeb3JsRpc(createNullContext(), DEVNET_ENDPOINT);

  // When we call an RPC method with positional parameters
  const result = await rpc.call<string>('getHealth', []);

  // Then we get the expected result
  t.is(result, 'ok');
});

test('it calls RPC methods with positional parameters and commitment', async (t) => {
  // Given an RPC client
  const rpc = createWeb3JsRpc(createNullContext(), DEVNET_ENDPOINT);

  // When we call an RPC method with positional parameters and a commitment
  const result = await rpc.call<number>('getBlockHeight', [], {
    commitment: 'finalized',
  });

  // Then the call succeeds and returns a result with expected structure
  t.truthy(result);
  t.true(result > 356940296);
});

test('it calls RPC methods with named parameters', async (t) => {
  // Given an RPC client
  const rpc = createWeb3JsRpc(createNullContext(), DEVNET_ENDPOINT);

  // When we call an RPC method with named parameters
  // Note: For Solana RPC, named parameters are handled correctly
  const result = await rpc.call<any, Record<string, any>>('getAsset', {
    id: 'jMpf59VX9rvweytJcQDe6biP8oJhDKZmibMaWihXrKd',
  });

  // Then the call succeeds
  t.truthy(result);
  t.true(typeof result === 'object');
  t.true(result.interface === 'V1_NFT');
});

test('it calls RPC methods with an inline positional config', async (t) => {
  // Given an RPC client
  const rpc = createWeb3JsRpc(createNullContext(), DEVNET_ENDPOINT);
  const address = '11111111111111111111111111111111';

  // When we call getAccountInfo with its config inline...
  const inline = await rpc.call<any>('getAccountInfo', [
    address,
    { encoding: 'base64', commitment: 'confirmed' },
  ]);

  // Then the node accepts it and returns the System Program account.
  // Note: Solana RPC methods like getAccountInfo do not accept named
  // parameters, and appending a separate commitment object would send a
  // third parameter, which the node rejects. Before web3.js v3, such
  // JSON-RPC errors were silently resolved as `undefined`.
  t.true(inline.value.executable);
});
