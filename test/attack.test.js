const assert = require("node:assert/strict");
const test = require("node:test");

const { attack } = require("../src/attack");

test("card attacks face without mutating input boards", () => {
  const attackerBoard = {
    cards: [{ id: "a1", attack: 3, health: 2 }],
  };
  const targetBoard = {
    cards: [],
    face: { id: "face", health: 10, weapon: { attack: 1 } },
  };

  const result = attack(attackerBoard, "a1", targetBoard, "face");

  assert.deepEqual(result, {
    attackerBoard: {
      cards: [{ id: "a1", attack: 3, health: 2 }],
    },
    targetBoard: {
      cards: [],
      face: { id: "face", health: 7, weapon: { attack: 1 } },
    },
  });
  assert.equal(targetBoard.face.health, 10);
});

test("card combat deals simultaneous damage and removes dead cards", () => {
  const attackerBoard = {
    cards: [
      { id: "a1", attack: 3, health: 2 },
      { id: "a2", attack: 1, health: 4 },
    ],
  };
  const targetBoard = {
    cards: [{ id: "t1", attack: 2, health: 3 }],
  };

  const result = attack(attackerBoard, "a1", targetBoard, "t1");

  assert.deepEqual(result, {
    attackerBoard: {
      cards: [{ id: "a2", attack: 1, health: 4 }],
    },
    targetBoard: {
      cards: [],
    },
  });
  assert.deepEqual(attackerBoard.cards[0], { id: "a1", attack: 3, health: 2 });
  assert.deepEqual(targetBoard.cards[0], { id: "t1", attack: 2, health: 3 });
});

test("validates attacker, target, taunt, stealth, and flight legality", () => {
  assert.throws(() => attack({ cards: [] }, "missing", { cards: [] }, "face"));
  assert.throws(() =>
    attack(
      { cards: [{ id: "a1", attack: 1, health: 1 }] },
      "a1",
      { cards: [] },
      "missing",
    ),
  );
  assert.throws(() =>
    attack(
      { cards: [{ id: "a1", attack: 1, health: 1 }] },
      "a1",
      { cards: [{ id: "t1", attack: 1, health: 1, tags: ["stealth"] }] },
      "t1",
    ),
  );
  assert.throws(() =>
    attack(
      { cards: [{ id: "a1", attack: 1, health: 1 }] },
      "a1",
      {
        cards: [
          { id: "taunt", attack: 1, health: 2, tags: ["taunt"] },
          { id: "other", attack: 1, health: 2 },
        ],
        face: { id: "face", health: 10 },
      },
      "other",
    ),
  );
  assert.throws(() =>
    attack(
      { cards: [{ id: "a1", attack: 1, health: 1 }] },
      "a1",
      {
        cards: [{ id: "taunt", attack: 1, health: 2, tags: ["taunt"] }],
        face: { id: "face", health: 10 },
      },
      "face",
    ),
  );
  assert.throws(() =>
    attack(
      { cards: [{ id: "a1", attack: 1, health: 1 }] },
      "a1",
      { cards: [{ id: "flight", attack: 1, health: 2, tags: ["flight"] }] },
      "flight",
    ),
  );

  assert.doesNotThrow(() =>
    attack(
      { cards: [{ id: "a1", attack: 1, health: 1, tags: ["flight"] }] },
      "a1",
      { cards: [{ id: "flight", attack: 0, health: 2, tags: ["flight"] }] },
      "flight",
    ),
  );
  assert.doesNotThrow(() =>
    attack(
      { cards: [{ id: "a1", attack: 1, health: 1 }] },
      "a1",
      {
        cards: [{ id: "hiddenTaunt", attack: 0, health: 2, tags: ["taunt", "stealth"] }],
        face: { id: "face", health: 10 },
      },
      "face",
    ),
  );
});

test("removes stealth from a surviving attacker after attacking", () => {
  const result = attack(
    { cards: [{ id: "a1", attack: 2, health: 5, tags: ["stealth", "flight"] }] },
    "a1",
    { cards: [{ id: "t1", attack: 1, health: 4 }] },
    "t1",
  );

  assert.deepEqual(result.attackerBoard.cards, [
    { id: "a1", attack: 2, health: 4, tags: ["flight"] },
  ]);
  assert.deepEqual(result.targetBoard.cards, [{ id: "t1", attack: 1, health: 2 }]);
});

test("initiative prevents return damage when the first striker kills its target", () => {
  assert.deepEqual(
    attack(
      { cards: [{ id: "a1", attack: 3, health: 2, tags: ["initiative"] }] },
      "a1",
      { cards: [{ id: "t1", attack: 5, health: 3 }] },
      "t1",
    ).attackerBoard.cards,
    [{ id: "a1", attack: 3, health: 2, tags: ["initiative"] }],
  );

  assert.deepEqual(
    attack(
      { cards: [{ id: "a1", attack: 3, health: 2 }] },
      "a1",
      { cards: [{ id: "t1", attack: 2, health: 5, tags: ["initiative"] }] },
      "t1",
    ).targetBoard.cards,
    [{ id: "t1", attack: 2, health: 5, tags: ["initiative"] }],
  );
});

test("removes stealth from attacker after attacking face", () => {
  const result = attack(
    { cards: [{ id: "a1", attack: 4, health: 3, tags: ["stealth"] }] },
    "a1",
    { cards: [], face: { id: "face", health: 2 } },
    "face",
  );

  assert.deepEqual(result.attackerBoard.cards, [
    { id: "a1", attack: 4, health: 3, tags: [] },
  ]);
  assert.equal(result.targetBoard.face.health, -2);
});
