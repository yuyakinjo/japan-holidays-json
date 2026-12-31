import { Arg, Argv, type ArgvDefinition, Type } from "decopin-cli";

export default function DefineArgv(): ArgvDefinition {
  return (
    <Argv description="指定日が日本の祝日・休日かを調べる">
      <Arg
        name="date"
        description="調べる日付 YYYY-MM-DD（省略時は日本時間の今日）"
      >
        <Type.PlainDate />
      </Arg>
    </Argv>
  );
}
