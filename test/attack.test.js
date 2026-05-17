import assert from "node:assert/strict";
import test from "node:test";

import { attack } from "../src/attack.js";

test("throws when the attacker is not on the attacker board", () => {
  assert.throws(
    () => attack({ cards: [] }, "missing", { cards: [] }, "target"),
    /attacker/i,
  );
});
