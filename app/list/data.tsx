import type { CmdProps } from "decopin-cli";
import {
  holidaysBetween,
  invalid,
  parsePeriod,
  today,
} from "../_shared/holidays";

export default function Data({ args }: CmdProps<"list">) {
  const from = args.from ?? String(today().year);
  const { first } = parsePeriod(from);
  const { last } = parsePeriod(args.to ?? from);
  if (first > last)
    throw invalid("期間の始まりが終わりより後です: " + first + "〜" + last);
  return holidaysBetween(first, last);
}
