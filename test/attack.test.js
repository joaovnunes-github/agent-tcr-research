import assert from "node:assert/strict";
import { test } from "node:test";

import { attack } from "../src/attack.js";

test("cannot attack a stealth card", () => {
  const attackerBoard = {
    cards: [{ id: "attacker", attack: 2, health: 3 }]
  };
  const targetBoard = {
    cards: [{ id: "target", attack: 1, health: 2, tags: ["stealth"] }]
  };

  assert.throws(
    () => attack(attackerBoard, "attacker", targetBoard, "target"),
    /stealth/i
  );
});
