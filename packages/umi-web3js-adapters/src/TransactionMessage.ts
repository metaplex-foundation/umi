import {
  base58,
  lamports,
  SdkError,
  TransactionInput,
  TransactionMessage,
  TransactionV1Config,
} from '@metaplex-foundation/umi';
import {
  AddressLookupTableAccount as Web3JsAddressLookupTableAccount,
  Blockhash as Web3JsBlockhash,
  Message as Web3JsMessageLegacy,
  MessageV0 as Web3JsMessageV0,
  MessageV1 as Web3JsMessageV1,
  V1TransactionConfig as Web3JsTransactionConfig,
  VersionedMessage as Web3JsVersionedMessage,
} from '@solana/web3.js';
import { toWeb3JsInstruction } from './Instruction';
import { fromWeb3JsPublicKey, toWeb3JsPublicKey } from './PublicKey';
import type {
  Web3JsMessageLike,
  Web3JsTransactionConfigLike,
} from './Web3JsLike';

/**
 * @deprecated `@solana/web3.js` v3 serializes V1 messages natively,
 * so this subclass no longer overrides anything. Use `MessageV1` from
 * `@solana/web3.js` instead. Kept for backwards compatibility.
 */
export class SerializableMessageV1 extends Web3JsMessageV1 {}

export function fromWeb3JsMessage(
  message: Web3JsMessageLike
): TransactionMessage {
  const common = {
    header: {
      numRequiredSignatures: message.header.numRequiredSignatures,
      numReadonlySignedAccounts: message.header.numReadonlySignedAccounts,
      numReadonlyUnsignedAccounts: message.header.numReadonlyUnsignedAccounts,
    },
    accounts: message.staticAccountKeys.map(fromWeb3JsPublicKey),
    blockhash: message.recentBlockhash,
    instructions: message.compiledInstructions.map((instruction) => ({
      programIndex: instruction.programIdIndex,
      accountIndexes: [...instruction.accountKeyIndexes],
      data: new Uint8Array(instruction.data),
    })),
  };
  if (message.version === 1) {
    return {
      version: 1,
      ...common,
      addressLookupTables: [],
      transactionConfig: fromWeb3JsTransactionConfig(message.transactionConfig),
    };
  }
  if (message.version !== 'legacy' && message.version !== 0) {
    throw new SdkError(
      `Unsupported @solana/web3.js message version: ${message.version}.`
    );
  }
  return {
    version: message.version,
    ...common,
    addressLookupTables: (message.addressTableLookups ?? []).map((lookup) => ({
      publicKey: fromWeb3JsPublicKey(lookup.accountKey),
      writableIndexes: [...lookup.writableIndexes],
      readonlyIndexes: [...lookup.readonlyIndexes],
    })),
  };
}

export function toWeb3JsMessage(
  message: TransactionMessage
): Web3JsVersionedMessage {
  if (message.version === 'legacy') {
    return new Web3JsMessageLegacy({
      header: message.header,
      accountKeys: message.accounts.map(toWeb3JsPublicKey),
      recentBlockhash: message.blockhash as Web3JsBlockhash,
      instructions: message.instructions.map((instruction) => ({
        programIdIndex: instruction.programIndex,
        accounts: instruction.accountIndexes,
        data: base58.deserialize(instruction.data)[0],
      })),
    });
  }

  const compiledInstructions = message.instructions.map((instruction) => ({
    programIdIndex: instruction.programIndex,
    accountKeyIndexes: instruction.accountIndexes,
    data: instruction.data,
  }));

  if (message.version === 1) {
    return new SerializableMessageV1({
      header: message.header,
      staticAccountKeys: message.accounts.map(toWeb3JsPublicKey),
      recentBlockhash: message.blockhash as Web3JsBlockhash,
      compiledInstructions,
      transactionConfig: toWeb3JsTransactionConfig(message.transactionConfig),
    });
  }

  return new Web3JsMessageV0({
    header: message.header,
    staticAccountKeys: message.accounts.map(toWeb3JsPublicKey),
    recentBlockhash: message.blockhash as Web3JsBlockhash,
    compiledInstructions,
    addressTableLookups: message.addressLookupTables.map((lookup) => ({
      accountKey: toWeb3JsPublicKey(lookup.publicKey),
      writableIndexes: lookup.writableIndexes,
      readonlyIndexes: lookup.readonlyIndexes,
    })),
  });
}

