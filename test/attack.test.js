const test = require('node:test');
const assert = require('node:assert/strict');

const { attack } = require('../attack');

test('stealth prevents direct attacks', () => {
  const attackerBoard = {
    cards: [
      { id: 'attacker', attack: 3, health: 5 },
    ],
  };
  const targetBoard = {
    cards: [
      { id: 'target', attack: 2, health: 4, tags: ['stealth'] },
    ],
    face: { id: 'face', health: 10 },
  };

  assert.throws(() => attack(attackerBoard, 'attacker', targetBoard, 'target'));
});

test('stealth is removed after a face attack and inputs stay unchanged', () => {
  const attackerBoard = {
    cards: [
      { id: 'attacker', attack: 3, health: 5, tags: ['stealth'] },
    ],
  };
  const targetBoard = {
    cards: [],
    face: { id: 'face', health: 10, weapon: 'sword' },
  };

  const result = attack(attackerBoard, 'attacker', targetBoard, 'face');

  assert.deepStrictEqual(attackerBoard.cards[0].tags, ['stealth']);
  assert.equal(targetBoard.face.health, 10);
  assert.deepStrictEqual(result.attackerBoard.cards[0].tags, []);
  assert.equal(result.targetBoard.face.health, 7);
  assert.equal(result.targetBoard.face.weapon, 'sword');
});

test('taunt forces attacks onto taunt cards and ignores stealth taunts', () => {
  const attackerBoard = {
    cards: [
      { id: 'attacker', attack: 3, health: 5 },
    ],
  };

  const tauntBoard = {
    cards: [
      { id: 'taunt', attack: 1, health: 2, tags: ['taunt'] },
      { id: 'other', attack: 1, health: 2 },
    ],
    face: { id: 'face', health: 10 },
  };

  assert.throws(() => attack(attackerBoard, 'attacker', tauntBoard, 'face'));
  assert.throws(() => attack(attackerBoard, 'attacker', tauntBoard, 'other'));

  const stealthTauntBoard = {
    cards: [
      { id: 'taunt', attack: 1, health: 2, tags: ['taunt', 'stealth'] },
    ],
    face: { id: 'face', health: 10 },
  };

  const result = attack(attackerBoard, 'attacker', stealthTauntBoard, 'face');
  assert.equal(result.targetBoard.face.health, 7);
});

test('flight blocks non-flight attackers', () => {
  const attackerBoard = {
    cards: [
      { id: 'attacker', attack: 3, health: 5 },
    ],
  };
  const targetBoard = {
    cards: [
      { id: 'target', attack: 2, health: 4, tags: ['flight'] },
    ],
    face: { id: 'face', health: 10 },
  };

  assert.throws(() => attack(attackerBoard, 'attacker', targetBoard, 'target'));
});

test('initiative changes the damage order', () => {
  const attackerFirstBoard = {
    cards: [
      { id: 'attacker', attack: 3, health: 5, tags: ['initiative'] },
    ],
  };
  const attackerFirstTarget = {
    cards: [
      { id: 'target', attack: 2, health: 3 },
    ],
  };

  const attackerFirstResult = attack(attackerFirstBoard, 'attacker', attackerFirstTarget, 'target');
  assert.equal(attackerFirstResult.attackerBoard.cards[0].health, 5);
  assert.equal(attackerFirstResult.targetBoard.cards.length, 0);

  const targetFirstBoard = {
    cards: [
      { id: 'attacker', attack: 3, health: 2 },
    ],
  };
  const targetFirstTarget = {
    cards: [
      { id: 'target', attack: 5, health: 4, tags: ['initiative'] },
    ],
  };

  const targetFirstResult = attack(targetFirstBoard, 'attacker', targetFirstTarget, 'target');
  assert.equal(targetFirstResult.attackerBoard.cards.length, 0);
  assert.equal(targetFirstResult.targetBoard.cards[0].health, 4);
});

test('simultaneous combat removes both dead cards', () => {
  const attackerBoard = {
    cards: [
      { id: 'attacker', attack: 2, health: 2 },
    ],
  };
  const targetBoard = {
    cards: [
      { id: 'target', attack: 2, health: 2 },
    ],
  };

  const result = attack(attackerBoard, 'attacker', targetBoard, 'target');

  assert.equal(result.attackerBoard.cards.length, 0);
  assert.equal(result.targetBoard.cards.length, 0);
});
