function hasTag(card, tag) {
  return Array.isArray(card.tags) && card.tags.includes(tag);
}

function copyCard(card) {
  return { ...card, tags: Array.isArray(card.tags) ? [...card.tags] : card.tags };
}

function copyBoard(board) {
  return {
    ...board,
    cards: board.cards.map(copyCard),
    face: board.face ? { ...board.face } : board.face,
  };
}

function findCardIndex(cards, id) {
  return cards.findIndex((card) => card.id === id);
}

function nonStealthTauntExists(board) {
  return board.cards.some((card) => hasTag(card, "taunt") && !hasTag(card, "stealth"));
}

function removeDeadCard(board, index) {
  board.cards.splice(index, 1);
}

function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attackerIndex = findCardIndex(attackerBoard.cards, attackerId);
  if (attackerIndex === -1) {
    throw new Error("attackerId is not present in attackerBoard.cards");
  }

  const attacker = attackerBoard.cards[attackerIndex];
  const targetTauntExists = nonStealthTauntExists(targetBoard);

  let attackerNextBoard = copyBoard(attackerBoard);
  let targetNextBoard = copyBoard(targetBoard);
  const attackerCopy = attackerNextBoard.cards[attackerIndex];

  if (targetId === "face") {
    if (targetTauntExists) {
      throw new Error("face attacks are illegal while a non-stealth taunt exists");
    }
    if (!targetNextBoard.face) {
      throw new Error("targetBoard.face is required when targetId is \"face\"");
    }
    targetNextBoard.face.health -= attacker.attack;
    if (hasTag(attackerCopy, "stealth")) {
      attackerCopy.tags = (attackerCopy.tags || []).filter((tag) => tag !== "stealth");
    }
    return { attackerBoard: attackerNextBoard, targetBoard: targetNextBoard };
  }

  const targetIndex = findCardIndex(targetNextBoard.cards, targetId);
  if (targetIndex === -1) {
    throw new Error("targetId is not present in targetBoard.cards");
  }

  const target = targetNextBoard.cards[targetIndex];

  if (hasTag(target, "stealth")) {
    throw new Error("target card has stealth");
  }
  if (hasTag(target, "flight") && !hasTag(attacker, "flight")) {
    throw new Error("target legality is blocked by flight");
  }
  if (targetTauntExists && !hasTag(target, "taunt")) {
    throw new Error("target legality is blocked by taunt");
  }

  const attackerHasInitiative = hasTag(attacker, "initiative");
  const targetHasInitiative = hasTag(target, "initiative");
  const simultaneous = attackerHasInitiative === targetHasInitiative;

  let attackerHealth = attacker.health;
  let targetHealth = target.health;

  if (simultaneous) {
    targetHealth -= attacker.attack;
    attackerHealth -= target.attack;
  } else if (attackerHasInitiative) {
    targetHealth -= attacker.attack;
    if (targetHealth > 0) {
      attackerHealth -= target.attack;
    }
  } else {
    attackerHealth -= target.attack;
    if (attackerHealth > 0) {
      targetHealth -= attacker.attack;
    }
  }

  if (targetHealth <= 0) {
    removeDeadCard(targetNextBoard, targetIndex);
  } else {
    targetNextBoard.cards[targetIndex].health = targetHealth;
  }

  if (attackerHealth <= 0) {
    removeDeadCard(attackerNextBoard, attackerIndex);
  } else {
    attackerCopy.health = attackerHealth;
    if (hasTag(attackerCopy, "stealth")) {
      attackerCopy.tags = (attackerCopy.tags || []).filter((tag) => tag !== "stealth");
    }
  }

  return { attackerBoard: attackerNextBoard, targetBoard: targetNextBoard };
}

module.exports = { attack };
