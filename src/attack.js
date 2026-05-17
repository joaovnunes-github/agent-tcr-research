function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attacker = findCard(attackerBoard.cards, attackerId);
  assertPresent(attacker, `attackerId '${attackerId}' is not present in attackerBoard.cards`);

  if (targetId === "face") {
    return attackFace(attackerBoard, attackerId, attacker, targetBoard);
  }

  const target = findCard(targetBoard.cards, targetId);
  assertPresent(target, `targetId '${targetId}' is not present in targetBoard.cards`);
  assertLegalCardTarget(attacker, target, targetBoard);

  const { updatedAttacker, updatedTarget } = resolveCardCombat(attacker, target);

  return {
    attackerBoard: {
      ...attackerBoard,
      cards: replaceOrRemoveCard(attackerBoard.cards, attackerId, updatedAttacker),
    },
    targetBoard: {
      ...targetBoard,
      cards: replaceOrRemoveCard(targetBoard.cards, targetId, updatedTarget),
    },
  };
}

function attackFace(attackerBoard, attackerId, attacker, targetBoard) {
  assertPresent(targetBoard.face, "targetBoard.face is required when targetId is 'face'");

  if (hasVisibleTaunt(targetBoard)) {
    throw new Error("target is illegal while a non-stealth taunt card is present");
  }

  return {
    attackerBoard: {
      ...attackerBoard,
      cards: attackerBoard.cards.map((card) =>
        card.id === attackerId ? removeStealth({ ...card }) : card
      ),
    },
    targetBoard: {
      ...targetBoard,
      face: {
        ...targetBoard.face,
        health: targetBoard.face.health - attacker.attack,
      },
    },
  };
}

function resolveCardCombat(attacker, target) {
  let attackerHealth = attacker.health;
  let targetHealth = target.health;

  if (hasTag(attacker, "initiative") && !hasTag(target, "initiative")) {
    targetHealth -= attacker.attack;
    if (targetHealth > 0) {
      attackerHealth -= target.attack;
    }
  } else if (hasTag(target, "initiative") && !hasTag(attacker, "initiative")) {
    attackerHealth -= target.attack;
    if (attackerHealth > 0) {
      targetHealth -= attacker.attack;
    }
  } else {
    attackerHealth -= target.attack;
    targetHealth -= attacker.attack;
  }

  return {
    updatedAttacker: removeStealth({
      ...attacker,
      health: attackerHealth,
    }),
    updatedTarget: {
      ...target,
      health: targetHealth,
    },
  };
}

function assertLegalCardTarget(attacker, target, targetBoard) {
  if (hasTag(target, "stealth")) {
    throw new Error("target is illegal because it has stealth");
  }
  if (hasTag(target, "flight") && !hasTag(attacker, "flight")) {
    throw new Error("target is illegal because it has flight");
  }
  if (hasVisibleTaunt(targetBoard) && !hasTag(target, "taunt")) {
    throw new Error("target is illegal while a non-stealth taunt card is present");
  }
}

function assertPresent(value, message) {
  if (!value) {
    throw new Error(message);
  }
}

function findCard(cards, id) {
  return cards.find((card) => card.id === id);
}

function hasVisibleTaunt(board) {
  return board.cards.some((card) => hasTag(card, "taunt") && !hasTag(card, "stealth"));
}

function replaceOrRemoveCard(cards, id, updatedCard) {
  if (updatedCard.health <= 0) {
    return cards.filter((card) => card.id !== id);
  }

  return cards.map((card) => (card.id === id ? updatedCard : card));
}

function removeStealth(card) {
  if (!hasTag(card, "stealth")) {
    return card;
  }

  return {
    ...card,
    tags: card.tags.filter((tag) => tag !== "stealth"),
  };
}

function hasTag(card, tag) {
  return (card.tags || []).includes(tag);
}

module.exports = attack;
module.exports.attack = attack;
