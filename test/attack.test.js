"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const attack = require("../attack");

function makeBoard(cards, face) {
  const board = { cards };
  if (face) {
    board.face = face;
  }
  return board;
}

test("attacks a face and removes stealth from the attacker", () => {
  const attackerBoard = makeBoard([
    { id: "a", attack: 3, health: 5, tags: ["stealth", "flight"], extra: true },
  ]);
  const targetBoard = makeBoard([], { id: "face", health: 10, weapon: "axe" });

  const result = attack(attackerBoard, "a", targetBoard, "face");

  assert.equal(result.targetBoard.face.health, 7);
  assert.equal(result.targetBoard.face.weapon, "axe");
  assert.deepEqual(result.attackerBoard.cards[0], {
    id: "a",
    attack: 3,
    health: 5,
    tags: ["flight"],
    extra: true,
  });
  assert.equal(attackerBoard.cards[0].tags[0], "stealth");
  assert.equal(targetBoard.face.health, 10);
});

test("throws when a taunt card is present and the target is not taunt", () => {
  const attackerBoard = makeBoard([
    { id: "a", attack: 3, health: 5 },
  ]);
  const targetBoard = makeBoard([
    { id: "t", attack: 2, health: 4, tags: ["taunt"] },
    { id: "x", attack: 2, health: 4 },
  ], { id: "face", health: 10 });

  assert.throws(() => attack(attackerBoard, "a", targetBoard, "x"));
  assert.throws(() => attack(attackerBoard, "a", targetBoard, "face"));
});

test("ignores taunt on stealth cards", () => {
  const attackerBoard = makeBoard([
    { id: "a", attack: 4, health: 5 },
  ]);
  const targetBoard = makeBoard([
    { id: "s", attack: 1, health: 2, tags: ["taunt", "stealth"] },
    { id: "x", attack: 2, health: 4 },
  ], { id: "face", health: 10 });

  const result = attack(attackerBoard, "a", targetBoard, "x");

  assert.equal(result.targetBoard.cards.length, 1);
  assert.equal(result.targetBoard.cards[0].id, "s");
});

test("blocks stealth targets and flight mismatches", () => {
  const attackerBoard = makeBoard([
    { id: "a", attack: 3, health: 5 },
  ]);

  assert.throws(() =>
    attack(
      attackerBoard,
      "a",
      makeBoard([{ id: "s", attack: 1, health: 2, tags: ["stealth"] }]),
      "s",
    ),
  );

  assert.throws(() =>
    attack(
      attackerBoard,
      "a",
      makeBoard([{ id: "f", attack: 1, health: 2, tags: ["flight"] }]),
      "f",
    ),
  );
});

test("resolves simultaneous combat without initiative", () => {
  const attackerBoard = makeBoard([
    { id: "a", attack: 3, health: 5, tags: ["stealth"] },
  ]);
  const targetBoard = makeBoard([
    { id: "t", attack: 2, health: 4 },
  ]);

  const result = attack(attackerBoard, "a", targetBoard, "t");

  assert.equal(result.attackerBoard.cards[0].health, 3);
  assert.deepEqual(result.attackerBoard.cards[0].tags, []);
  assert.equal(result.targetBoard.cards[0].health, 1);
});

test("applies attacker initiative first", () => {
  const attackerBoard = makeBoard([
    { id: "a", attack: 3, health: 5, tags: ["initiative", "stealth"] },
  ]);
  const targetBoard = makeBoard([
    { id: "t", attack: 5, health: 2 },
  ]);

  const result = attack(attackerBoard, "a", targetBoard, "t");

  assert.equal(result.targetBoard.cards.length, 0);
  assert.equal(result.attackerBoard.cards[0].health, 5);
  assert.deepEqual(result.attackerBoard.cards[0].tags, ["initiative"]);
});

test("applies target initiative first", () => {
  const attackerBoard = makeBoard([
    { id: "a", attack: 3, health: 5 },
  ]);
  const targetBoard = makeBoard([
    { id: "t", attack: 5, health: 2, tags: ["initiative"] },
  ]);

  const result = attack(attackerBoard, "a", targetBoard, "t");

  assert.equal(result.attackerBoard.cards.length, 0);
  assert.equal(result.targetBoard.cards[0].health, 2);
});

test("keeps both cards when both have initiative", () => {
  const attackerBoard = makeBoard([
    { id: "a", attack: 2, health: 5, tags: ["initiative"] },
  ]);
  const targetBoard = makeBoard([
    { id: "t", attack: 1, health: 4, tags: ["initiative"] },
  ]);

  const result = attack(attackerBoard, "a", targetBoard, "t");

  assert.equal(result.attackerBoard.cards[0].health, 4);
  assert.equal(result.targetBoard.cards[0].health, 2);
});

test("does not mutate inputs", () => {
  const attackerBoard = makeBoard([
    { id: "a", attack: 3, health: 5, tags: ["stealth"] },
  ]);
  const targetBoard = makeBoard([
    { id: "t", attack: 2, health: 4 },
  ], { id: "face", health: 10 });

  const attackerSnapshot = JSON.parse(JSON.stringify(attackerBoard));
  const targetSnapshot = JSON.parse(JSON.stringify(targetBoard));

  attack(attackerBoard, "a", targetBoard, "face");

  assert.deepEqual(attackerBoard, attackerSnapshot);
  assert.deepEqual(targetBoard, targetSnapshot);
});
