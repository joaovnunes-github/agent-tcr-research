function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attackerIndex = findCardIndex(attackerBoard, attackerId);
  if (attackerIndex === -1) {
    throw new Error(`Attacker card "${attackerId}" is not present on attackerBoard`);
  }

  const nextAttackerBoard = cloneBoard(attackerBoard);
  const nextTargetBoard = cloneBoard(targetBoard);
  const attacker = nextAttackerBoard.cards[attackerIndex];

  if (targetId === "face") {
    validateFaceTarget(nextTargetBoard);
    validateTauntRestriction(nextTargetBoard, null);

    nextTargetBoard.face.health -= attacker.attack;
    removeStealthFromSurvivingAttacker(attacker);

    return {
      attackerBoard: nextAttackerBoard,
      targetBoard: nextTargetBoard
    };
  }

  const targetIndex = findCardIndex(nextTargetBoard, targetId);
  if (targetIndex === -1) {
    throw new Error(`Target card "${targetId}" is not present on targetBoard`);
  }

  const target = nextTargetBoard.cards[targetIndex];
  validateCardTarget(attacker, target, nextTargetBoard);
  resolveCardCombat(attacker, target);

  const attackerSurvived = attacker.health > 0;
  const targetSurvived = target.health > 0;

  if (attackerSurvived) {
    removeStealthFromSurvivingAttacker(attacker);
  }

  if (!attackerSurvived) {
    nextAttackerBoard.cards.splice(attackerIndex, 1);
  }

  if (!targetSurvived) {
    nextTargetBoard.cards.splice(targetIndex, 1);
  }

  return {
    attackerBoard: nextAttackerBoard,
    targetBoard: nextTargetBoard
  };
}

function cloneBoard(board) {
  const clone = {
    ...board,
    cards: board.cards.map(cloneCard)
  };

  if (Object.prototype.hasOwnProperty.call(board, "face")) {
    clone.face = isObject(board.face) ? { ...board.face } : board.face;
  }

  return clone;
}

function cloneCard(card) {
  const clone = { ...card };

  if (Array.isArray(card.tags)) {
    clone.tags = [...card.tags];
  }

  return clone;
}

function isObject(value) {
  return value !== null && typeof value === "object";
}

function findCardIndex(board, id) {
  return board.cards.findIndex((card) => card.id === id);
}

function validateFaceTarget(targetBoard) {
  if (!targetBoard.face) {
    throw new Error('Target board must have a face when targetId is "face"');
  }
}

function validateCardTarget(attacker, target, targetBoard) {
  if (hasTag(target, "stealth")) {
    throw new Error(`Target card "${target.id}" cannot be attacked because it has stealth`);
  }

  if (hasTag(target, "flight") && !hasTag(attacker, "flight")) {
    throw new Error(`Target card "${target.id}" cannot be attacked without flight`);
  }

  validateTauntRestriction(targetBoard, target);
}

function validateTauntRestriction(targetBoard, target) {
  if (!hasVisibleTaunt(targetBoard)) {
    return;
  }

  if (target === null) {
    throw new Error("Face cannot be attacked while a non-stealth taunt card is present");
  }

  if (!hasTag(target, "taunt")) {
    throw new Error(`Target card "${target.id}" cannot be attacked while a taunt card is present`);
  }
}

function hasVisibleTaunt(board) {
  return board.cards.some((card) => hasTag(card, "taunt") && !hasTag(card, "stealth"));
}

function resolveCardCombat(attacker, target) {
  const attackerHasInitiative = hasTag(attacker, "initiative");
  const targetHasInitiative = hasTag(target, "initiative");

  if (attackerHasInitiative && !targetHasInitiative) {
    target.health -= attacker.attack;
    if (target.health > 0) {
      attacker.health -= target.attack;
    }
    return;
  }

  if (targetHasInitiative && !attackerHasInitiative) {
    attacker.health -= target.attack;
    if (attacker.health > 0) {
      target.health -= attacker.attack;
    }
    return;
  }

  target.health -= attacker.attack;
  attacker.health -= target.attack;
}

function removeStealthFromSurvivingAttacker(attacker) {
  if (!hasTag(attacker, "stealth")) {
    return;
  }

  attacker.tags = attacker.tags.filter((tag) => tag !== "stealth");
}

function hasTag(card, tag) {
  return Array.isArray(card.tags) && card.tags.includes(tag);
}

module.exports = attack;
module.exports.attack = attack;
