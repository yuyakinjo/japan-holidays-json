import { Arg, Argv, type ArgvDefinition, Option, Type } from "decopin-cli";

export default function DefineArgv(): ArgvDefinition {
  return (
    <Argv description="指定日より後の、次の日本の祝日・休日を調べる">
      <Arg
        name="date"
        description="基準日 YYYY-MM-DD。当日は含まない（省略時は日本時間の今日）"
      >
        <Type.PlainDate />
      </Arg>
      <Option name="count" alias="n" default={1} description="取得する件数">
        <Type.Number min={1} integer />
      </Option>
    </Argv>
  );
}
