import type { PatternDocument } from '../model/document';

/**
 * Every user-visible mutation is a command. `apply` and `invert` mutate the document in
 * place; a renderer or component that writes to `cells` directly is a bug, because the
 * history would no longer describe the document.
 */
export interface Command {
  readonly label: string;
  apply(doc: PatternDocument): void;
  invert(doc: PatternDocument): void;
  /** Rough heap cost of the diff, used to cap the history. */
  readonly bytes: number;
  /** True when the command would change nothing; the store skips it so history stays honest. */
  readonly isEmpty?: boolean;
}
