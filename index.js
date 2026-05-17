'use strict';

function copyCard(card) {
  return { ...card, tags: Array.isArray(card.tags) ? [...card.tags] : card.tags };
}

function copyFace(face) {
  return { ...face };
}

function hasTag(entity, tag) {
  return Array.isArray(entity.tags) && entity.tags.includes(tag);
}

function findCardIndex(board, id) {
  return board.cards.findIndex((card) => card.id === id);
}

function isTauntBlocked(targetBoard, targetCard, targetId) {
  const tauntCards = targetBoard.cards.filter((card) => hasTag(card, 'taunt') && !hasTag(card, 'stealth'));
  if (tauntCards.length === 0) return false;
  if (targetId === 'face') return true;
  return !hasTag(targetCard, 'taunt');
}

function validateTarget(attackerCard, attackerBoard, targetBoard, targetId) {
  if (targetId === 'face') {
    if (!targetBoard.face) throw new Error('target face not present');
    if (isTauntBlocked(targetBoard, null, 'face')) throw new Error('illegal target');
    return { kind: 'face' };
  }

  const targetIndex = findCardIndex(targetBoard, targetId);
  if (targetIndex === -1) throw new Error('target card not found');
  const targetCard = targetBoard.cards[targetIndex];

  if (hasTag(targetCard, 'stealth')) throw new Error('illegal target');
  if (hasTag(targetCard, 'flight') && !hasTag(attackerCard, 'flight')) throw new Error('illegal target');
  if (isTauntBlocked(targetBoard, targetCard, targetId)) throw new Error('illegal target');

  return { kind: 'card', targetIndex, targetCard };
}

function removeTag(tags, tag) {
  if (!Array.isArray(tags)) return tags;
  const next = tags.filter((t) => t !== tag);
  return next.length ? next : undefined;
}

function applyDamageToCard(card, damage) {
  const next = copyCard(card);
  next.health -= damage;
  return next;
}

function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attackerIndex = findCardIndex(attackerBoard, attackerId);
  if (attackerIndex === -1) throw new Error('attacker card not found');

  const attackerCard = attackerBoard.cards[attackerIndex];
  const target = validateTarget(attackerCard, attackerBoard, targetBoard, targetId);

  const nextAttackerBoard = { ...attackerBoard, cards: attackerBoard.cards.map(copyCard) };
  const nextTargetBoard = { ...targetBoard, cards: targetBoard.cards.map(copyCard) };

  const nextAttackerCard = nextAttackerBoard.cards[attackerIndex];

  if (target.kind === 'face') {
    nextTargetBoard.face = copyFace(targetBoard.face);
    nextTargetBoard.face.health -= attackerCard.attack;
    if (hasTag(nextAttackerCard, 'stealth')) {
      nextAttackerCard.tags = removeTag(nextAttackerCard.tags, 'stealth');
    }
    return { attackerBoard: nextAttackerBoard, targetBoard: nextTargetBoard };
  }

  const targetCard = nextTargetBoard.cards[target.targetIndex];
  const attackerHasInitiative = hasTag(attackerCard, 'initiative');
  const targetHasInitiative = hasTag(targetCard, 'initiative');

  let attackerDamage = 0;
  let targetDamage = 0;

  if (attackerHasInitiative && !targetHasInitiative) {
    targetDamage = attackerCard.attack;
    if (targetCard.health - targetDamage > 0) attackerDamage = targetCard.attack;
  } else if (!attackerHasInitiative && targetHasInitiative) {
    attackerDamage = targetCard.attack;
    if (attackerCard.health - attackerDamage > 0) targetDamage = attackerCard.attack;
  } else {
    targetDamage = attackerCard.attack;
    attackerDamage = targetCard.attack;
  }

  const updatedTarget = applyDamageToCard(targetCard, targetDamage);
  const updatedAttacker = applyDamageToCard(nextAttackerCard, attackerDamage);

  if (updatedTarget.health <= 0) {
    nextTargetBoard.cards.splice(target.targetIndex, 1);
  } else {
    nextTargetBoard.cards[target.targetIndex] = updatedTarget;
  }

  if (updatedAttacker.health <= 0) {
    nextAttackerBoard.cards.splice(attackerIndex, 1);
  } else {
    if (hasTag(updatedAttacker, 'stealth')) {
      updatedAttacker.tags = removeTag(updatedAttacker.tags, 'stealth');
    }
    nextAttackerBoard.cards[attackerIndex] = updatedAttacker;
  }

  return { attackerBoard: nextAttackerBoard, targetBoard: nextTargetBoard };
}

module.exports = { attack };
