import assert from "node:assert/strict";
import test from "node:test";

import { attack } from "../src/attack.js";

test("throws when the attacker is not on the attacker board", () => {
  assert.throws(
    () => attack({ cards: [] }, "missing", { cards: [] }, "target"),
    /attacker/i,
  );
});

test("throws when the target card is not on the target board", () => {
  assert.throws(
    () =>
      attack(
        { cards: [{ id: "attacker", attack: 1, health: 1 }] },
        "attacker",
        { cards: [] },
        "missing",
      ),
    /target/i,
  );
});
