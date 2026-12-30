export interface TaskNotes {
  readonly task: string;
  /** Rows of the index, without stale notes. */
  readonly rows: readonly string[];
}

export interface KnownNotes {
  readonly root: string;
  /** The checkout that keeps the notes of all worktrees. */
  readonly home: string;
  readonly branch: string | null;
  /** The last used first. */
  readonly tasks: readonly TaskNotes[];
}
