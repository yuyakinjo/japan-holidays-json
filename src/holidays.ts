export type Holidays = Record<string, string>;

function decode(bytes: Uint8Array): string {
  // 現行の配布形式は Shift_JIS。UTF-8 で保存し直した CSV も受け付ける。
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("shift_jis", { fatal: true }).decode(bytes);
  }
}

function normalizeDate(value: string): string {
  if (!/^\d{4}\/\d{1,2}\/\d{1,2}$/.test(value)) {
    throw new Error("日付の形式が不正です");
  }
  const iso = value
    .split("/")
    .map((part) => part.padStart(2, "0"))
    .join("-");
  // 2月30日などが翌月に繰り上がるケースも検出する。
  const date = new Date(iso + "T00:00:00Z");
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso) {
    throw new Error("実在しない日付です " + iso);
  }
  return iso;
}

export function parseHolidays(bytes: Uint8Array): Holidays {
  const text = decode(bytes);
  const [header, ...rows] = text
    .split(/\r\n|\r|\n/)
    .filter((line) => line.trim() !== "")
    .map((line) => line.split(",").map((field) => field.trim()));
  if (
    header?.length !== 2 ||
    header[0] !== "国民の祝日・休日月日" ||
    header[1] !== "国民の祝日・休日名称"
  ) {
    throw new Error("内閣府の祝日CSVのヘッダーと一致しません");
  }
  if (rows.length === 0) throw new Error("祝日データが空です");
  // 配布CSVは引用符のない2列。形式が変わったら、誤読せずに止める。
  if (text.includes('"'))
    throw new Error("引用符を含むCSVには対応していません");
  if (rows.some((row) => row.length !== 2))
    throw new Error("CSVの列数が2ではありません");

  const holidays = new Map<string, string>();
  for (const [rawDate = "", name = ""] of rows) {
    const date = normalizeDate(rawDate);
    if (!name || /[\p{Cc}\uFFFD]/u.test(name)) {
      throw new Error("祝日名が不正です " + date);
    }
    if (holidays.has(date)) throw new Error("日付が重複しています " + date);
    holidays.set(date, name);
  }

  return Object.fromEntries(
    [...holidays].sort(([a], [b]) => a.localeCompare(b)),
  );
}

// 配布ファイルの途中切れや、前年までの古いファイルへの巻き戻りを検知する。
// 現行の収録期間では毎年、元日と勤労感謝の日が両方含まれる。
export function checkCoverage(next: Holidays, previous: Holidays): void {
  const dates = [...Object.keys(next), ...Object.keys(previous)];
  const lastYear = Math.max(...dates.map((date) => Number(date.slice(0, 4))));
  for (let year = 1955; year <= lastYear; year++) {
    if (!next[year + "-01-01"] || !next[year + "-11-23"]) {
      throw new Error(
        year + "年のデータが不完全です。元のCSVを確認してください",
      );
    }
  }
}
