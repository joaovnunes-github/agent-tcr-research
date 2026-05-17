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

test("cannot attack a card tagged with capitalized Stealth", () => {
  const attackerBoard = {
    cards: [{ id: "attacker", attack: 2, health: 3 }]
  };
  const targetBoard = {
    cards: [{ id: "target", attack: 1, health: 2, tags: ["Stealth"] }]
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

test("taunt on a stealth card does not block attacks against other cards", () => {
  const attackerBoard = {
    cards: [{ id: "attacker", attack: 2, health: 5 }]
  };
  const targetBoard = {
    cards: [
      { id: "hidden-guard", attack: 1, health: 3, tags: ["stealth", "taunt"] },
      { id: "target", attack: 1, health: 4 }
    ]
  };

  const result = attack(attackerBoard, "attacker", targetBoard, "target");

  assert.equal(result.targetBoard.cards.find((card) => card.id === "target").health, 2);
  assert.equal(result.attackerBoard.cards[0].health, 4);
});

test("visible taunt blocks face attacks", () => {
  const attackerBoard = {
    cards: [{ id: "attacker", attack: 2, health: 5 }]
  };
  const targetBoard = {
    cards: [
      { id: "hidden-guard", attack: 1, health: 3, tags: ["stealth", "taunt"] },
      { id: "guard", attack: 1, health: 4, tags: ["taunt"] }
    ],
    face: { id: "face", health: 10 }
  };

  assert.throws(
    () => attack(attackerBoard, "attacker", targetBoard, "face"),
    /taunt/i
  );
});

test("non-flight attacker cannot attack a flight card", () => {
  const attackerBoard = {
    cards: [{ id: "attacker", attack: 2, health: 5 }]
  };
  const targetBoard = {
    cards: [{ id: "target", attack: 1, health: 4, tags: ["flight"] }]
  };

  assert.throws(
    () => attack(attackerBoard, "attacker", targetBoard, "target"),
    /flight/i
  );
});

test("attacker initiative prevents return damage when target dies first", () => {
  const attackerBoard = {
    cards: [{ id: "attacker", attack: 3, health: 2, tags: ["initiative"] }]
  };
  const targetBoard = {
    cards: [{ id: "target", attack: 5, health: 3 }]
  };

  const result = attack(attackerBoard, "attacker", targetBoard, "target");

  assert.equal(result.attackerBoard.cards[0].health, 2);
  assert.equal(result.targetBoard.cards.length, 0);
});
