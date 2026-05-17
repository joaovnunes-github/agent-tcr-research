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

test("stealth attacker loses stealth after attacking face", () => {
  const attackerBoard = {
    cards: [{ id: "attacker", attack: 2, health: 3, tags: ["stealth"] }]
  };
  const targetBoard = {
    cards: [],
    face: { id: "face", health: 10 }
  };

  const result = attack(attackerBoard, "attacker", targetBoard, "face");

  assert.deepEqual(result.attackerBoard.cards[0].tags, []);
  assert.equal(result.targetBoard.face.health, 8);
});
