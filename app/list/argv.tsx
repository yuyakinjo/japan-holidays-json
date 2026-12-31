import { Arg, Argv, type ArgvDefinition } from "decopin-cli";

export default function DefineArgv(): ArgvDefinition {
  return (
    <Argv description="年・月・期間を指定して、日本の祝日・休日を一覧にする">
      <Arg
        name="from"
        type="string"
        description="期間の始まり YYYY、YYYY-MM、YYYY-MM-DD（省略時は日本時間の今年）"
      />
      <Arg
        name="to"
        type="string"
        description="期間の終わり。書式は from と同じで、その年・月・日を含む（省略時は from と同じ）"
      />
    </Argv>
  );
}
