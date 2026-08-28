import type { HabitPeriod, WeekStart, BoardSize } from "@habit-bingo/types";
import { BOARD_SIZE } from "@habit-bingo/types";
import { toDateKey } from "@habit-bingo/utils";
import { withFreeStamp, type CellStamps } from "./storage";

export function visibleStamps(
  stamps: CellStamps,
  freeSpace: boolean,
  _period: HabitPeriod,
  _weekStart: WeekStart = 0,
  size: BoardSize = BOARD_SIZE,
): CellStamps {
  return withFreeStamp(stamps, freeSpace, toDateKey(), size);
}
