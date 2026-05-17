export function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attackerIndex = findCardIndex(attackerBoard.cards, attackerId);
  if (attackerIndex === -1) throw new Error(`Attacker ${attackerId} not found`);

  const attacker = attackerBoard.cards[attackerIndex];
  const targetIsFace = targetId === 'face';
  const targetIndex = targetIsFace ? -1 : findCardIndex(targetBoard.cards, targetId);
  if (!targetIsFace && targetIndex === -1) throw new Error(`Target ${targetId} not found`);

  const attackerTags = getTags(attacker);
  const target = targetIsFace ? targetBoard.face : targetBoard.cards[targetIndex];
  const targetTags = targetIsFace ? [] : getTags(target);

  if (targetIsFace) {
    assertNoTauntBarrier(targetBoard.cards);
  } else {
    if (targetTags.includes('stealth')) throw new Error('Target has stealth');
    if (hasTauntBarrier(targetBoard.cards) && !isTauntTarget(target)) {
      throw new Error('Targeting blocked by taunt');
    }
    if (targetTags.includes('flight') && !attackerTags.includes('flight')) {
      throw new Error('Targeting blocked by flight');
    }
  }

  const nextAttackerBoard = copyBoard(attackerBoard);
  const nextTargetBoard = copyBoard(targetBoard);
  const nextAttacker = nextAttackerBoard.cards[attackerIndex];

  if (targetIsFace) {
    nextTargetBoard.face = {
      ...targetBoard.face,
      health: targetBoard.face.health - attacker.attack
    };
    removeStealthFromCard(nextAttacker);
    return { attackerBoard: nextAttackerBoard, targetBoard: nextTargetBoard };
  }

  const nextTarget = nextTargetBoard.cards[targetIndex];
  const attackerHasInitiative = attackerTags.includes('initiative');
  const targetHasInitiative = targetTags.includes('initiative');

  let attackerDamage = 0;
  let targetDamage = 0;

  if (attackerHasInitiative && !targetHasInitiative) {
    targetDamage = attacker.attack;
    if (target.health > attacker.attack) attackerDamage = target.attack;
  } else if (!attackerHasInitiative && targetHasInitiative) {
    attackerDamage = target.attack;
    if (attacker.health > target.attack) targetDamage = attacker.attack;
  } else {
    attackerDamage = target.attack;
    targetDamage = attacker.attack;
  }

  nextAttacker.health = attacker.health - attackerDamage;
  nextTarget.health = target.health - targetDamage;

  if (nextTarget.health <= 0) {
    nextTargetBoard.cards.splice(targetIndex, 1);
  }
  if (nextAttacker.health <= 0) {
    nextAttackerBoard.cards.splice(attackerIndex, 1);
  } else {
    removeStealthFromCard(nextAttacker);
  }

  return { attackerBoard: nextAttackerBoard, targetBoard: nextTargetBoard };
}

function findCardIndex(cards, id) {
  return cards.findIndex((card) => card.id === id);
}

function getTags(card) {
  return card.tags ?? [];
}

function copyBoard(board) {
  return {
    ...board,
    cards: board.cards.map((card) => ({ ...card, tags: card.tags ? [...card.tags] : card.tags })),
    ...(board.face ? { face: { ...board.face } } : {})
  };
}

function hasTauntBarrier(cards) {
  return cards.some((card) => isTauntTarget(card));
}

function assertNoTauntBarrier(cards) {
  if (hasTauntBarrier(cards)) throw new Error('Targeting blocked by taunt');
}

function isTauntTarget(card) {
  const tags = getTags(card);
  return tags.includes('taunt') && !tags.includes('stealth');
}

function removeStealthFromCard(card) {
  if (!card.tags) return;
  card.tags = card.tags.filter((tag) => tag !== 'stealth');
  if (card.tags.length === 0) delete card.tags;
}
