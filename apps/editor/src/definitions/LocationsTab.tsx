import type { Location } from "@questmaker/core";
import { type Column, DefinitionTab } from "./DefinitionTab";
import { TextCell } from "./fields";

const columns: Column<Location>[] = [
  {
    header: "Description",
    render: (location, edit) => (
      <TextCell
        label="Description"
        value={location.description}
        onChange={(value) => edit((draft) => void (draft.description = value))}
      />
    ),
  },
];

export function LocationsTab() {
  return (
    <DefinitionTab
      list="locations"
      title="Locations"
      noun="location"
      hint="Places that quests can send the player to."
      columns={columns}
      create={() => ({ id: crypto.randomUUID(), name: "New location", description: "" })}
    />
  );
}
