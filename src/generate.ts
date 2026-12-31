import { join } from "node:path";
import { checkCoverage, parseHolidays, type Holidays } from "./holidays";

const source = "https://www8.cao.go.jp/chosei/shukujitsu/syukujitsu.csv";
const output = join(import.meta.dir, "..", "holidays.json");

type RequestCsv = (url: string, options: RequestInit) => Promise<Response>;

export async function download(
  request: RequestCsv = fetch,
): Promise<Uint8Array> {
  const response = await request(source, {
    redirect: "error",
    signal: AbortSignal.timeout(30_000),
  });
  if (response.status !== 200) {
    throw new Error("祝日CSVの取得に失敗しました HTTP " + response.status);
  }
  return response.bytes();
}

export async function generate(bytes: Uint8Array, path: string) {
  const next = parseHolidays(bytes);
  const file = Bun.file(path);
  const previous: Holidays = (await file.exists()) ? await file.json() : {};
  checkCoverage(next, previous);

  const dates = Object.keys(next);
  const added = dates.filter((date) => !Object.hasOwn(previous, date)).length;
  const renamed = dates.filter(
    (date) => Object.hasOwn(previous, date) && previous[date] !== next[date],
  ).length;
  const removed = Object.keys(previous).filter(
    (date) => !Object.hasOwn(next, date),
  ).length;
  if (added + renamed + removed > 0) {
    await Bun.write(path, JSON.stringify(next, null, 2) + "\n");
  }
  return { total: dates.length, added, renamed, removed };
}

if (import.meta.main) {
  const input = Bun.argv[2];
  const bytes = input ? await Bun.file(input).bytes() : await download();
  const { total, added, renamed, removed } = await generate(bytes, output);
  console.log(
    "全%d件（追加%d件、名称変更%d件、削除%d件）",
    total,
    added,
    renamed,
    removed,
  );
}
