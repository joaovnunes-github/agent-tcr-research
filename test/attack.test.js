const test = require('node:test');
const assert = require('node:assert/strict');

const { attack } = require('../src/attack');

test('attacking the face reduces its health and leaves the attacker in place', () => {
  const attackerBoard = {
    cards: [
      { id: 'a1', attack: 3, health: 5 }
    ]
  };
  const targetBoard = {
    cards: [],
    face: { id: 'face', health: 10, weapon: 'kept' }
  };

  const result = attack(attackerBoard, 'a1', targetBoard, 'face');

  assert.deepEqual(result.attackerBoard, attackerBoard);
  assert.deepEqual(result.targetBoard, {
    cards: [],
    face: { id: 'face', health: 7, weapon: 'kept' }
  });
});

test('throws when the target card id is missing', () => {
  const attackerBoard = {
    cards: [
      { id: 'a1', attack: 3, health: 5 }
    ]
  };
  const targetBoard = {
    cards: [
      { id: 't1', attack: 1, health: 2, tags: ['taunt'] }
    ],
    face: { id: 'face', health: 10 }
  };

  assert.throws(
    () => {
      attack(attackerBoard, 'a1', targetBoard, 'missing');
    },
    /target card not found/
  );
});

test('card combat applies simultaneous damage and removes dead cards', () => {
  const attackerBoard = {
    cards: [
      { id: 'a1', attack: 3, health: 2, role: 'attacker' }
    ]
  };
  const targetBoard = {
    cards: [
      { id: 't1', attack: 2, health: 3, role: 'target' }
    ]
  };

  const result = attack(attackerBoard, 'a1', targetBoard, 't1');

  assert.deepEqual(result.attackerBoard, { cards: [] });
  assert.deepEqual(result.targetBoard, { cards: [] });
  assert.deepEqual(attackerBoard, {
    cards: [
      { id: 'a1', attack: 3, health: 2, role: 'attacker' }
    ]
  });
  assert.deepEqual(targetBoard, {
    cards: [
      { id: 't1', attack: 2, health: 3, role: 'target' }
    ]
  });
});

test('attacker initiative prevents return damage when the target dies first', () => {
  const attackerBoard = {
    cards: [
      { id: 'a1', attack: 5, health: 4, tags: ['initiative'] }
    ]
  };
  const targetBoard = {
    cards: [
      { id: 't1', attack: 3, health: 4 }
    ]
  };

  const result = attack(attackerBoard, 'a1', targetBoard, 't1');

  assert.deepEqual(result.attackerBoard, {
    cards: [
      { id: 'a1', attack: 5, health: 4, tags: ['initiative'] }
    ]
  });
  assert.deepEqual(result.targetBoard, { cards: [] });
});

test('target initiative prevents attack damage when the attacker dies first', () => {
  const attackerBoard = {
    cards: [
      { id: 'a1', attack: 5, health: 4 }
    ]
  };
  const targetBoard = {
    cards: [
      { id: 't1', attack: 6, health: 4, tags: ['initiative'] }
    ]
  };

  const result = attack(attackerBoard, 'a1', targetBoard, 't1');

  assert.deepEqual(result.attackerBoard, { cards: [] });
  assert.deepEqual(result.targetBoard, {
    cards: [
      { id: 't1', attack: 6, health: 4, tags: ['initiative'] }
    ]
  });
});

test('stealth is removed from a surviving attacker after face combat', () => {
  const attackerBoard = {
    cards: [
      { id: 'a1', attack: 3, health: 5, tags: ['stealth'] }
    ]
  };
  const targetBoard = {
    cards: [],
    face: { id: 'face', health: 10 }
  };

  const result = attack(attackerBoard, 'a1', targetBoard, 'face');

  assert.deepEqual(result.attackerBoard, {
    cards: [
      { id: 'a1', attack: 3, health: 5, tags: [] }
    ]
  });
  assert.deepEqual(result.targetBoard, {
    cards: [],
    face: { id: 'face', health: 7 }
  });
});

test('taunt blocks face attacks and non-taunt targets', () => {
  const attackerBoard = {
    cards: [
      { id: 'a1', attack: 3, health: 5 }
    ]
  };
  const targetBoard = {
    cards: [
      { id: 't1', attack: 1, health: 2, tags: ['taunt'] },
      { id: 'n1', attack: 1, health: 2 }
    ],
    face: { id: 'face', health: 10 }
  };

  assert.throws(
    () => {
      attack(attackerBoard, 'a1', targetBoard, 'face');
    },
    /face attacks are blocked by taunt/
  );
  assert.throws(
    () => {
      attack(attackerBoard, 'a1', targetBoard, 'n1');
    },
    /target must be a taunt card/
  );
});

test('flight targets require a flight attacker', () => {
  const targetBoard = {
    cards: [
      { id: 't1', attack: 1, health: 2, tags: ['flight'] }
    ]
  };

  assert.throws(
    () => {
      attack(
        {
          cards: [
            { id: 'a1', attack: 3, health: 5 }
          ]
        },
        'a1',
        targetBoard,
        't1'
      );
    },
    /target is flight-protected/
  );

  const result = attack(
    {
      cards: [
        { id: 'a2', attack: 3, health: 5, tags: ['flight'] }
      ]
    },
    'a2',
    targetBoard,
    't1'
  );

  assert.deepEqual(result.attackerBoard, {
    cards: [
      { id: 'a2', attack: 3, health: 4, tags: ['flight'] }
    ]
  });
  assert.deepEqual(result.targetBoard, { cards: [] });
});

test('stealth taunt does not force attacks onto it', () => {
  const attackerBoard = {
    cards: [
      { id: 'a1', attack: 3, health: 5 }
    ]
  };
  const targetBoard = {
    cards: [
      { id: 's1', attack: 1, health: 2, tags: ['taunt', 'stealth'] },
      { id: 'n1', attack: 2, health: 3 }
    ],
    face: { id: 'face', health: 10 }
  };

  const result = attack(attackerBoard, 'a1', targetBoard, 'n1');

  assert.deepEqual(result.attackerBoard, {
    cards: [
      { id: 'a1', attack: 3, health: 3 }
    ]
  });
  assert.deepEqual(result.targetBoard, {
    cards: [
      { id: 's1', attack: 1, health: 2, tags: ['taunt', 'stealth'] }
    ],
    face: { id: 'face', health: 10 }
  });
});
