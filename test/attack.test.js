const assert = require("node:assert/strict");
const test = require("node:test");

const { attack } = require("../index");

test("throws when attacker is missing", () => {
  assert.throws(
    () => attack({ cards: [] }, "missing", { cards: [], face: { id: "face", health: 30 } }, "face"),
    /Attacker not found/
  );
});

test("throws when card target is missing", () => {
  assert.throws(
    () => attack({ cards: [{ id: "a", attack: 1, health: 1 }] }, "a", { cards: [] }, "missing"),
    /Target not found/
  );
});

test("deals simultaneous card combat damage and removes dead cards", () => {
  const attackerBoard = { cards: [{ id: "a", attack: 3, health: 2, name: "kept" }] };
  const targetBoard = { cards: [{ id: "t", attack: 2, health: 3 }] };

  const result = attack(attackerBoard, "a", targetBoard, "t");

  assert.deepEqual(result.attackerBoard.cards, []);
  assert.deepEqual(result.targetBoard.cards, []);
  assert.deepEqual(attackerBoard.cards[0], { id: "a", attack: 3, health: 2, name: "kept" });
  assert.deepEqual(targetBoard.cards[0], { id: "t", attack: 2, health: 3 });
});

test("damages face without return damage and preserves face fields", () => {
  const result = attack(
    { cards: [{ id: "a", attack: 5, health: 2 }] },
    "a",
    { cards: [], face: { id: "face", health: 3, weapon: { attack: 9 } } },
    "face"
  );

  assert.deepEqual(result.attackerBoard.cards, [{ id: "a", attack: 5, health: 2 }]);
  assert.deepEqual(result.targetBoard.face, {
    id: "face",
    health: -2,
    weapon: { attack: 9 }
  });
});

test("blocks stealth targets", () => {
  assert.throws(
    () =>
      attack(
        { cards: [{ id: "a", attack: 1, health: 1 }] },
        "a",
        { cards: [{ id: "t", attack: 1, health: 1, tags: ["stealth"] }] },
        "t"
      ),
    /stealth/
  );
});

test("blocks face and non-taunt attacks while active taunt exists", () => {
  const attackerBoard = { cards: [{ id: "a", attack: 1, health: 1 }] };
  const targetBoard = {
    cards: [
      { id: "taunt", attack: 1, health: 3, tags: ["taunt"] },
      { id: "plain", attack: 1, health: 3 }
    ],
    face: { id: "face", health: 30 }
  };

  assert.throws(() => attack(attackerBoard, "a", targetBoard, "face"), /taunt/);
  assert.throws(() => attack(attackerBoard, "a", targetBoard, "plain"), /taunt/);
});

test("ignores stealth taunt for taunt restriction but still blocks attacking it directly", () => {
  const attackerBoard = { cards: [{ id: "a", attack: 1, health: 1 }] };
  const targetBoard = {
    cards: [{ id: "hidden", attack: 1, health: 3, tags: ["taunt", "stealth"] }],
    face: { id: "face", health: 30 }
  };

  assert.equal(attack(attackerBoard, "a", targetBoard, "face").targetBoard.face.health, 29);
  assert.throws(() => attack(attackerBoard, "a", targetBoard, "hidden"), /stealth/);
});

test("applies flight targeting rules", () => {
  assert.throws(
    () =>
      attack(
        { cards: [{ id: "a", attack: 1, health: 1 }] },
        "a",
        { cards: [{ id: "t", attack: 1, health: 1, tags: ["flight"] }] },
        "t"
      ),
    /flight/
  );

  const result = attack(
    { cards: [{ id: "a", attack: 1, health: 3, tags: ["flight"] }] },
    "a",
    { cards: [{ id: "t", attack: 1, health: 3, tags: ["flight"] }] },
    "t"
  );

  assert.equal(result.attackerBoard.cards[0].health, 2);
  assert.equal(result.targetBoard.cards[0].health, 2);
});

test("removes stealth from attacking card after card or face attacks", () => {
  const cardResult = attack(
    { cards: [{ id: "a", attack: 1, health: 3, tags: ["stealth", "flight"] }] },
    "a",
    { cards: [{ id: "t", attack: 1, health: 3 }] },
    "t"
  );
  assert.deepEqual(cardResult.attackerBoard.cards[0].tags, ["flight"]);

  const faceResult = attack(
    { cards: [{ id: "a", attack: 1, health: 3, tags: ["stealth"] }] },
    "a",
    { cards: [], face: { id: "face", health: 30 } },
    "face"
  );
  assert.deepEqual(faceResult.attackerBoard.cards[0].tags, []);
});

test("attacker initiative prevents return damage if the target dies", () => {
  const result = attack(
    { cards: [{ id: "a", attack: 3, health: 2, tags: ["initiative"] }] },
    "a",
    { cards: [{ id: "t", attack: 9, health: 3 }] },
    "t"
  );

  assert.deepEqual(result.attackerBoard.cards, [
    { id: "a", attack: 3, health: 2, tags: ["initiative"] }
  ]);
  assert.deepEqual(result.targetBoard.cards, []);
});

test("target initiative prevents attack damage if the attacker dies", () => {
  const result = attack(
    { cards: [{ id: "a", attack: 9, health: 2 }] },
    "a",
    { cards: [{ id: "t", attack: 3, health: 3, tags: ["initiative"] }] },
    "t"
  );

  assert.deepEqual(result.attackerBoard.cards, []);
  assert.deepEqual(result.targetBoard.cards, [
    { id: "t", attack: 3, health: 3, tags: ["initiative"] }
  ]);
});

test("both cards having initiative resolves simultaneous damage", () => {
  const result = attack(
    { cards: [{ id: "a", attack: 3, health: 2, tags: ["initiative"] }] },
    "a",
    { cards: [{ id: "t", attack: 2, health: 3, tags: ["initiative"] }] },
    "t"
  );

  assert.deepEqual(result.attackerBoard.cards, []);
  assert.deepEqual(result.targetBoard.cards, []);
});
