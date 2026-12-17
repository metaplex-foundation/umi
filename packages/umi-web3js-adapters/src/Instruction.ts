import { Instruction } from '@metaplex-foundation/umi';
import { TransactionInstruction as Web3JsTransactionInstruction } from '@solana/web3.js';
import { Buffer } from 'buffer';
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

export function toWeb3JsInstruction(
  instruction: Instruction
): Web3JsTransactionInstruction {
  return new Web3JsTransactionInstruction({
    keys: instruction.keys.map((accountMeta) => ({
      ...accountMeta,
      pubkey: toWeb3JsPublicKey(accountMeta.pubkey),
    })),
    programId: toWeb3JsPublicKey(instruction.programId),
    data: Buffer.from(instruction.data),
  });
}
