const test = require('node:test');
const assert = require('node:assert/strict');

const attack = require('./attack');

test('attacks the opposing face without return damage', () => {
  const attackerBoard = {
    cards: [{ id: 'a1', attack: 3, health: 5 }]
  };
  const targetBoard = {
    cards: [],
    face: { id: 'face', health: 10, weapon: 'keep' }
  };

  const result = attack(attackerBoard, 'a1', targetBoard, 'face');

  assert.deepEqual(result.attackerBoard, attackerBoard);
  assert.deepEqual(result.targetBoard, {
    cards: [],
    face: { id: 'face', health: 7, weapon: 'keep' }
  });
});

test('removes stealth after a face attack', () => {
  const result = attack(
    { cards: [{ id: 'a1', attack: 2, health: 4, tags: ['stealth'] }] },
    'a1',
    { cards: [], face: { id: 'face', health: 5 } },
    'face'
  );

  assert.deepEqual(result.attackerBoard.cards[0], { id: 'a1', attack: 2, health: 4, tags: [] });
  assert.equal(result.targetBoard.face.health, 3);
});

test('rejects attacking through taunt', () => {
  assert.throws(
    () =>
      attack(
        { cards: [{ id: 'a1', attack: 2, health: 4 }] },
        'a1',
        {
          cards: [
            { id: 't1', attack: 1, health: 2, tags: ['taunt'] },
            { id: 'n1', attack: 1, health: 2 }
          ],
          face: { id: 'face', health: 5 }
        },
        'face'
      ),
    /illegal target/
  );
});

test('initiative lets an attacker survive by striking first', () => {
  const result = attack(
    { cards: [{ id: 'a1', attack: 3, health: 4, tags: ['initiative'] }] },
    'a1',
    { cards: [{ id: 'b1', attack: 5, health: 2 }], face: { id: 'face', health: 9 } },
    'b1'
  );

  assert.deepEqual(result.attackerBoard.cards, [{ id: 'a1', attack: 3, health: 4, tags: ['initiative'] }]);
  assert.deepEqual(result.targetBoard.cards, []);
});

test('initiative on both cards cancels out', () => {
  const result = attack(
    { cards: [{ id: 'a1', attack: 3, health: 4, tags: ['initiative'] }] },
    'a1',
    { cards: [{ id: 'b1', attack: 2, health: 4, tags: ['initiative'] }], face: { id: 'face', health: 9 } },
    'b1'
  );

  assert.deepEqual(result.attackerBoard.cards, [{ id: 'a1', attack: 3, health: 2, tags: ['initiative'] }]);
  assert.deepEqual(result.targetBoard.cards, [{ id: 'b1', attack: 2, health: 1, tags: ['initiative'] }]);
});
