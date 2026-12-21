/** Import failures are codes, never prose: the UI owns the Arabic wording. */
export type ImportErrorCode =
  | 'not-json'
  | 'too-large'
  | 'newer-version'
  | 'invalid-field'
  | 'rows-count-mismatch'
  | 'runs-width-mismatch'
  | 'unknown-bead-type'
  | 'invalid-cell-value'
  | 'migration-missing';

export interface ImportError {
  code: ImportErrorCode;
  /** Dotted path into the file, e.g. `palette.3.hex`, so the message can name the field. */
  field: string;
  detail?: string;
}

export class ImportFailure extends Error {
  readonly errors: ImportError[];

  constructor(errors: ImportError[]) {
    super(errors.map((error) => `${error.code} at ${error.field}`).join('; '));
    this.errors = errors;
  }
}
