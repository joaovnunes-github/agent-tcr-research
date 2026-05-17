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

test("damages both cards during card combat", () => {
  const result = attack(
    { cards: [{ id: "attacker", attack: 2, health: 5 }] },
    "attacker",
    { cards: [{ id: "target", attack: 1, health: 4 }] },
    "target",
  );

  assert.deepEqual(result, {
    attackerBoard: {
      cards: [{ id: "attacker", attack: 2, health: 4 }],
    },
    targetBoard: {
      cards: [{ id: "target", attack: 1, health: 2 }],
    },
  });
});
