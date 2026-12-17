import { createNullContext, publicKey } from '@metaplex-foundation/umi';
import test from 'ava';
import { createWeb3JsRpc } from '../src';

type JsonRpcRequest = { id: string; method: string; params: unknown };

/** An RPC whose node answers with `respond`, recording each request it receives. */
const createMockedRpc = (
  respond: (request: JsonRpcRequest) => Record<string, unknown>
) => {
  const requests: JsonRpcRequest[] = [];
  const headers: Array<Record<string, string>> = [];
  const fetch = async (_url: RequestInfo | URL, init?: RequestInit) => {
    const request = JSON.parse(init?.body as string);
    requests.push(request);
    headers.push(init?.headers as Record<string, string>);
    return new Response(
      JSON.stringify({ jsonrpc: '2.0', id: request.id, ...respond(request) }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  };
  const rpc = createWeb3JsRpc(createNullContext(), 'http://127.0.0.1:1', {
    fetch,
    httpHeaders: { 'x-api-key': 'test' },
  });
  return { rpc, requests, headers };
};

test('it sends custom calls with positional parameters', async (t) => {
  const { rpc, requests, headers } = createMockedRpc(() => ({ result: 'ok' }));
  const result = await rpc.call<string>('getHealth', [], {
    commitment: 'finalized',
  });
  t.is(result, 'ok');
  t.like(requests[0], {
    method: 'getHealth',
    params: [{ commitment: 'finalized' }],
  });
  t.is(headers[0]['x-api-key'], 'test');
});

test('it sends custom calls with named parameters', async (t) => {
  const { rpc, requests } = createMockedRpc(() => ({
    result: { interface: 'V1_NFT' },
  }));
  const result = await rpc.call<any, Record<string, any>>(
    'getAsset',
    { id: 'jMpf59VX9rvweytJcQDe6biP8oJhDKZmibMaWihXrKd' },
    { id: 'my-id' }
  );
  t.deepEqual(result, { interface: 'V1_NFT' });
  t.deepEqual(requests[0], {
    jsonrpc: '2.0',
    id: 'my-id',
    method: 'getAsset',
    params: { id: 'jMpf59VX9rvweytJcQDe6biP8oJhDKZmibMaWihXrKd' },
  } as any);
});

test('it rejects custom calls that the node answers with an error', async (t) => {
  const { rpc } = createMockedRpc(() => ({
    error: { code: -32601, message: 'Method not found' },
  }));
  await t.throwsAsync(rpc.call('notAMethod'), {
    message: 'Method not found',
  });
});

test('it defaults to the finalized commitment like web3.js v1', async (t) => {
  const { rpc, requests } = createMockedRpc(() => ({
    result: { context: { slot: 1 }, value: 42 },
  }));
  await rpc.getBalance(publicKey('11111111111111111111111111111111'));

  // web3.js v3 would otherwise send `confirmed`. With `finalized`, Kit
  // omits the commitment and the node applies its `finalized` default.
  t.is(rpc.connection.commitment, 'finalized');
  t.deepEqual(requests[0].params, ['11111111111111111111111111111111']);
});

test('it returns transaction errors with plain numbers', async (t) => {
  const { rpc } = createMockedRpc(() => ({
    result: {
      context: { slot: 7 },
      value: [
        {
          slot: 5,
          confirmations: 10,
          err: { InstructionError: [0, { Custom: 6000 }] },
          confirmationStatus: 'confirmed',
        },
      ],
    },
  }));
  const signature = new Uint8Array(64).fill(1);
  const [status] = await rpc.getSignatureStatuses([signature]);
  t.deepEqual(status, {
    slot: 5,
    confirmations: 10,
    error: { InstructionError: [0, { Custom: 6000 }] },
    commitment: 'confirmed',
  });
});
