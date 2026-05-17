function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attackerIndex = attackerBoard.cards.findIndex((card) => card.id === attackerId);
  if (attackerIndex === -1) {
    throw new Error(`Attacker not found: ${attackerId}`);
  }

  const attacker = attackerBoard.cards[attackerIndex];
  const targetIsFace = targetId === "face";
  const targetIndex = targetIsFace
    ? -1
    : targetBoard.cards.findIndex((card) => card.id === targetId);

  if (targetIsFace) {
    if (!targetBoard.face) {
      throw new Error("Face target requires targetBoard.face");
    }
  } else if (targetIndex === -1) {
    throw new Error(`Target not found: ${targetId}`);
  }

  const target = targetIsFace ? targetBoard.face : targetBoard.cards[targetIndex];
  validateTarget(attacker, targetBoard, target, targetIsFace);

  const nextAttackerBoard = {
    ...attackerBoard,
    cards: attackerBoard.cards.slice()
  };
  const nextTargetBoard = {
    ...targetBoard,
    cards: targetBoard.cards.slice()
  };

  if (targetIsFace) {
    const nextAttacker = removeStealth({ ...attacker });
    nextAttackerBoard.cards[attackerIndex] = nextAttacker;
    nextTargetBoard.face = {
      ...targetBoard.face,
      health: targetBoard.face.health - attacker.attack
    };
    return { attackerBoard: nextAttackerBoard, targetBoard: nextTargetBoard };
  }

  let nextAttacker = { ...attacker };
  let nextTarget = { ...target };
  const attackerHasInitiative = hasTag(attacker, "initiative");
  const targetHasInitiative = hasTag(target, "initiative");

  if (attackerHasInitiative && !targetHasInitiative) {
    nextTarget.health -= attacker.attack;
    if (nextTarget.health > 0) {
      nextAttacker.health -= target.attack;
    }
  } else if (targetHasInitiative && !attackerHasInitiative) {
    nextAttacker.health -= target.attack;
    if (nextAttacker.health > 0) {
      nextTarget.health -= attacker.attack;
    }
  } else {
    nextTarget.health -= attacker.attack;
    nextAttacker.health -= target.attack;
  }

  nextAttacker = removeStealth(nextAttacker);

  if (nextAttacker.health <= 0) {
    nextAttackerBoard.cards.splice(attackerIndex, 1);
  } else {
    nextAttackerBoard.cards[attackerIndex] = nextAttacker;
  }

  if (nextTarget.health <= 0) {
    nextTargetBoard.cards.splice(targetIndex, 1);
  } else {
    nextTargetBoard.cards[targetIndex] = nextTarget;
  }

  return { attackerBoard: nextAttackerBoard, targetBoard: nextTargetBoard };
}

function validateTarget(attacker, targetBoard, target, targetIsFace) {
  const activeTauntExists = targetBoard.cards.some(
    (card) => hasTag(card, "taunt") && !hasTag(card, "stealth")
  );

  if (targetIsFace) {
    if (activeTauntExists) {
      throw new Error("Cannot attack face while a non-stealth taunt target exists");
    }
    return;
  }

  if (hasTag(target, "stealth")) {
    throw new Error("Cannot attack a stealth target");
  }

  if (hasTag(target, "flight") && !hasTag(attacker, "flight")) {
    throw new Error("Cannot attack a flight target without flight");
  }

  if (activeTauntExists && !hasTag(target, "taunt")) {
    throw new Error("Cannot attack a non-taunt target while taunt exists");
  }
}

function hasTag(card, tag) {
  return Array.isArray(card.tags) && card.tags.includes(tag);
}

function removeStealth(card) {
  if (!hasTag(card, "stealth")) {
    return card;
  }

  return {
    ...card,
    tags: card.tags.filter((tag) => tag !== "stealth")
  };
}

module.exports = { attack };
