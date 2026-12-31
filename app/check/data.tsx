import type { CmdProps } from "decopin-cli";
import { holidayName, isoDate, today } from "../_shared/holidays";

export default function Data({ args }: CmdProps<"check">) {
  const date = isoDate(args.date ?? today());
  const name = holidayName(date);
  return { date, holiday: name !== null, name };
}
