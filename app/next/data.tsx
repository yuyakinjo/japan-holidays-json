import type { CmdProps } from "decopin-cli";
import {
  holidaysBetween,
  invalid,
  isoDate,
  lastDay,
  today,
} from "../_shared/holidays";

export default function Data({ args, options }: CmdProps<"next">) {
  const start = isoDate((args.date ?? today()).add({ days: 1 }));
  const upcoming = holidaysBetween(start, lastDay);
  if (upcoming.length < options.count) {
    throw invalid(
      start +
        " 以降の祝日・休日は、収録期間（" +
        lastDay +
        " まで）に" +
        upcoming.length +
        "件しかありません",
    );
  }
  return upcoming.slice(0, options.count);
}
