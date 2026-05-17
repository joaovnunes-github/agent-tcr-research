const assert = require("node:assert/strict");
const test = require("node:test");

const { attack } = require("../index");

test("attacks face without mutating inputs and preserves face fields", () => {
  const attackerBoard = {
    cards: [{ id: "a", attack: 3, health: 2, tags: ["stealth"], custom: "kept" }]
  };
  const targetBoard = {
    cards: [],
    face: { id: "face", health: 2, weapon: { attack: 9 } }
  };

  const result = attack(attackerBoard, "a", targetBoard, "face");

  assert.deepEqual(result.attackerBoard, {
    cards: [{ id: "a", attack: 3, health: 2, tags: [], custom: "kept" }]
  });
  assert.deepEqual(result.targetBoard, {
    cards: [],
    face: { id: "face", health: -1, weapon: { attack: 9 } }
  });
  assert.deepEqual(attackerBoard.cards[0].tags, ["stealth"]);
  assert.equal(targetBoard.face.health, 2);
  assert.notEqual(result.attackerBoard, attackerBoard);
  assert.notEqual(result.attackerBoard.cards[0], attackerBoard.cards[0]);
  assert.notEqual(result.targetBoard.face, targetBoard.face);
});

test("resolves simultaneous card combat and removes dead cards", () => {
  const attackerBoard = {
    cards: [
      { id: "a", attack: 2, health: 3 },
      { id: "backup", attack: 1, health: 1 }
    ]
  };
  const targetBoard = {
    cards: [
      { id: "target", attack: 3, health: 2 },
      { id: "other", attack: 1, health: 1 }
    ]
  };

  const result = attack(attackerBoard, "a", targetBoard, "target");

  assert.deepEqual(result.attackerBoard.cards, [{ id: "backup", attack: 1, health: 1 }]);
  assert.deepEqual(result.targetBoard.cards, [{ id: "other", attack: 1, health: 1 }]);
  assert.deepEqual(attackerBoard.cards, [
    { id: "a", attack: 2, health: 3 },
    { id: "backup", attack: 1, health: 1 }
  ]);
  assert.deepEqual(targetBoard.cards, [
    { id: "target", attack: 3, health: 2 },
    { id: "other", attack: 1, health: 1 }
  ]);
});

test("attacker initiative prevents return damage when target dies", () => {
  const result = attack(
    { cards: [{ id: "a", attack: 5, health: 2, tags: ["initiative"] }] },
    "a",
    { cards: [{ id: "target", attack: 10, health: 5 }] },
    "target"
  );

  assert.deepEqual(result.attackerBoard.cards, [
    { id: "a", attack: 5, health: 2, tags: ["initiative"] }
  ]);
  assert.deepEqual(result.targetBoard.cards, []);
});

test("target initiative prevents attack damage when attacker dies", () => {
  const result = attack(
    { cards: [{ id: "a", attack: 10, health: 3 }] },
    "a",
    { cards: [{ id: "target", attack: 3, health: 4, tags: ["initiative"] }] },
    "target"
  );

  assert.deepEqual(result.attackerBoard.cards, []);
  assert.deepEqual(result.targetBoard.cards, [
    { id: "target", attack: 3, health: 4, tags: ["initiative"] }
  ]);
});

test("initiative cancels when both cards have initiative", () => {
  const result = attack(
    { cards: [{ id: "a", attack: 2, health: 4, tags: ["initiative"] }] },
    "a",
    { cards: [{ id: "target", attack: 1, health: 5, tags: ["initiative"] }] },
    "target"
  );

  assert.deepEqual(result.attackerBoard.cards, [
    { id: "a", attack: 2, health: 3, tags: ["initiative"] }
  ]);
  assert.deepEqual(result.targetBoard.cards, [
    { id: "target", attack: 1, health: 3, tags: ["initiative"] }
  ]);
});

test("stealth is removed after card combat only if the attacker survives", () => {
  const survivor = attack(
    { cards: [{ id: "a", attack: 1, health: 3, tags: ["stealth", "flight"] }] },
    "a",
    { cards: [{ id: "target", attack: 1, health: 3 }] },
    "target"
  );
  const dead = attack(
    { cards: [{ id: "a", attack: 1, health: 1, tags: ["stealth"] }] },
    "a",
    { cards: [{ id: "target", attack: 1, health: 3 }] },
    "target"
  );

  assert.deepEqual(survivor.attackerBoard.cards[0].tags, ["flight"]);
  assert.deepEqual(dead.attackerBoard.cards, []);
});

test("taunt blocks face and non-taunt targets but ignores stealth taunt cards", () => {
  const attackerBoard = { cards: [{ id: "a", attack: 1, health: 1 }] };
  const targetBoard = {
    cards: [
      { id: "guard", attack: 1, health: 2, tags: ["taunt"] },
      { id: "hidden-guard", attack: 1, health: 2, tags: ["taunt", "stealth"] },
      { id: "plain", attack: 1, health: 2 }
    ],
    face: { id: "face", health: 10 }
  };

  assert.throws(() => attack(attackerBoard, "a", targetBoard, "face"), /taunt/);
  assert.throws(() => attack(attackerBoard, "a", targetBoard, "plain"), /taunt/);
  assert.doesNotThrow(() => attack(attackerBoard, "a", targetBoard, "guard"));

  const onlyStealthTaunt = {
    cards: [{ id: "hidden-guard", attack: 1, health: 2, tags: ["taunt", "stealth"] }],
    face: { id: "face", health: 10 }
  };
  assert.doesNotThrow(() => attack(attackerBoard, "a", onlyStealthTaunt, "face"));
});

test("stealth and flight target restrictions are enforced", () => {
  assert.throws(
    () =>
      attack(
        { cards: [{ id: "a", attack: 1, health: 1, tags: ["flight"] }] },
        "a",
        { cards: [{ id: "hidden", attack: 1, health: 1, tags: ["stealth"] }] },
        "hidden"
      ),
    /stealth/
  );

  assert.throws(
    () =>
      attack(
        { cards: [{ id: "a", attack: 1, health: 1 }] },
        "a",
        { cards: [{ id: "flying", attack: 1, health: 1, tags: ["flight"] }] },
        "flying"
      ),
    /flight/
  );

  assert.doesNotThrow(() =>
    attack(
      { cards: [{ id: "a", attack: 1, health: 1, tags: ["flight"] }] },
      "a",
      { cards: [{ id: "flying", attack: 1, health: 1, tags: ["flight"] }] },
      "flying"
    )
  );
});

test("throws for missing attacker, missing card target, and missing face", () => {
  assert.throws(() => attack({ cards: [] }, "missing", { cards: [] }, "target"), /Attacker/);
  assert.throws(
    () => attack({ cards: [{ id: "a", attack: 1, health: 1 }] }, "a", { cards: [] }, "target"),
    /Target card/
  );
  assert.throws(
    () => attack({ cards: [{ id: "a", attack: 1, health: 1 }] }, "a", { cards: [] }, "face"),
    /face/
  );
});
