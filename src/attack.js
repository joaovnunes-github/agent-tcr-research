function hasTag(card, tag) {
  return (card.tags ?? []).includes(tag);
}

export function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attacker = attackerBoard.cards.find((card) => card.id === attackerId);
  if (!attacker) {
    throw new Error(`Attacker '${attackerId}' not found`);
  }

  const target = targetBoard.cards.find((card) => card.id === targetId);
  if (!target) {
    throw new Error(`Target '${targetId}' not found`);
  }

  if (hasTag(target, "stealth")) {
    throw new Error("Cannot attack a stealth card");
  }

  return {
    attackerBoard,
    targetBoard
  };
}
