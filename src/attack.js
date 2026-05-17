function hasTag(card, tag) {
  return (card.tags ?? []).some((candidate) => candidate.toLowerCase() === tag);
}

function removeTag(card, tag) {
  return {
    ...card,
    tags: (card.tags ?? []).filter((candidate) => candidate.toLowerCase() !== tag)
  };
}

function hasVisibleTaunt(board) {
  return board.cards.some((card) => hasTag(card, "taunt") && !hasTag(card, "stealth"));
}

function copyCard(card) {
  return { ...card };
}

function copyBoard(board, cards = board.cards.map(copyCard)) {
  return {
    ...board,
    cards,
    ...(board.face ? { face: { ...board.face } } : {})
  };
}

export function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attacker = attackerBoard.cards.find((card) => card.id === attackerId);
  if (!attacker) {
    throw new Error(`Attacker '${attackerId}' not found`);
  }

  if (targetId === "face") {
    if (!targetBoard.face) {
      throw new Error("Target face not found");
    }
    if (hasVisibleTaunt(targetBoard)) {
      throw new Error("Cannot attack face while taunt is present");
    }

    return {
      attackerBoard: copyBoard(
        attackerBoard,
        attackerBoard.cards.map((card) =>
          card.id === attackerId ? removeTag(card, "stealth") : { ...card }
        )
      ),
      targetBoard: {
        ...copyBoard(targetBoard, targetBoard.cards.map(copyCard)),
        face: {
          ...targetBoard.face,
          health: targetBoard.face.health - attacker.attack
        }
      }
    };
  }

  const target = targetBoard.cards.find((card) => card.id === targetId);
  if (!target) {
    throw new Error(`Target '${targetId}' not found`);
  }

  if (hasTag(target, "stealth")) {
    throw new Error("Cannot attack a stealth card");
  }
  if (hasTag(target, "flight") && !hasTag(attacker, "flight")) {
    throw new Error("Cannot attack a flight card without flight");
  }
  if (hasVisibleTaunt(targetBoard) && !hasTag(target, "taunt")) {
    throw new Error("Cannot attack a non-taunt card while taunt is present");
  }

  const attackerHasInitiative = hasTag(attacker, "initiative");
  const targetHasInitiative = hasTag(target, "initiative");
  let attackerHealth = attacker.health;
  let targetHealth = target.health;

  if (attackerHasInitiative && !targetHasInitiative) {
    targetHealth -= attacker.attack;
    if (targetHealth > 0) {
      attackerHealth -= target.attack;
    }
  } else if (targetHasInitiative && !attackerHasInitiative) {
    attackerHealth -= target.attack;
    if (attackerHealth > 0) {
      targetHealth -= attacker.attack;
    }
  } else {
    attackerHealth -= target.attack;
    targetHealth -= attacker.attack;
  }

  const damagedAttacker = removeTag({ ...attacker, health: attackerHealth }, "stealth");
  const damagedTarget = { ...target, health: targetHealth };

  return {
    attackerBoard: copyBoard(
      attackerBoard,
      attackerBoard.cards
        .map((card) => (card.id === attackerId ? damagedAttacker : { ...card }))
        .filter((card) => card.health > 0)
    ),
    targetBoard: copyBoard(
      targetBoard,
      targetBoard.cards
        .map((card) => (card.id === targetId ? damagedTarget : { ...card }))
        .filter((card) => card.health > 0)
    )
  };
}
