const assert = require("node:assert/strict");
const test = require("node:test");

const { attack } = require("../src/attack");

test("simultaneous card combat damages both cards and removes dead targets without mutating inputs", () => {
  const attackerBoard = {
    cards: [{ id: "attacker", attack: 3, health: 4, tags: ["stealth"], rarity: "rare" }],
  };
  const targetBoard = {
    cards: [{ id: "target", attack: 2, health: 3, shield: 1 }],
    face: { id: "face", health: 30 },
  };

  const result = attack(attackerBoard, "attacker", targetBoard, "target");

  assert.deepEqual(result, {
    attackerBoard: {
      cards: [{ id: "attacker", attack: 3, health: 2, tags: [], rarity: "rare" }],
    },
    targetBoard: {
      cards: [],
      face: { id: "face", health: 30 },
    },
  });
  assert.deepEqual(attackerBoard.cards[0], {
    id: "attacker",
    attack: 3,
    health: 4,
    tags: ["stealth"],
    rarity: "rare",
  });
  assert.deepEqual(targetBoard.cards[0], { id: "target", attack: 2, health: 3, shield: 1 });
});

test("face attacks damage only the face and preserve face fields", () => {
  const attackerBoard = {
    cards: [{ id: "attacker", attack: 8, health: 1 }],
  };
  const targetBoard = {
    cards: [{ id: "guard", attack: 2, health: 5 }],
    face: { id: "face", health: 3, weapon: { attack: 5 } },
  };

  const result = attack(attackerBoard, "attacker", targetBoard, "face");

  assert.deepEqual(result, {
    attackerBoard: {
      cards: [{ id: "attacker", attack: 8, health: 1 }],
    },
    targetBoard: {
      cards: [{ id: "guard", attack: 2, health: 5 }],
      face: { id: "face", health: -5, weapon: { attack: 5 } },
    },
  });
});

test("throws when the attacker or card target is missing", () => {
  assert.throws(
    () => attack({ cards: [] }, "missing", { cards: [{ id: "target", attack: 1, health: 1 }] }, "target"),
    /attackerId/
  );
  assert.throws(
    () =>
      attack(
        { cards: [{ id: "attacker", attack: 1, health: 1 }] },
        "attacker",
        { cards: [] },
        "missing"
      ),
    /targetId/
  );
});

test("visible taunt blocks face and non-taunt targets while allowing taunt targets", () => {
  const attackerBoard = {
    cards: [{ id: "attacker", attack: 1, health: 5 }],
  };
  const targetBoard = {
    cards: [
      { id: "taunt", attack: 2, health: 3, tags: ["taunt"] },
      { id: "other", attack: 1, health: 3 },
    ],
    face: { id: "face", health: 30 },
  };

  assert.throws(() => attack(attackerBoard, "attacker", targetBoard, "face"), /taunt/);
  assert.throws(() => attack(attackerBoard, "attacker", targetBoard, "other"), /taunt/);

  assert.deepEqual(attack(attackerBoard, "attacker", targetBoard, "taunt"), {
    attackerBoard: {
      cards: [{ id: "attacker", attack: 1, health: 3 }],
    },
    targetBoard: {
      cards: [
        { id: "taunt", attack: 2, health: 2, tags: ["taunt"] },
        { id: "other", attack: 1, health: 3 },
      ],
      face: { id: "face", health: 30 },
    },
  });
});

test("stealth targets cannot be attacked and stealth taunt does not block face", () => {
  const attackerBoard = {
    cards: [{ id: "attacker", attack: 2, health: 5 }],
  };
  const targetBoard = {
    cards: [{ id: "hidden", attack: 3, health: 4, tags: ["stealth", "taunt"] }],
    face: { id: "face", health: 10 },
  };

  assert.throws(() => attack(attackerBoard, "attacker", targetBoard, "hidden"), /stealth/);
  assert.deepEqual(attack(attackerBoard, "attacker", targetBoard, "face"), {
    attackerBoard: {
      cards: [{ id: "attacker", attack: 2, health: 5 }],
    },
    targetBoard: {
      cards: [{ id: "hidden", attack: 3, health: 4, tags: ["stealth", "taunt"] }],
      face: { id: "face", health: 8 },
    },
  });
});

test("flight targets require a flight attacker", () => {
  const groundAttackerBoard = {
    cards: [{ id: "attacker", attack: 2, health: 5 }],
  };
  const flightAttackerBoard = {
    cards: [{ id: "attacker", attack: 2, health: 5, tags: ["flight"] }],
  };
  const targetBoard = {
    cards: [{ id: "flyer", attack: 1, health: 3, tags: ["flight"] }],
  };

  assert.throws(() => attack(groundAttackerBoard, "attacker", targetBoard, "flyer"), /flight/);
  assert.deepEqual(attack(flightAttackerBoard, "attacker", targetBoard, "flyer"), {
    attackerBoard: {
      cards: [{ id: "attacker", attack: 2, health: 4, tags: ["flight"] }],
    },
    targetBoard: {
      cards: [{ id: "flyer", attack: 1, health: 1, tags: ["flight"] }],
    },
  });
});

test("attacker initiative prevents return damage when the target dies first", () => {
  const attackerBoard = {
    cards: [{ id: "attacker", attack: 3, health: 2, tags: ["initiative"] }],
  };
  const targetBoard = {
    cards: [{ id: "target", attack: 10, health: 3 }],
  };

  assert.deepEqual(attack(attackerBoard, "attacker", targetBoard, "target"), {
    attackerBoard: {
      cards: [{ id: "attacker", attack: 3, health: 2, tags: ["initiative"] }],
    },
    targetBoard: {
      cards: [],
    },
  });
});

test("target initiative prevents attack damage when the attacker dies first", () => {
  const attackerBoard = {
    cards: [{ id: "attacker", attack: 10, health: 2 }],
  };
  const targetBoard = {
    cards: [{ id: "target", attack: 2, health: 5, tags: ["initiative"] }],
  };

  assert.deepEqual(attack(attackerBoard, "attacker", targetBoard, "target"), {
    attackerBoard: {
      cards: [],
    },
    targetBoard: {
      cards: [{ id: "target", attack: 2, health: 5, tags: ["initiative"] }],
    },
  });
});
