/**
 * Structural types for `@solana/web3.js` objects.
 *
 * Umi ships `@solana/web3.js` v3 as its own dependency, but apps may still
 * use v1, or a different copy of v3. Class instances from another copy are
 * not `instanceof` (or type-compatible with) the classes Umi imports, so the
 * `fromWeb3Js*` adapters accept any object with the right shape instead.
 * Both web3.js v1 and v3 objects satisfy these types.
 */

/** A web3.js `PublicKey`, from v1 or v3. */
export type Web3JsPublicKeyLike = { toBase58(): string };

/** A web3.js `Keypair`, from v1 or v3. */
export type Web3JsKeypairLike = {
  readonly publicKey: Web3JsPublicKeyLike;
  readonly secretKey: Uint8Array;
};

/** A web3.js `TransactionInstruction`, from v1 or v3. */
export type Web3JsInstructionLike = {
  readonly keys: ReadonlyArray<{
    readonly pubkey: Web3JsPublicKeyLike;
    readonly isSigner: boolean;
    readonly isWritable: boolean;
  }>;
  readonly programId: Web3JsPublicKeyLike;
  readonly data: Uint8Array;
};

/**
 * A V1 transaction config: v3 models the priority fee as a bigint
 * `priorityFeeLamports`, v1 as a number `priorityFee` with `null`s.
 */
export type Web3JsTransactionConfigLike = {
  readonly priorityFeeLamports?: bigint | null;
  readonly priorityFee?: number | null;
  readonly computeUnitLimit?: number | null;
  readonly loadedAccountsDataSizeLimit?: number | null;
  readonly heapSize?: number | null;
};

/** A web3.js `Message`, `MessageV0` or `MessageV1`, from v1 or v3. */
export type Web3JsMessageLike = {
  readonly version: 'legacy' | number;
  readonly header: {
    readonly numRequiredSignatures: number;
    readonly numReadonlySignedAccounts: number;
    readonly numReadonlyUnsignedAccounts: number;
  };
  readonly staticAccountKeys: ReadonlyArray<Web3JsPublicKeyLike>;
  readonly recentBlockhash: string;
  readonly compiledInstructions: ReadonlyArray<{
    readonly programIdIndex: number;
    readonly accountKeyIndexes: ReadonlyArray<number>;
    readonly data: Uint8Array;
  }>;
  readonly addressTableLookups?: ReadonlyArray<{
    readonly accountKey: Web3JsPublicKeyLike;
    readonly writableIndexes: ReadonlyArray<number>;
    readonly readonlyIndexes: ReadonlyArray<number>;
  }>;
  readonly transactionConfig?: Web3JsTransactionConfigLike | null;
  serialize(): Uint8Array;
};

/** A web3.js `VersionedTransaction`, from v1 or v3. */
export type Web3JsVersionedTransactionLike = {
  readonly message: Web3JsMessageLike;
  readonly signatures: ReadonlyArray<Uint8Array>;
};

/** A web3.js legacy `Transaction`, from v1 or v3. */
export type Web3JsLegacyTransactionLike = {
  compileMessage(): Web3JsMessageLike;
  readonly signatures: ReadonlyArray<{
    readonly publicKey: Web3JsPublicKeyLike;
    readonly signature: Uint8Array | null;
  }>;
};
