import test from 'node:test';
import assert from 'node:assert/strict';
import { attack } from '../src/attack.js';

test('stealth cards cannot be attacked', () => {
  assert.throws(
    () =>
      attack(
        { cards: [{ id: 'a', attack: 2, health: 3 }] },
        'a',
        { cards: [{ id: 't', attack: 1, health: 2, tags: ['stealth'] }] },
        't'
      ),
    /stealth/i
  );
});

test('stealth is removed from an attacking card after combat', () => {
  const result = attack(
    {
      cards: [{ id: 'a', attack: 2, health: 3, tags: ['stealth'] }]
    },
    'a',
    {
      cards: [],
      face: { id: 'face', health: 10 }
    },
    'face'
  );

  assert.deepEqual(result.attackerBoard.cards[0].tags, undefined);
  assert.equal(result.targetBoard.face.health, 8);
});

test('stealth on a taunt card does not force targeting', () => {
  const result = attack(
    { cards: [{ id: 'a', attack: 2, health: 3 }] },
    'a',
    {
      cards: [
        { id: 't', attack: 1, health: 2, tags: ['stealth', 'taunt'] },
        { id: 'n', attack: 1, health: 2 }
      ],
      face: { id: 'face', health: 10 }
    },
    'face'
  );

  assert.equal(result.targetBoard.face.health, 8);
});
