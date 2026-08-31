import type { CalendarStamp, HabitCell } from "./storage";

export function mergeCalendarStamps(
  indices: number[],
  periodStamps: CalendarStamp[] = [],
  habits: HabitCell[] = [],
): CalendarStamp[] {
  return [
    ...periodStamps,
    ...indices
      .filter(
        (index) =>
          !periodStamps.some(
            (stamp) => stamp.period === "daily" && stamp.index === index,
          ),
      )
      .map((index) => ({
        period: "daily" as const,
        index,
        label: habits[index]?.label ?? "",
      })),
  ];
}

export function countCalendarPeriods(
  stamps: CalendarStamp[],
): Record<CalendarStamp["period"], number> {
  return stamps.reduce(
    (counts, stamp) => {
      counts[stamp.period] += 1;
      return counts;
    },
    { daily: 0, weekly: 0, monthly: 0 } as Record<
      CalendarStamp["period"],
      number
    >,
  );
}
