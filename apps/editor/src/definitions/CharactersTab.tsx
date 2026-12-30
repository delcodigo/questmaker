import type { Character } from "@questmaker/core";
import { type Column, DefinitionTab } from "./DefinitionTab";
import { TextCell } from "./fields";

const columns: Column<Character>[] = [
  {
    header: "Color",
    render: (character, edit) => (
      <input
        type="color"
        aria-label="Color"
        value={character.color}
        onChange={(event) => {
          const { value } = event.target;
          edit((draft) => void (draft.color = value));
        }}
      />
    ),
  },
  {
    header: "Portrait path",
    render: (character, edit) => (
      <TextCell
        label="Portrait path"
        value={character.portrait ?? ""}
        onChange={(value) => edit((draft) => void (draft.portrait = value || undefined))}
      />
    ),
  },
];

export function CharactersTab() {
  return (
    <DefinitionTab
      list="characters"
      title="Characters"
      noun="character"
      hint="Everyone who speaks in dialogue, and enemies to defeat."
      columns={columns}
      create={() => ({ id: crypto.randomUUID(), name: "New character", color: "#8e5bd0" })}
    />
  );
}
