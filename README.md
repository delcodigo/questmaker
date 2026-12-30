# Questmaker

A visual quest designer. Lay out objectives, dialogue, and branching choices on an
infinite canvas, then playtest them with a debugger that can step forward, step
back, and change the player's state at any point.

> **Status:** in development. The definition tabs, the quest runner, and adding,
> moving, and deleting nodes work. Connecting nodes, editing their contents, and the
> playtest debugger are not in the editor yet.

## Features

### Quest canvas

Each quest is a graph on an infinite canvas, with dialogue and objectives side by side.

| Group | Nodes |
| --- | --- |
| Flow | Start, Condition, Split (parallel), Join (all/any), End (complete/fail) |
| Dialogue | Dialogue, Choice |
| Quest | Objective (talk, collect, reach, defeat, custom), Action (give/take item, set variable) |

### Definition tabs

Items (including key items), characters, variables, and locations are defined once
per project and shared by every quest. Nodes refer to them rather than using free text.

### Linked quests

Quests affect each other through flags: one quest sets a flag, and another reads it
to unlock, branch, or change its dialogue.

### Playtest debugger

- Step forward one node at a time, or run until the player has to act
- Step back through everything that happened
- Edit the player's inventory and flags at any point, then carry on from there
- See the active nodes and the path taken on the canvas

### Later

Validation (dead ends, unreachable nodes, missing references), JSON export, and
collapsible node groups.

## Getting started

Requires Node.js 24 and npm.

```sh
npm install
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the editor in development mode |
| `npm run build` | Type-check and build the editor |
| `npm run typecheck` | Type-check every package |
| `npm test` | Run the tests |

## Structure

```
apps/editor      React app: canvas, definition tabs, playtest UI
packages/core    UI-free TypeScript: project format and quest runner
```

`core` must not depend on the editor or the browser, so quest logic can be tested
on its own and reused outside the editor.

## Open questions

- Which game engine, if any, should the export target?
- Is this for one game or a general tool?
- Does player state need built-in stats, or are number variables enough?
- After stepping back and making a change, is the old future discarded or kept for comparison?

## License

[MIT](LICENSE)
