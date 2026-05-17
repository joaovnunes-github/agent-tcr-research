function hasTag(card, tag) {
  return card.tags?.includes(tag) ?? false;
}

function removeTag(card, tag) {
  if (!hasTag(card, tag)) {
    return card;
  }

  return {
    ...card,
    tags: card.tags.filter((cardTag) => cardTag !== tag),
  };
}

function hasVisibleTaunt(board) {
  return board.cards.some(
    (card) => hasTag(card, "taunt") && !hasTag(card, "stealth"),
  );
}

export function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attacker = attackerBoard.cards.find((card) => card.id === attackerId);

  if (!attacker) {
    throw new Error(`Attacker not found: ${attackerId}`);
  }

  let target;

  if (targetId !== "face") {
    target = targetBoard.cards.find((card) => card.id === targetId);

    if (!target) {
      throw new Error(`Target not found: ${targetId}`);
    }

    if (hasTag(target, "stealth")) {
      throw new Error(`Cannot attack stealth target: ${targetId}`);
    }

    if (hasTag(target, "flight") && !hasTag(attacker, "flight")) {
      throw new Error(`Cannot attack flight target: ${targetId}`);
    }

    if (hasVisibleTaunt(targetBoard) && !hasTag(target, "taunt")) {
      throw new Error("Cannot attack a non-taunt card while taunt is present");
    }
  }

  if (targetId === "face" && hasVisibleTaunt(targetBoard)) {
    throw new Error("Cannot attack face while taunt is present");
  }

  if (targetId === "face") {
    return {
      attackerBoard: {
        ...attackerBoard,
        cards: attackerBoard.cards.map((card) =>
          card.id === attackerId ? removeTag({ ...card }, "stealth") : { ...card },
        ),
      },
      targetBoard: {
        ...targetBoard,
        cards: targetBoard.cards.map((card) => ({ ...card })),
        face: {
          ...targetBoard.face,
          health: targetBoard.face.health - attacker.attack,
        },
      },
    };
  }

  let attackerDamageTaken = target.attack;
  let targetDamageTaken = attacker.attack;

  if (
    hasTag(attacker, "initiative") &&
    !hasTag(target, "initiative") &&
    target.health - attacker.attack <= 0
  ) {
    attackerDamageTaken = 0;
  }

  if (
    hasTag(target, "initiative") &&
    !hasTag(attacker, "initiative") &&
    attacker.health - target.attack <= 0
  ) {
    targetDamageTaken = 0;
  }

  return {
    attackerBoard: {
      ...attackerBoard,
      cards: attackerBoard.cards.map((card) =>
        card.id === attackerId
          ? removeTag(
              { ...card, health: card.health - attackerDamageTaken },
              "stealth",
            )
          : { ...card },
      ).filter((card) => card.health > 0),
    },
    targetBoard: {
      ...targetBoard,
      cards: targetBoard.cards.map((card) =>
        card.id === targetId
          ? { ...card, health: card.health - targetDamageTaken }
          : { ...card },
      ).filter((card) => card.health > 0),
    },
  };
}
