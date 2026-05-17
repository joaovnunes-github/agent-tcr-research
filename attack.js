"use strict";

function hasTag(card, tag) {
  return Array.isArray(card.tags) && card.tags.includes(tag);
}

function cloneBoard(board) {
  return { ...board, cards: board.cards.slice() };
}

function cloneCard(card) {
  return { ...card };
}

function removeCard(cards, id) {
  return cards.filter((card) => card.id !== id);
}

function updateCard(cards, updatedCard) {
  return cards.map((card) => (card.id === updatedCard.id ? updatedCard : card));
}

function stripStealth(card) {
  if (!hasTag(card, "stealth")) {
    return card;
  }

  const nextTags = card.tags.filter((tag) => tag !== "stealth");
  const nextCard = cloneCard(card);
  nextCard.tags = nextTags;

  return nextCard;
}

function attack(attackerBoard, attackerId, targetBoard, targetId) {
  const attackerIndex = attackerBoard.cards.findIndex((card) => card.id === attackerId);
  if (attackerIndex === -1) {
    throw new Error("Attacker card not found");
  }

  const attacker = attackerBoard.cards[attackerIndex];
  const targetIsFace = targetId === "face";

  let target = null;
  let targetIndex = -1;

  if (targetIsFace) {
    if (!targetBoard.face) {
      throw new Error("Target face not found");
    }
    target = targetBoard.face;
  } else {
    targetIndex = targetBoard.cards.findIndex((card) => card.id === targetId);
    if (targetIndex === -1) {
      throw new Error("Target card not found");
    }
    target = targetBoard.cards[targetIndex];
  }

  const targetHasActiveTaunt = targetBoard.cards.some(
    (card) => hasTag(card, "taunt") && !hasTag(card, "stealth"),
  );

  if (targetHasActiveTaunt) {
    if (targetIsFace) {
      throw new Error("Face attacks are blocked by taunt");
    }

    if (!hasTag(target, "taunt") || hasTag(target, "stealth")) {
      throw new Error("Target must be a taunt card");
    }
  }

  if (!targetIsFace) {
    if (hasTag(target, "stealth")) {
      throw new Error("Target card has stealth");
    }

    if (hasTag(target, "flight") && !hasTag(attacker, "flight")) {
      throw new Error("Target card has flight");
    }
  }

  const nextAttackerBoard = cloneBoard(attackerBoard);
  const nextTargetBoard = cloneBoard(targetBoard);

  if (targetIsFace) {
    nextTargetBoard.face = {
      ...targetBoard.face,
      health: targetBoard.face.health - attacker.attack,
    };

    nextAttackerBoard.cards = nextAttackerBoard.cards.map((card) =>
      card.id === attackerId ? stripStealth(card) : card,
    );

    return {
      attackerBoard: nextAttackerBoard,
      targetBoard: nextTargetBoard,
    };
  }

  const attackerHasInitiative = hasTag(attacker, "initiative");
  const targetHasInitiative = hasTag(target, "initiative");
  const simultaneous = attackerHasInitiative === targetHasInitiative;

  let nextAttackerCard = attacker;
  let nextTargetCard = target;
  let attackerDied = false;
  let targetDied = false;

  if (simultaneous) {
    const updatedAttackerHealth = attacker.health - target.attack;
    const updatedTargetHealth = target.health - attacker.attack;

    attackerDied = updatedAttackerHealth <= 0;
    targetDied = updatedTargetHealth <= 0;

    if (!attackerDied) {
      nextAttackerCard = cloneCard(attacker);
      nextAttackerCard.health = updatedAttackerHealth;
      nextAttackerCard = stripStealth(nextAttackerCard);
    }

    if (!targetDied) {
      nextTargetCard = cloneCard(target);
      nextTargetCard.health = updatedTargetHealth;
    }
  } else if (attackerHasInitiative) {
    const updatedTargetHealth = target.health - attacker.attack;
    targetDied = updatedTargetHealth <= 0;

    if (!targetDied) {
      const updatedAttackerHealth = attacker.health - target.attack;
      attackerDied = updatedAttackerHealth <= 0;

      if (!attackerDied) {
        nextAttackerCard = cloneCard(attacker);
        nextAttackerCard.health = updatedAttackerHealth;
        nextAttackerCard = stripStealth(nextAttackerCard);
      }
    } else {
      nextTargetCard = cloneCard(target);
      nextTargetCard.health = updatedTargetHealth;

      if (!attackerDied) {
        nextAttackerCard = stripStealth(attacker);
      }
    }
  } else {
    const updatedAttackerHealth = attacker.health - target.attack;
    attackerDied = updatedAttackerHealth <= 0;

    if (!attackerDied) {
      const updatedTargetHealth = target.health - attacker.attack;
      targetDied = updatedTargetHealth <= 0;

      nextAttackerCard = cloneCard(attacker);
      nextAttackerCard.health = updatedAttackerHealth;
      nextAttackerCard = stripStealth(nextAttackerCard);

      if (!targetDied) {
        nextTargetCard = cloneCard(target);
        nextTargetCard.health = updatedTargetHealth;
      }
    }
  }

  if (attackerDied) {
    nextAttackerBoard.cards = removeCard(nextAttackerBoard.cards, attackerId);
  } else {
    nextAttackerBoard.cards = updateCard(nextAttackerBoard.cards, nextAttackerCard);
  }

  if (targetDied) {
    nextTargetBoard.cards = removeCard(nextTargetBoard.cards, targetId);
  } else {
    nextTargetBoard.cards = updateCard(nextTargetBoard.cards, nextTargetCard);
  }

  return {
    attackerBoard: nextAttackerBoard,
    targetBoard: nextTargetBoard,
  };
}

module.exports = attack;
module.exports.attack = attack;
