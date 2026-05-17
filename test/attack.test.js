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

test("removes cards reduced to zero health or lower", () => {
  const result = attack(
    { cards: [{ id: "attacker", attack: 3, health: 2 }] },
    "attacker",
    { cards: [{ id: "target", attack: 2, health: 3 }] },
    "target",
  );

  assert.deepEqual(result, {
    attackerBoard: { cards: [] },
    targetBoard: { cards: [] },
  });
});

test("damages face without return damage and preserves face fields", () => {
  const result = attack(
    { cards: [{ id: "attacker", attack: 3, health: 2 }] },
    "attacker",
    { cards: [], face: { id: "face", health: 1, weapon: "ignored" } },
    "face",
  );

  assert.deepEqual(result, {
    attackerBoard: {
      cards: [{ id: "attacker", attack: 3, health: 2 }],
    },
    targetBoard: {
      cards: [],
      face: { id: "face", health: -2, weapon: "ignored" },
    },
  });
});

test("throws when attacking a stealth card", () => {
  assert.throws(
    () =>
      attack(
        { cards: [{ id: "attacker", attack: 1, health: 1 }] },
        "attacker",
        { cards: [{ id: "target", attack: 1, health: 1, tags: ["stealth"] }] },
        "target",
      ),
    /stealth/i,
  );
});

test("removes stealth from an attacker after it attacks a card", () => {
  const result = attack(
    {
      cards: [
        { id: "attacker", attack: 2, health: 5, tags: ["stealth", "flight"] },
      ],
    },
    "attacker",
    { cards: [{ id: "target", attack: 1, health: 4 }] },
    "target",
  );

  assert.deepEqual(result.attackerBoard.cards[0].tags, ["flight"]);
});

test("removes stealth from an attacker after it attacks face", () => {
  const result = attack(
    { cards: [{ id: "attacker", attack: 2, health: 5, tags: ["stealth"] }] },
    "attacker",
    { cards: [], face: { id: "face", health: 10 } },
    "face",
  );

  assert.deepEqual(result.attackerBoard.cards[0].tags, []);
});

test("throws when attacking face while a visible taunt card exists", () => {
  assert.throws(
    () =>
      attack(
        { cards: [{ id: "attacker", attack: 1, health: 1 }] },
        "attacker",
        {
          cards: [{ id: "taunt", attack: 1, health: 1, tags: ["taunt"] }],
          face: { id: "face", health: 10 },
        },
        "face",
      ),
    /taunt/i,
  );
});

test("throws when attacking a non-taunt card while visible taunt exists", () => {
  assert.throws(
    () =>
      attack(
        { cards: [{ id: "attacker", attack: 1, health: 1 }] },
        "attacker",
        {
          cards: [
            { id: "taunt", attack: 1, health: 1, tags: ["taunt"] },
            { id: "target", attack: 1, health: 1 },
          ],
        },
        "target",
      ),
    /taunt/i,
  );
});

test("throws when a non-flight attacker attacks a flight card", () => {
  assert.throws(
    () =>
      attack(
        { cards: [{ id: "attacker", attack: 1, health: 1 }] },
        "attacker",
        { cards: [{ id: "target", attack: 1, health: 1, tags: ["flight"] }] },
        "target",
      ),
    /flight/i,
  );
});

test("prevents return damage when attacker initiative kills the target", () => {
  const result = attack(
    { cards: [{ id: "attacker", attack: 3, health: 2, tags: ["initiative"] }] },
    "attacker",
    { cards: [{ id: "target", attack: 2, health: 3 }] },
    "target",
  );

  assert.deepEqual(result, {
    attackerBoard: {
      cards: [{ id: "attacker", attack: 3, health: 2, tags: ["initiative"] }],
    },
    targetBoard: { cards: [] },
  });
});

test("prevents attacker damage when target initiative kills the attacker", () => {
  const result = attack(
    { cards: [{ id: "attacker", attack: 3, health: 2 }] },
    "attacker",
    { cards: [{ id: "target", attack: 2, health: 2, tags: ["initiative"] }] },
    "target",
  );

  assert.deepEqual(result, {
    attackerBoard: { cards: [] },
    targetBoard: {
      cards: [{ id: "target", attack: 2, health: 2, tags: ["initiative"] }],
    },
  });
});

test("exports attack from the root attack module", async () => {
  const api = await import("../attack.js");

  assert.equal(api.attack, attack);
});
