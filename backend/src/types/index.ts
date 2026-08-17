export type BoardSize = 3 | 4;
export type ResetMode = "monthly" | "manual";

export interface HabitInput {
  label: string;
  color: string;
  order: number;
}

export interface CreateHabitRequest extends HabitInput {}

export interface HabitDocument {
  label: string;
  color: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface HabitResponse extends HabitDocument {
  id: string;
}

export interface CreateStampRequest {
  habitId: string;
  date: string; // YYYY-MM-DD
}

export interface StampDocument {
  habitId: string;
  date: string;
  createdAt: string;
}

export interface StampResponse extends StampDocument {
  id: string;
}

export interface UpsertBoardRequest {
  month: string; // YYYY-MM
  size: BoardSize;
  cellIds: string[];
}

export interface BoardDocument {
  month: string;
  size: BoardSize;
  cellIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface BoardResponse extends BoardDocument {
  id: string;
}

export interface CreateBingoRequest {
  month: string;
  at: string;
  lines: number[][];
}

export interface BingoDocument {
  month: string;
  at: string;
  lines: number[][];
  createdAt: string;
}

export interface BingoResponse extends BingoDocument {
  id: string;
}

export interface UpsertSettingsRequest {
  size: BoardSize;
  resetMode: ResetMode;
}

export interface SettingsDocument {
  size: BoardSize;
  resetMode: ResetMode;
  updatedAt: string;
}

export interface SettingsResponse extends SettingsDocument {
  id: string;
}

export interface ApiErrorResponse {
  error: string;
}
