import { Instruction } from '@metaplex-foundation/umi';
import { TransactionInstruction as Web3JsTransactionInstruction } from '@solana/web3.js';
import { Buffer } from 'buffer';
import type { Web3JsCompatInstruction } from './compat';
import { fromWeb3JsPublicKey, toWeb3JsPublicKey } from './PublicKey';
import type { Web3JsInstructionLike } from './Web3JsLike';

export function fromWeb3JsInstruction(
  instruction: Web3JsInstructionLike
): Instruction {
  return {
    keys: instruction.keys.map((accountMeta) => ({
      pubkey: fromWeb3JsPublicKey(accountMeta.pubkey),
      isSigner: accountMeta.isSigner,
      isWritable: accountMeta.isWritable,
    })),
    programId: fromWeb3JsPublicKey(instruction.programId),
    data: new Uint8Array(instruction.data),
  };
}

/**
 * Converts a Umi instruction into a `@solana/web3.js` v3
 * `TransactionInstruction` whose keys and data web3.js v1 code also accepts.
 */
export function toWeb3JsInstruction(
  instruction: Instruction
): Web3JsCompatInstruction {
  return new Web3JsTransactionInstruction({
    keys: instruction.keys.map((accountMeta) => ({
      ...accountMeta,
      pubkey: toWeb3JsPublicKey(accountMeta.pubkey),
    })),
    programId: toWeb3JsPublicKey(instruction.programId),
    data: Buffer.from(instruction.data),
  }) as Web3JsCompatInstruction;
}
