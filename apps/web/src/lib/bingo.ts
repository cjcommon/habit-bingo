import type { HabitPeriod, WeekStart, BoardSize } from "@habit-bingo/types";
import { BOARD_SIZE } from "@habit-bingo/types";
import { periodKey } from "@habit-bingo/utils";
import { withFreeStamp, type CellStamps } from "./storage";

export function visibleStamps(
  stamps: CellStamps,
  freeSpace: boolean,
  period: HabitPeriod,
  weekStart: WeekStart = 0,
  size: BoardSize = BOARD_SIZE,
): CellStamps {
  return withFreeStamp(
    stamps,
    freeSpace,
    periodKey(period, new Date(), weekStart),
    size,
  );
}
