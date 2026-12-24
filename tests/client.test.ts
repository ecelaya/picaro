import { expect, it } from "vitest";
import { startingLevel } from "@/components/client";

it("abre el primer nivel sin superar y, si no queda ninguno, el último", () => {
  const ids = ["a", "b", "c"];
  expect(startingLevel(ids, [])).toBe("a");
  expect(startingLevel(ids, ["a"])).toBe("b");
  expect(startingLevel(ids, ["a", "c"])).toBe("b");
  expect(startingLevel(ids, ["c", "b", "a"])).toBe("c");
  expect(startingLevel(ids, ["otro"])).toBe("a");
});
