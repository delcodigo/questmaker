import type { Project } from "@questmaker/core";
import type { ReactNode } from "react";
import { useProject } from "../store/project";

type ListName = "items" | "characters" | "variables" | "locations";
type Entry<L extends ListName> = Project[L][number];

export interface Column<T> {
  header: string;
  render(entry: T, edit: (recipe: (entry: T) => void) => void): ReactNode;
}

interface Props<L extends ListName> {
  list: L;
  title: string;
  /** What one entry is called, such as "item". */
  noun: string;
  hint: string;
  create(): Entry<L>;
  columns: Column<Entry<L>>[];
}

/** An editable table of one kind of definition. */
export function DefinitionTab<L extends ListName>(props: Props<L>) {
  const { list, title, noun, hint, create, columns } = props;
  const entries = useProject((s) => s.project[list]) as Entry<L>[];
  const update = useProject((s) => s.update);

  const updateList = (recipe: (entries: Entry<L>[]) => void, mergeKey?: string) =>
    update((project) => recipe(project[list] as Entry<L>[]), mergeKey);

  const remove = (entry: Entry<L>) => {
    if (!window.confirm(`Delete "${entry.name}"?`)) return;
    updateList((draft) => {
      draft.splice(
        draft.findIndex((e) => e.id === entry.id),
        1,
      );
    });
  };

  return (
    <section className="definitions">
      <header>
        <div>
          <h1>{title}</h1>
          <p className="muted">{hint}</p>
        </div>
        <button className="primary" onClick={() => updateList((draft) => void draft.push(create()))}>
          New {noun}
        </button>
      </header>
      {entries.length === 0 ? (
        <p className="muted">No {title.toLowerCase()} yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              {columns.map((c) => (
                <th key={c.header}>{c.header}</th>
              ))}
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => {
              const edit = (field: string) => (recipe: (entry: Entry<L>) => void) =>
                updateList(
                  (draft) => recipe(draft.find((e) => e.id === entry.id)!),
                  `${list}.${entry.id}.${field}`,
                );
              return (
                <tr key={entry.id}>
                  <td>
                    <input
                      aria-label="Name"
                      value={entry.name}
                      onChange={(event) => {
                        const { value } = event.target;
                        edit("name")((draft) => {
                          draft.name = value;
                        });
                      }}
                    />
                  </td>
                  {columns.map((c) => (
                    <td key={c.header}>{c.render(entry, edit(c.header))}</td>
                  ))}
                  <td>
                    <button aria-label={`Delete ${entry.name}`} onClick={() => remove(entry)}>
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
