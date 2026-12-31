import { type CmdProps, Line, Stderr } from "decopin-cli";
import { HolidayLines } from "../_shared/holiday-lines";

export default function Command({ data }: CmdProps<"list">) {
  if (data.length === 0) {
    return (
      <Stderr>
        <Line>期間内に祝日・休日はありません</Line>
      </Stderr>
    );
  }
  return <HolidayLines holidays={data} />;
}
