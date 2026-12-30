import type { Item } from "@questmaker/core";
import { type Column, DefinitionTab } from "./DefinitionTab";
import { CheckCell, TextCell } from "./fields";

const columns: Column<Item>[] = [
  {
    header: "Description",
    render: (item, edit) => (
      <TextCell
        label="Description"
        value={item.description}
        onChange={(value) => edit((draft) => void (draft.description = value))}
      />
    ),
  },
  {
    header: "Icon path",
    render: (item, edit) => (
      <TextCell
        label="Icon path"
        value={item.icon ?? ""}
        onChange={(value) => edit((draft) => void (draft.icon = value || undefined))}
      />
    ),
  },
  {
    header: "Key item",
    render: (item, edit) => (
      <CheckCell
        label="Key item"
        value={item.keyItem}
        onChange={(value) => edit((draft) => void (draft.keyItem = value))}
      />
    ),
  },
  {
    header: "Stackable",
    render: (item, edit) => (
      <CheckCell
        label="Stackable"
        value={item.stackable}
        onChange={(value) => edit((draft) => void (draft.stackable = value))}
      />
    ),
  },
];

export function ItemsTab() {
  return (
    <DefinitionTab
      list="items"
      title="Items"
      noun="item"
      hint="Things quests can give, take or ask for. Key items matter to the story."
      columns={columns}
      create={() => ({
        id: crypto.randomUUID(),
        name: "New item",
        description: "",
        keyItem: false,
        stackable: true,
      })}
    />
  );
}
