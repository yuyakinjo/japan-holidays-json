import { CliError, EXIT_CODE } from "decopin-cli";
import json from "../../holidays.json";
import type { Holidays } from "../../src/holidays";

export interface Holiday {
  date: string;
  name: string;
}

const holidays: Holidays = json;
const years = Object.keys(holidays).map((date) => Number(date.slice(0, 4)));

// 各年が1年分そろっていることは、生成時に checkCoverage で確認している。
const firstDay = Math.min(...years) + "-01-01";
export const lastDay = Math.max(...years) + "-12-31";

export function invalid(message: string): CliError {
  return new CliError(message, {
    kind: "validation",
    exitCode: EXIT_CODE.usage,
  });
}

// 未公表の年を「祝日なし」と答えないよう、収録期間外はエラーにする。
function assertCovered(date: string): void {
  if (date < firstDay || date > lastDay) {
    throw invalid(
      date + " は収録期間外です（" + firstDay + "〜" + lastDay + "）",
    );
  }
}

export function today(): Temporal.PlainDate {
  return Temporal.Now.plainDateISO("Asia/Tokyo");
}

/** 入力に付いた暦の注釈（[u-ca=japanese] など）を除き、データのキーと同じ形にする。 */
export function isoDate(date: Temporal.PlainDate): string {
  return date.toString({ calendarName: "never" });
}

export function holidayName(date: string): string | null {
  assertCovered(date);
  return holidays[date] ?? null;
}

export function holidaysBetween(first: string, last: string): Holiday[] {
  assertCovered(first);
  assertCovered(last);
  return Object.entries(holidays)
    .filter(([date]) => first <= date && date <= last)
    .map(([date, name]) => ({ date, name }));
}

/** 年・月・日のいずれかを、その期間の初日と末日にする。 */
export function parsePeriod(text: string): { first: string; last: string } {
  const [, year, month, day] =
    /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(text) ?? [];
  try {
    const first = Temporal.PlainDate.from(
      [year, month ?? "01", day ?? "01"].join("-"),
    );
    const last = first.with({
      month: month ? first.month : 12,
      day: day ? first.day : 31,
    });
    return { first: first.toString(), last: last.toString() };
  } catch {
    throw invalid(
      "期間は 2026、2026-05、2026-05-03 の形で、実在する年月日にしてください: " +
        text,
    );
  }
}

export function formatDate(date: string): string {
  const weekday = Temporal.PlainDate.from(date).toLocaleString("ja-JP", {
    weekday: "short",
  });
  return date + "（" + weekday + "）";
}
