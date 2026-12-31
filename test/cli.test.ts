import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "decopin-cli/build";
import holidays from "../holidays.json";

// 祝日データは自動更新されるため、収録期間の終わりは固定値にせずデータから求める。
const lastYear = Math.max(
  ...Object.keys(holidays).map((date) => Number(date.slice(0, 4))),
);

let dir: string;
let cli: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "holidays-cli-"));
  cli = (await build({ outDir: dir })).outPath;
});

afterAll(() => rm(dir, { recursive: true, force: true }));

function run(command: string, env: Record<string, string> = {}) {
  const { exitCode, stdout, stderr } = Bun.spawnSync(
    [process.execPath, cli, ...command.split(" "), "--json"],
    { env: { ...process.env, ...env } },
  );
  return {
    exitCode,
    json: JSON.parse((exitCode === 0 ? stdout : stderr).toString()),
  };
}

test("check は祝日・休日なら名称を、それ以外の日ならnullを返す", () => {
  expect(run("check 2026-09-22")).toEqual({
    exitCode: 0,
    json: { date: "2026-09-22", holiday: true, name: "休日" },
  });
  expect(run("check 2026-09-24")).toEqual({
    exitCode: 0,
    json: { date: "2026-09-24", holiday: false, name: null },
  });
});

test.each([
  [
    "list 1955",
    [
      "1955-01-01",
      "1955-01-15",
      "1955-03-21",
      "1955-04-29",
      "1955-05-03",
      "1955-05-05",
      "1955-09-24",
      "1955-11-03",
      "1955-11-23",
    ],
  ],
  ["list 2026-05", ["2026-05-03", "2026-05-04", "2026-05-05", "2026-05-06"]],
  ["list 2026-05-03", ["2026-05-03"]],
  [
    "list 2025-11-23 2026-01",
    ["2025-11-23", "2025-11-24", "2026-01-01", "2026-01-12"],
  ],
  ["list 2026-06", []],
])("%s は期間の両端を含む祝日・休日を返す", (command, dates) => {
  const { exitCode, json } = run(command);
  expect(exitCode).toBe(0);
  expect(json.map(({ date }: { date: string }) => date)).toEqual(dates);
});

test("next は基準日を含めず、指定した件数を返す", () => {
  expect(run("next 2026-09-21").json).toEqual([
    { date: "2026-09-22", name: "休日" },
  ]);
  expect(run("next 2026-09-21 --count 2").json).toEqual([
    { date: "2026-09-22", name: "休日" },
    { date: "2026-09-23", name: "秋分の日" },
  ]);
});

test("暦の注釈が付いた日付も同じ日として扱う", () => {
  expect(run("check 2026-09-22[u-ca=japanese]")).toEqual(
    run("check 2026-09-22"),
  );
  expect(run("next 2026-09-21[u-ca=japanese]")).toEqual(run("next 2026-09-21"));
});

test.each([
  "check 1954-12-31",
  `check ${lastYear + 1}-01-01`,
  "list 1954 1955",
  `list ${lastYear} ${lastYear + 1}`,
  `next ${lastYear}-12-31`,
  `next ${lastYear}-01-01 --count 100`,
])("収録期間を超える %s は、祝日なしと答えずに失敗する", (command) => {
  const { exitCode, json } = run(command);
  expect(exitCode).toBe(2);
  expect(json.error.message).toContain("収録期間");
});

test.each([
  "check 2026-02-30",
  "list 2026-02-30",
  "list 2026-13",
  "list 2026-5",
  "list 2026-05 2026-04",
  "next --count 0",
])("不正な指定の %s を拒否する", (command) => {
  const { exitCode, json } = run(command);
  expect(exitCode).toBe(2);
  expect(json.error.code).toBe("validation");
});

// 日本との日付のずれは、どの時刻でもこの2つのどちらかで必ず起きる。
test.each(["Pacific/Honolulu", "Pacific/Kiritimati"])(
  "省略時は %s でも日本の今日を使う",
  (TZ) => {
    const today = Temporal.Now.plainDateISO("Asia/Tokyo").toString();
    expect(run("check", { TZ })).toEqual(run("check " + today));
  },
);
