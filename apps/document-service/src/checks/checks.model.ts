/** Checks of one kind on one day (Vietnam time), as counted by the database. */
export interface DailyCount {
  date: string;
  kind: string;
  count: number;
}

export interface CheckSummary {
  drawings: number;
  documents: number;
  types: { code: string; name: string; count: number }[];
  days: { date: string; documents: number; drawings: number }[];
}
