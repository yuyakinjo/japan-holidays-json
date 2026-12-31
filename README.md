# Japan Holidays JSON

[内閣府「国民の祝日」](https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html) のCSVを、日付で検索できるJSONに変換しています。1955年から内閣府が公表済みの年までを収録し、将来の予測日は含めていません。

**[holidays.json を取得する](https://raw.githubusercontent.com/yuyakinjo/japan-holidays-json/main/holidays.json)** · [変更履歴](https://github.com/yuyakinjo/japan-holidays-json/commits/main/holidays.json) · [更新の実行履歴](https://github.com/yuyakinjo/japan-holidays-json/actions/workflows/update.yml)

## 使い方

キーは日本の暦日を表す `YYYY-MM-DD`、値はCSVに記載された名称です。ファイルはUTF-8で、日付の昇順に並んでいます。

```json
{
  "2026-09-21": "敬老の日",
  "2026-09-22": "休日",
  "2026-09-23": "秋分の日"
}
```

TypeScript では、保存したファイルを次のように参照できます。

```ts
import data from "./holidays.json";

const holidays: Record<string, string> = data;
const date = "2026-09-22";
console.log(Object.hasOwn(holidays, date)); // true
console.log(holidays[date]); // "休日"
```

- 振替休日と祝日に挟まれた休日は、原典の表記どおりどちらも「休日」です。
- 通常の土日は収録対象外です。未公表の年にもキーがないため、範囲外の日付については平日と判定できません。
- `main` のデータは更新PRのマージ後に変わります。特定の版を使い続ける場合は、取得URLの `main` をコミットSHAに置き換えてください。

## 自動更新

[Update holidays](.github/workflows/update.yml) が毎日 **日本時間10時17分** に実行されます。手動で確認する場合は [Actions](https://github.com/yuyakinjo/japan-holidays-json/actions/workflows/update.yml) で **Run workflow** を選び、`main` を指定します。

1. [内閣府のCSV](https://www8.cao.go.jp/chosei/shukujitsu/syukujitsu.csv) を取得し、Shift_JISからデコードして日付を正規化します。
2. 日付の追加・削除・名称変更を比較します。行順、改行コード、日付のゼロ埋めだけの変化ではファイルを書き換えません。
3. 差分がある場合は `holidays.json` だけを含むPRを作成します。レビュー中のPRがあれば同じブランチ `automation/update-holidays` を更新します。マージは手動です。

取得失敗、ヘッダーの変更、不正な日付、重複、空欄を検出すると更新を中止します。途中で切れたCSVや古い配布ファイルを検出するため、1955年から既存・取得データの最終年まで各年に1月1日と11月23日があることも確認します。

### GitHub Actions の設定

フォークなどで運用する場合は、**Settings → Actions → General → Workflow permissions** で **Allow GitHub Actions to create and approve pull requests** を有効にしてください。既定の権限は読み取りで動作し、個人用アクセストークンは不要です。更新ジョブに自動承認・自動マージの処理はありません。

公開リポジトリでは[活動が60日間ないと定期実行が停止することがあります](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)。このため、毎月1日は独立したジョブで、有効な更新ワークフローに対してのみ有効化APIを呼びます。定期実行を停止するには **Actions → Update holidays → Disable workflow** を選びます。

## ローカルでの実行

[パッケージ設定](package.json) で指定したバージョンの [Bun](https://bun.com/) を使います。

```sh
bun ci --ignore-scripts
bun run verify                         # TypeScriptの型検査とテスト
bun run generate                       # 内閣府から取得して更新
bun run generate ./syukujitsu.csv      # ダウンロード済みのCSVから更新する場合
git diff -- holidays.json
```

## 出典と加工内容

出典は内閣府「[国民の祝日について](https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html)」の[国民の祝日・休日CSV](https://www8.cao.go.jp/chosei/shukujitsu/syukujitsu.csv) です。このリポジトリで文字コードと日付表記を統一し、日付をキーとするJSONに加工しました。JSONは本プロジェクトが作成したものです。データの再利用については[内閣府ホームページ利用規約](https://www.cao.go.jp/notice/rule.html)をご確認ください。
