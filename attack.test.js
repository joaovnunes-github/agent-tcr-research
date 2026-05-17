const assert = require("assert");
const { attack } = require("./attack");

function board(cards, face) {
  return { cards, ...(face ? { face } : {}) };
}

{
  const a = board([{ id: "a", attack: 3, health: 5 }]);
  const b = board([{ id: "b", attack: 2, health: 4 }]);
  const res = attack(a, "a", b, "b");
  assert.strictEqual(res.attackerBoard.cards[0].health, 3);
  assert.strictEqual(res.targetBoard.cards[0].health, 1);
}

{
  const a = board([{ id: "a", attack: 3, health: 5, tags: ["stealth"] }]);
  const b = board([], { id: "face", health: 10 });
  const res = attack(a, "a", b, "face");
  assert.strictEqual(res.attackerBoard.cards[0].tags.includes("stealth"), false);
  assert.strictEqual(res.targetBoard.face.health, 7);
}

{
  const a = board([{ id: "a", attack: 3, health: 5 }]);
  const b = board([{ id: "t", attack: 2, health: 4, tags: ["taunt"] }, { id: "x", attack: 1, health: 1 }]);
  assert.throws(() => attack(a, "a", b, "x"));
}

{
  const a = board([{ id: "a", attack: 3, health: 5 }]);
  const b = board([{ id: "f", attack: 2, health: 4, tags: ["flight"] }]);
  assert.throws(() => attack(a, "a", b, "f"));
  const a2 = board([{ id: "a", attack: 3, health: 5, tags: ["flight"] }]);
  const res = attack(a2, "a", b, "f");
  assert.strictEqual(res.targetBoard.cards[0].health, 1);
}

console.log("ok");
