import { type CmdProps, Line } from "decopin-cli";
import { formatDate } from "../_shared/holidays";

export default function Command({ data }: CmdProps<"check">) {
  return (
    <Line>
      {formatDate(data.date)} {data.name ?? "祝日・休日ではありません"}
    </Line>
  );
}
