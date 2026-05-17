function clone(value) {
  return structuredClone(value);
}

function tagsOf(card) {
  return Array.isArray(card.tags) ? card.tags : [];
}

function hasTag(card, tag) {
  return tagsOf(card).includes(tag);
}

function findCard(cards, id) {
  return cards.find((card) => card.id === id);
}

function removeTag(card, tag) {
  if (!hasTag(card, tag)) return card;
  const tags = tagsOf(card).filter((value) => value !== tag);
  return { ...card, tags };
}

function validateAttacker(attackerBoard, attackerId) {
  const attacker = findCard(attackerBoard.cards, attackerId);
  if (!attacker) throw new Error('attacker not found');
  return attacker;
}

function validateTarget(targetBoard, targetId) {
  if (targetId === 'face') {
    if (!targetBoard.face) throw new Error('target face not found');
    return targetBoard.face;
  }
  const target = findCard(targetBoard.cards, targetId);
  if (!target) throw new Error('target not found');
  return target;
}

function tauntExists(targetBoard) {
  return targetBoard.cards.some((card) => !hasTag(card, 'stealth') && hasTag(card, 'taunt'));
}

function isLegalTarget(attacker, targetBoard, targetId, target) {
  if (targetId === 'face') {
    return !tauntExists(targetBoard);
  }
  if (hasTag(target, 'stealth')) return false;
  if (tauntExists(targetBoard) && !hasTag(target, 'taunt')) return false;
  if (hasTag(target, 'flight') && !hasTag(attacker, 'flight')) return false;
  return true;
}

function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attacker = validateAttacker(attackerBoard, attackerId);
  const target = validateTarget(targetBoard, targetId);

  if (!isLegalTarget(attacker, targetBoard, targetId, target)) {
    throw new Error('illegal target');
  }

  const nextAttackerBoard = clone(attackerBoard);
  const nextTargetBoard = clone(targetBoard);
  const nextAttacker = findCard(nextAttackerBoard.cards, attackerId);

  if (targetId === 'face') {
    nextTargetBoard.face.health -= nextAttacker.attack;
    if (hasTag(nextAttacker, 'stealth')) {
      const updated = removeTag(nextAttacker, 'stealth');
      Object.assign(nextAttacker, updated);
    }
    return { attackerBoard: nextAttackerBoard, targetBoard: nextTargetBoard };
  }

  const nextTarget = findCard(nextTargetBoard.cards, targetId);
  const attackerInitiative = hasTag(nextAttacker, 'initiative');
  const targetInitiative = hasTag(nextTarget, 'initiative');
  const simultaneous = attackerInitiative === targetInitiative;

  const applyDamage = (card, damage) => {
    card.health -= damage;
  };

  if (simultaneous) {
    applyDamage(nextTarget, nextAttacker.attack);
    applyDamage(nextAttacker, nextTarget.attack);
  } else if (attackerInitiative) {
    applyDamage(nextTarget, nextAttacker.attack);
    if (nextTarget.health > 0) applyDamage(nextAttacker, nextTarget.attack);
  } else {
    applyDamage(nextAttacker, nextTarget.attack);
    if (nextAttacker.health > 0) applyDamage(nextTarget, nextAttacker.attack);
  }

  if (hasTag(nextAttacker, 'stealth')) {
    const updated = removeTag(nextAttacker, 'stealth');
    Object.assign(nextAttacker, updated);
  }

  nextAttackerBoard.cards = nextAttackerBoard.cards.filter((card) => card.health > 0);
  nextTargetBoard.cards = nextTargetBoard.cards.filter((card) => card.health > 0);

  return { attackerBoard: nextAttackerBoard, targetBoard: nextTargetBoard };
}

module.exports = attack;
