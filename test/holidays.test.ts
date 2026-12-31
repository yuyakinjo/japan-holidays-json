import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { download, generate } from "../src/generate";
import { checkCoverage, parseHolidays, type Holidays } from "../src/holidays";

const header = "国民の祝日・休日月日,国民の祝日・休日名称";
const csv = (...rows: string[]) =>
  Buffer.from([header, ...rows].join("\n") + "\n");

test("公開用JSONは日付昇順で、日付をキー、名称を値に持つ", async () => {
  const text = await Bun.file(
    join(import.meta.dir, "..", "holidays.json"),
  ).text();
  const days: Holidays = JSON.parse(text);
  const dates = Object.keys(days);
  expect(dates.length).toBeGreaterThan(0);
  expect(dates).toEqual(dates.toSorted());
  expect(dates.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))).toBe(true);
  expect(
    Object.values(days).every((v) => typeof v === "string" && v.trim() !== ""),
  ).toBe(true);
  expect(text).toBe(JSON.stringify(days, null, 2) + "\n");
  checkCoverage(days, {});
});

test("内閣府CSVの先頭行と元日をShift_JISから読み取る", () => {
  const bytes = Buffer.from(
    "8d9196af82cc8f6a93fa81458b7893fa8c8e93fa2c8d9196af82cc8f6a93fa81458b7893fa96bc8fcc0d0a" +
      "313935352f312f312c8cb393fa0d0a",
    "hex",
  );
  expect(parseHolidays(bytes)).toEqual({ "1955-01-01": "元日" });
});

test("UTF-8 BOM、空行、前後の空白、うるう日を処理し、名称を保って日付順に並べる", () => {
  const text =
    "\uFEFF" +
    header +
    "\r\n2026/9/22,休日\r\n\r\n 2024/02/29 , 例 テスト \r\n";
  const days = parseHolidays(Buffer.from(text));
  expect(Object.keys(days)).toEqual(["2024-02-29", "2026-09-22"]);
  expect(days["2024-02-29"]).toBe("例 テスト");
  expect(days["2026-09-22"]).toBe("休日");
});

test.each(["\n", "\r\n", "\r"])("改行コード %j を読み取る", (newline) => {
  const text = [header, "2026/1/1,元日", "2026/5/3,憲法記念日", ""].join(
    newline,
  );
  expect(parseHolidays(Buffer.from(text))).toEqual({
    "2026-01-01": "元日",
    "2026-05-03": "憲法記念日",
  });
});

test.each([
  ["HTML", Buffer.from("<html>Not found</html>")],
  ["ヘッダーのみ", csv()],
  ["列数の変更", csv("2026/1/1,元日,別の列")],
  ["引用符", csv('2026/1/1,"元日"')],
  ["日付の書式違い", csv("2026-01-01,元日")],
  ["平年の2月29日", csv("2026/2/29,休日")],
  ["存在しない月", csv("2026/13/1,休日")],
  ["正規化後の重複", csv("2026/1/1,元日", "2026/01/01,休日")],
  ["空の名称", csv("2026/1/1,  ")],
  ["壊れた文字コード", Buffer.concat([csv(), Buffer.from([0x81])])],
] as const)("%s を拒否する", (_, input) => {
  expect(() => parseHolidays(input)).toThrow();
});

test.each([206, 404, 503])(
  "HTTP %d のレスポンスは利用しない",
  async (status) => {
    const result = download(async () => new Response("error", { status }));
    await expect(result).rejects.toThrow("HTTP " + status);
  },
);

test("初回生成、再取得、追加・名称変更・削除、取得データの欠落を区別する", async () => {
  const dir = await mkdtemp(join(tmpdir(), "holidays-test-"));
  try {
    const file = join(dir, "holidays.json");
    const first = "1955/1/1,元日";
    const last = "1955/11/23,勤労感謝の日";
    const rows = [first, "1955/1/15,成人の日", "1955/3/21,春分の日", last];
    expect(await generate(csv(...rows), file)).toEqual({
      total: 4,
      added: 4,
      renamed: 0,
      removed: 0,
    });
    const initial = await Bun.file(file).text();
    expect(initial).toBe(
      JSON.stringify(await Bun.file(file).json(), null, 2) + "\n",
    );

    const reordered = csv(
      last,
      "1955/03/21,春分の日",
      "1955/01/15,成人の日",
      first,
    );
    expect(await generate(reordered, file)).toEqual({
      total: 4,
      added: 0,
      renamed: 0,
      removed: 0,
    });
    expect(await Bun.file(file).text()).toBe(initial);

    const changed = csv(first, "1955/1/15,変更例", "1955/5/3,憲法記念日", last);
    expect(await generate(changed, file)).toEqual({
      total: 4,
      added: 1,
      renamed: 1,
      removed: 1,
    });
    const result = await Bun.file(file).json();
    expect(result["1955-01-15"]).toBe("変更例");
    expect(result["1955-05-03"]).toBe("憲法記念日");
    expect(result["1955-03-21"]).toBeUndefined();

    const extended = csv(...rows, "1956/1/1,元日", "1956/11/23,勤労感謝の日");
    await generate(extended, file);
    const complete = await Bun.file(file).text();
    await expect(generate(csv(...rows, "1956/1/1,元日"), file)).rejects.toThrow(
      "不完全",
    );
    await expect(generate(csv(...rows), file)).rejects.toThrow("不完全");
    await expect(generate(csv("壊れた行"), file)).rejects.toThrow();
    expect(await Bun.file(file).text()).toBe(complete);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
