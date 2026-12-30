import type { Variable, VariableType } from "@questmaker/core";
import { type Column, DefinitionTab } from "./DefinitionTab";
import { CheckCell, NumberCell, TextCell } from "./fields";

const DEFAULTS = { boolean: false, number: 0, text: "" } satisfies Record<VariableType, unknown>;

const columns: Column<Variable>[] = [
  {
    header: "Type",
    render: (variable, edit) => (
      <select
        aria-label="Type"
        value={variable.type}
        onChange={(event) => {
          const type = event.target.value as VariableType;
          edit((draft) => void Object.assign(draft, { type, default: DEFAULTS[type] }));
        }}
      >
        <option value="boolean">Flag (yes/no)</option>
        <option value="number">Number</option>
        <option value="text">Text</option>
      </select>
    ),
  },
  {
    header: "Starts as",
    render: (variable, edit) => {
      const props = {
        label: "Starts as",
        onChange: (value: Variable["default"]) => edit((draft) => void (draft.default = value)),
      };
      switch (variable.type) {
        case "boolean":
          return <CheckCell {...props} value={variable.default} />;
        case "number":
          return <NumberCell {...props} value={variable.default} />;
        case "text":
          return <TextCell {...props} value={variable.default} />;
      }
    },
  },
];

export function VariablesTab() {
  return (
    <DefinitionTab
      list="variables"
      title="Variables"
      noun="variable"
      hint="Flags and values shared by every quest. Quests affect each other through them."
      columns={columns}
      create={() => ({
        id: crypto.randomUUID(),
        name: "New flag",
        type: "boolean",
        default: false,
      })}
    />
  );
}
