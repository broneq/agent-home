export interface TaskNotes {
  readonly task: string;
  /** Rows of the index, without stale notes. */
  readonly rows: readonly string[];
}

export interface KnownNotes {
  readonly root: string;
  readonly branch: string | null;
  /** The last used first. */
  readonly tasks: readonly TaskNotes[];
}
