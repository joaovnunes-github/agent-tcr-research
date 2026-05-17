export function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attacker = attackerBoard.cards.find((card) => card.id === attackerId);

  if (!attacker) {
    throw new Error(`Attacker not found: ${attackerId}`);
  }

  if (targetId !== "face") {
    const target = targetBoard.cards.find((card) => card.id === targetId);

    if (!target) {
      throw new Error(`Target not found: ${targetId}`);
    }
  }
}
