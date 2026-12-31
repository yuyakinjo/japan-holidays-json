import { Line } from "decopin-cli";
import { formatDate, type Holiday } from "./holidays";

export function HolidayLines({ holidays }: { holidays: Holiday[] }) {
  return (
    <>
      {holidays.map(({ date, name }) => (
        <Line key={date}>
          {formatDate(date)} {name}
        </Line>
      ))}
    </>
  );
}
