/**
 * The parts of `@solana/web3.js` v3 that Umi's other web3.js packages use.
 *
 * Those packages import web3.js through these re-exports rather than
 * depending on it themselves. That way only this package has the
 * dependency, so an app that keeps web3.js v1 at its root still gets a single
 * nested copy of v3 with npm or yarn, instead of one per Umi package.
 * Named re-exports (rather than a namespace) keep web3.js tree-shakeable.
 */
export {
  Connection as Web3JsConnection,
  PublicKey as Web3JsPublicKey,
  VersionedTransaction as Web3JsVersionedTransaction,
} from '@solana/web3.js';
export type {
  AccountInfo as Web3JsAccountInfo,
  Blockhash as Web3JsBlockhash,
  ConnectionConfig as Web3JsConnectionConfig,
  GetProgramAccountsFilter as Web3JsGetProgramAccountsFilter,
  TokenBalance as Web3JsTokenBalance,
  TransactionConfirmationStrategy as Web3JsTransactionConfirmationStrategy,
} from '@solana/web3.js';
