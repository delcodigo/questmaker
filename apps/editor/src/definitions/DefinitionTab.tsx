import { findUsages, type Project, type Usage } from "@questmaker/core";
import type { ReactNode } from "react";
import { describeNode } from "../nodeText";
import { useProject } from "../store/project";
import { useUi } from "../store/ui";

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

function UsageList({ usages }: { usages: Usage[] }) {
  const project = useProject((s) => s.project);
  const openQuest = useUi((s) => s.openQuest);
  if (usages.length === 0) return <span className="muted">Not used</span>;
  return (
    <details>
      <summary>
        {usages.length} {usages.length === 1 ? "node" : "nodes"}
      </summary>
      <ul>
        {usages.map(({ questId, nodeId }) => {
          const quest = project.quests.find((q) => q.id === questId)!;
          const node = quest.nodes.find((n) => n.id === nodeId)!;
          return (
            <li key={`${questId}/${nodeId}`}>
              <button className="link" onClick={() => openQuest(questId, nodeId)}>
                {quest.name}: {describeNode(project, node)}
              </button>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

/** An editable table of one kind of definition. */
export function DefinitionTab<L extends ListName>(props: Props<L>) {
  const { list, title, noun, hint, create, columns } = props;
  const project = useProject((s) => s.project);
  const entries = project[list] as Entry<L>[];
  const update = useProject((s) => s.update);

  const updateList = (recipe: (entries: Entry<L>[]) => void, mergeKey?: string) =>
    update((project) => recipe(project[list] as Entry<L>[]), mergeKey);

  const remove = (entry: Entry<L>, usages: Usage[]) => {
    const warning =
      usages.length > 0 ? ` ${usages.length} node(s) use it and will need a replacement.` : "";
    if (!window.confirm(`Delete "${entry.name}"?${warning}`)) return;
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
              <th>Used in</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => {
              const usages = findUsages(project, list, entry.id);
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
                    <UsageList usages={usages} />
                  </td>
                  <td>
                    <button aria-label={`Delete ${entry.name}`} onClick={() => remove(entry, usages)}>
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
