function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attackerIndex = findCardIndex(attackerBoard.cards, attackerId);
  if (attackerIndex === -1) {
    throw new Error('attacker card not found');
  }

  const attacker = attackerBoard.cards[attackerIndex];
  const attackerHasFlight = hasTag(attacker, 'flight');
  const attackerHasStealth = hasTag(attacker, 'stealth');
  const attackerHasInitiative = hasTag(attacker, 'initiative');

  if (targetId === 'face') {
    assertFaceTarget(targetBoard);
    return resolveFaceAttack(
      attackerBoard,
      targetBoard,
      attackerIndex,
      attacker.attack,
      attackerHasStealth
    );
  }

  const targetIndex = findCardIndex(targetBoard.cards, targetId);
  if (targetIndex === -1) {
    throw new Error('target card not found');
  }

  const target = targetBoard.cards[targetIndex];
  assertCardTarget(targetBoard.cards, targetId, target, attackerHasFlight);
  return resolveCardAttack(
    attackerBoard,
    targetBoard,
    attackerIndex,
    targetIndex,
    attacker,
    target,
    attackerHasInitiative,
    attackerHasStealth
  );
}

function assertFaceTarget(targetBoard) {
  if (!targetBoard.face || targetBoard.face.id !== 'face') {
    throw new Error('face target not found');
  }

  if (getBlockingTauntCards(targetBoard.cards).length > 0) {
    throw new Error('face attacks are blocked by taunt');
  }
}

function assertCardTarget(targetCards, targetId, target, attackerHasFlight) {
  const blockingTaunts = getBlockingTauntCards(targetCards);
  if (blockingTaunts.length > 0 && !blockingTaunts.some((card) => card.id === targetId)) {
    throw new Error('target must be a taunt card');
  }

  if (hasTag(target, 'stealth')) {
    throw new Error('target is stealth');
  }

  if (hasTag(target, 'flight') && !attackerHasFlight) {
    throw new Error('target is flight-protected');
  }
}

function resolveFaceAttack(attackerBoard, targetBoard, attackerIndex, damage, attackerHasStealth) {
  const { nextAttackerBoard, nextTargetBoard } = cloneBattleBoards(attackerBoard, targetBoard);
  const nextAttacker = nextAttackerBoard.cards[attackerIndex];

  nextTargetBoard.face.health -= damage;
  if (attackerHasStealth) {
    removeTag(nextAttacker, 'stealth');
  }

  return {
    attackerBoard: nextAttackerBoard,
    targetBoard: nextTargetBoard
  };
}

function resolveCardAttack(
  attackerBoard,
  targetBoard,
  attackerIndex,
  targetIndex,
  attacker,
  target,
  attackerHasInitiative,
  attackerHasStealth
) {
  const { nextAttackerBoard, nextTargetBoard } = cloneBattleBoards(attackerBoard, targetBoard);
  const nextAttacker = nextAttackerBoard.cards[attackerIndex];
  const nextTarget = nextTargetBoard.cards[targetIndex];
  const targetHasInitiative = hasTag(target, 'initiative');

  if (attackerHasInitiative === targetHasInitiative) {
    nextAttacker.health -= target.attack;
    nextTarget.health -= attacker.attack;
  } else if (attackerHasInitiative) {
    nextTarget.health -= attacker.attack;
    if (nextTarget.health > 0) {
      nextAttacker.health -= target.attack;
    }
  } else {
    nextAttacker.health -= target.attack;
    if (nextAttacker.health > 0) {
      nextTarget.health -= attacker.attack;
    }
  }

  if (nextAttacker.health <= 0) {
    nextAttackerBoard.cards.splice(attackerIndex, 1);
  } else if (attackerHasStealth) {
    removeTag(nextAttacker, 'stealth');
  }

  if (nextTarget.health <= 0) {
    nextTargetBoard.cards.splice(targetIndex, 1);
  }

  return {
    attackerBoard: nextAttackerBoard,
    targetBoard: nextTargetBoard
  };
}

function cloneBattleBoards(attackerBoard, targetBoard) {
  return {
    nextAttackerBoard: cloneBoard(attackerBoard),
    nextTargetBoard: cloneBoard(targetBoard)
  };
}

function getBlockingTauntCards(cards) {
  return cards.filter((card) => !hasTag(card, 'stealth') && hasTag(card, 'taunt'));
}

function cloneBoard(board) {
  return {
    ...board,
    cards: board.cards.map(cloneCard),
    ...(board.face ? { face: cloneFace(board.face) } : {})
  };
}

function cloneCard(card) {
  return {
    ...card,
    ...(Array.isArray(card.tags) ? { tags: [...card.tags] } : {})
  };
}

function cloneFace(face) {
  return { ...face };
}

function findCardIndex(cards, id) {
  return cards.findIndex((card) => card.id === id);
}

function hasTag(card, tag) {
  return Array.isArray(card.tags) && card.tags.includes(tag);
}

function removeTag(card, tag) {
  if (!Array.isArray(card.tags)) {
    return;
  }

  card.tags = card.tags.filter((current) => current !== tag);
}

module.exports = { attack };
