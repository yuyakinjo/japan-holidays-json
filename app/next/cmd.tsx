import type { CmdProps } from "decopin-cli";
import { HolidayLines } from "../_shared/holiday-lines";

export default function Command({ data }: CmdProps<"next">) {
  return <HolidayLines holidays={data} />;
}
