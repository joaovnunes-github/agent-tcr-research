function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attackerIndex = findCardIndex(attackerBoard.cards, attackerId);
  if (attackerIndex === -1) {
    throw new Error(`Attacker card not found: ${attackerId}`);
  }

  const targetIsFace = targetId === 'face';
  const targetIndex = targetIsFace ? -1 : findCardIndex(targetBoard.cards, targetId);
  if (!targetIsFace && targetIndex === -1) {
    throw new Error(`Target card not found: ${targetId}`);
  }

  if (targetIsFace && !targetBoard.face) {
    throw new Error('Target face not found');
  }

  const attacker = attackerBoard.cards[attackerIndex];
  const target = targetIsFace ? targetBoard.face : targetBoard.cards[targetIndex];
  const attackerHasFlight = hasTag(attacker, 'flight');
  const attackerHasStealth = hasTag(attacker, 'stealth');
  const targetHasStealth = !targetIsFace && hasTag(target, 'stealth');
  const targetHasFlight = !targetIsFace && hasTag(target, 'flight');
  const activeTauntCards = targetBoard.cards.filter((card) => hasTag(card, 'taunt') && !hasTag(card, 'stealth'));

  if (targetHasStealth) {
    throw new Error('Target card has stealth');
  }

  if (targetHasFlight && !attackerHasFlight) {
    throw new Error('Target card has flight');
  }

  if (activeTauntCards.length > 0) {
    if (targetIsFace) {
      throw new Error('Target board has taunt');
    }

    const targetIsActiveTaunt = activeTauntCards.some((card) => card.id === targetId);
    if (!targetIsActiveTaunt) {
      throw new Error('Target board has taunt');
    }
  }

  const nextAttackerBoard = cloneBoard(attackerBoard);
  const nextTargetBoard = cloneBoard(targetBoard);
  const nextAttacker = nextAttackerBoard.cards[attackerIndex];

  if (targetIsFace) {
    nextTargetBoard.face.health -= nextAttacker.attack;
    if (attackerHasStealth) {
      removeTag(nextAttacker, 'stealth');
    }
    return {
      attackerBoard: nextAttackerBoard,
      targetBoard: nextTargetBoard,
    };
  }

  const nextTarget = nextTargetBoard.cards[targetIndex];
  const attackerHasInitiative = hasTag(attacker, 'initiative');
  const targetHasInitiative = hasTag(target, 'initiative');
  const simultaneous = attackerHasInitiative === targetHasInitiative;

  if (simultaneous) {
    nextTarget.health -= nextAttacker.attack;
    nextAttacker.health -= nextTarget.attack;
  } else if (attackerHasInitiative) {
    nextTarget.health -= nextAttacker.attack;
    if (nextTarget.health > 0) {
      nextAttacker.health -= nextTarget.attack;
    }
  } else {
    nextAttacker.health -= nextTarget.attack;
    if (nextAttacker.health > 0) {
      nextTarget.health -= nextAttacker.attack;
    }
  }

  if (attackerHasStealth && nextAttacker.health > 0) {
    removeTag(nextAttacker, 'stealth');
  }

  nextAttackerBoard.cards = nextAttackerBoard.cards.filter((card) => card.health > 0);
  nextTargetBoard.cards = nextTargetBoard.cards.filter((card) => card.health > 0);

  return {
    attackerBoard: nextAttackerBoard,
    targetBoard: nextTargetBoard,
  };
}

function findCardIndex(cards, id) {
  return cards.findIndex((card) => card.id === id);
}

function cloneBoard(board) {
  const cloned = {
    ...board,
    cards: board.cards.map(cloneCard),
  };

  if (board.face) {
    cloned.face = cloneFace(board.face);
  }

  return cloned;
}

function cloneCard(card) {
  const cloned = { ...card };
  if (Array.isArray(card.tags)) {
    cloned.tags = [...card.tags];
  }
  return cloned;
}

function cloneFace(face) {
  return { ...face };
}

function hasTag(card, tag) {
  return Array.isArray(card.tags) && card.tags.includes(tag);
}

function removeTag(card, tag) {
  if (!Array.isArray(card.tags)) {
    return card;
  }

  card.tags = card.tags.filter((value) => value !== tag);
  return card;
}

module.exports = {
  attack,
};
