function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attacker = attackerBoard.cards.find((card) => card.id === attackerId);

  if (!attacker) {
    throw new Error(`Attacker not found: ${attackerId}`);
  }

  const target = targetId === "face"
    ? targetBoard.face
    : targetBoard.cards.find((card) => card.id === targetId);

  if (!target) {
    throw new Error(`Target not found: ${targetId}`);
  }

  validateTarget(attacker, targetBoard, target);

  if (targetId === "face") {
    return {
      attackerBoard: {
        ...attackerBoard,
        cards: updateCards(attackerBoard.cards, attackerId, removeStealth),
      },
      targetBoard: {
        ...targetBoard,
        cards: updateCards(targetBoard.cards),
        face: {
          ...targetBoard.face,
          health: targetBoard.face.health - attacker.attack,
        },
      },
    };
  }

  const damage = resolveCardDamage(attacker, target);

  return {
    attackerBoard: {
      ...attackerBoard,
      cards: updateCards(attackerBoard.cards, attackerId, (card) =>
        removeStealth({ ...card, health: card.health - damage.attacker }),
      ),
    },
    targetBoard: {
      ...targetBoard,
      cards: updateCards(targetBoard.cards, targetId, (card) => ({
        ...card,
        health: card.health - damage.target,
      })),
    },
  };
}

function updateCards(cards, id, update = (card) => card) {
  return cards
    .map((card) => {
      const copiedCard = cloneCard(card);
      return card.id === id ? update(copiedCard) : copiedCard;
    })
    .filter((card) => card.health > 0);
}

function cloneCard(card) {
  return {
    ...card,
    ...(card.tags ? { tags: [...card.tags] } : {}),
  };
}

function validateTarget(attacker, targetBoard, target) {
  const taunts = targetBoard.cards.filter(
    (card) => hasTag(card, "taunt") && !hasTag(card, "stealth"),
  );

  if (target.id === "face") {
    if (taunts.length > 0) {
      throw new Error("Cannot attack face while taunt is present");
    }
    return;
  }

  if (hasTag(target, "stealth")) {
    throw new Error("Cannot attack stealth target");
  }

  if (hasTag(target, "flight") && !hasTag(attacker, "flight")) {
    throw new Error("Cannot attack flight target without flight");
  }

  if (taunts.length > 0 && !hasTag(target, "taunt")) {
    throw new Error("Cannot attack non-taunt while taunt is present");
  }
}

function hasTag(card, tag) {
  return (card.tags || []).includes(tag);
}

function resolveCardDamage(attacker, target) {
  const attackerHasInitiative = hasTag(attacker, "initiative");
  const targetHasInitiative = hasTag(target, "initiative");

  if (attackerHasInitiative && !targetHasInitiative && target.health <= attacker.attack) {
    return { attacker: 0, target: attacker.attack };
  }

  if (targetHasInitiative && !attackerHasInitiative && attacker.health <= target.attack) {
    return { attacker: target.attack, target: 0 };
  }

  return { attacker: target.attack, target: attacker.attack };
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

module.exports = { attack };