export function toWeb3JsMessageFromInput(
  input: TransactionInput
): Web3JsVersionedMessage {
  if (input.version === 'legacy' || input.version === 1) {
    const legacyMessage = Web3JsMessageLegacy.compile({
      payerKey: toWeb3JsPublicKey(input.payer),
      instructions: input.instructions.map(toWeb3JsInstruction),
      recentBlockhash: input.blockhash as Web3JsBlockhash,
    });
    if (input.version === 'legacy') {
      return legacyMessage;
    }
    // V1 messages lay out their accounts exactly like legacy messages.
    return toWeb3JsMessage({
      ...fromWeb3JsMessage(legacyMessage),
      version: 1,
      transactionConfig: input.transactionConfig,
    });
  }

  return Web3JsMessageV0.compile({
    payerKey: toWeb3JsPublicKey(input.payer),
    instructions: input.instructions.map(toWeb3JsInstruction),
    recentBlockhash: input.blockhash as Web3JsBlockhash,
    addressLookupTableAccounts: input.addressLookupTables?.map(
      (account) =>
        new Web3JsAddressLookupTableAccount({
          key: toWeb3JsPublicKey(account.publicKey),
          state: {
            addresses: account.addresses.map(toWeb3JsPublicKey),
            authority: undefined,
            deactivationSlot: BigInt(`0x${'ff'.repeat(8)}`),
            lastExtendedSlot: BigInt(0),
            lastExtendedSlotStartIndex: 0,
          },
        })
    ),
  });
}

export function fromWeb3JsTransactionConfig(
  config: Web3JsTransactionConfigLike | null | undefined
): TransactionV1Config {
  const transactionConfig: TransactionV1Config = {};
  if (config?.priorityFeeLamports != null) {
    transactionConfig.priorityFee = lamports(config.priorityFeeLamports);
  } else if (config?.priorityFee != null) {
    // web3.js v1 models the fee as a number, which has already lost
    // precision above Number.MAX_SAFE_INTEGER.
    if (!Number.isSafeInteger(config.priorityFee)) {
      throw new SdkError(
        `Invalid priority fee from @solana/web3.js: ${config.priorityFee}. ` +
          'Expected a safe integer.'
      );
    }
    transactionConfig.priorityFee = lamports(config.priorityFee);
  }
  if (config?.computeUnitLimit != null) {
    transactionConfig.computeUnitLimit = config.computeUnitLimit;
  }
  if (config?.loadedAccountsDataSizeLimit != null) {
    transactionConfig.loadedAccountsDataSizeLimit =
      config.loadedAccountsDataSizeLimit;
  }
  if (config?.heapSize != null) {
    transactionConfig.heapSize = config.heapSize;
  }
  return transactionConfig;
}

export function toWeb3JsTransactionConfig(
  config: TransactionV1Config = {}
): Web3JsTransactionConfig {
  const web3JsConfig: Web3JsTransactionConfig = {};
  if (config.priorityFee !== undefined) {
    web3JsConfig.priorityFeeLamports = config.priorityFee.basisPoints;
  }
  if (config.computeUnitLimit !== undefined) {
    web3JsConfig.computeUnitLimit = config.computeUnitLimit;
  }
  if (config.loadedAccountsDataSizeLimit !== undefined) {
    web3JsConfig.loadedAccountsDataSizeLimit =
      config.loadedAccountsDataSizeLimit;
  }
  if (config.heapSize !== undefined) {
    web3JsConfig.heapSize = config.heapSize;
  }
  return web3JsConfig;
}
