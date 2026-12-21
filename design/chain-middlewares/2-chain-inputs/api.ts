/* Slice 2: replacing a pending chain's input. */

import type * as Slice1 from "../1-read-locks/api.ts";
import type * as Core from "../core.ts";

type InputItem<TTypes extends Core.EntryTypes> = {
  [T in keyof TTypes & string]: { id: string; typeName: T; input: TTypes[T]["input"] };
}[keyof TTypes & string];

export type Client<
  TTypes extends Core.EntryTypes,
  TStateAdapter extends Core.AnyStateAdapter,
  TPending = {},
> = Slice1.Client<TTypes, TStateAdapter, TPending> & {
  /**
   * Replaces pending chains' input, validated by their entry type, locking their heads in ID
   * order. `undefined` for a chain that is gone.
   *
   * @throws ChainNotPendingError for a chain that started.
   */
  setChainInputs: (
    options: { items: InputItem<TTypes>[] } & Core.TxContextOf<TStateAdapter>,
  ) => Core.ModeResult<
    Core.ModeOf<TStateAdapter>,
    (Core.Chain<string, unknown, unknown, TPending> | undefined)[]
  >;
};
