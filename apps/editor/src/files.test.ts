import { expect, it } from "vitest";
import { fileName } from "./files";

it("turns project names into file names", () => {
  expect(fileName("My Quest: Part 2!")).toBe("my-quest-part-2.quest.json");
  expect(fileName("Misión")).toBe("misión.quest.json");
  expect(fileName("  ")).toBe("project.quest.json");
});
