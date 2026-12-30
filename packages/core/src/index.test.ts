import { expect, it } from "vitest";
import { FORMAT_VERSION } from "./index";

it("exposes the format version", () => {
  expect(FORMAT_VERSION).toBe(1);
});
