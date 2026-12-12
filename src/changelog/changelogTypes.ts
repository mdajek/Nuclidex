export type ChangelogCategory =
  | "Added"
  | "Changed"
  | "Deprecated"
  | "Removed"
  | "Fixed"
  | "Security";

export interface ChangelogEntry {
  category: ChangelogCategory;
  items: string[];
}

export interface ChangelogRelease {
  version: string;
  title: string;
  releaseDate?: string;
  changes: ChangelogEntry[];
}