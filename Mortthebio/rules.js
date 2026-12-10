// Mortabio rules data and dice logic. Edit this file as the ruleset changes.
export const STATS = ["Power", "Resolve", "Intellect", "Movement", "Instinct", "Senses"];

export const SKILLS = {
  Power: ["Force", "Labor", "Immunity"],
  Resolve: ["Influence", "Willpower", "Scare"],
  Intellect: ["Education", "Mechanics", "Deduction"],
  Movement: ["Finesse", "Athletics", "Technique"],
  Instinct: ["Reflex", "Empathy", "Intuition"],
  Senses: ["Marksmanship", "Detection", "Examination"],
};

export const STATUSES = ["Stunned", "Bleeding", "Burning", "Blinded", "Dismembered"];

export const STATUS_NOTES = {
  Stunned: "Lose your next turn and cannot react. Does not stack. Resist: Resolve, 2 successes.",
  Bleeding: "Lose 1d6 max HP per turn until rest. Stacks. Treat with a bandage or cauterization.",
  Burning: "Lose an action each turn, movement only. At zero actions take 2d6 damage. Put out: Movement, 2 successes.",
  Blinded: "Reroll all successful dice on attack rolls. Does not stack. Resist: Senses, 2 successes.",
  Dismembered: "-1 Movement per limb lost. Stacks.",
};

// Player scales only: [base HP, number of d6 added]
export const SCALES = { Puny: [6, 1], Small: [12, 1], Typical: [18, 1], Big: [30, 2], Huge: [36, 2] };

const d6 = () => 1 + Math.floor(Math.random() * 6);

// Successes are 4-6. A pool of 0 rolls one die and rerolls it if it succeeds, so it needs two successes.
// Crit: two or more 6s and no 1s. Fumble: two or more 1s and no successes (old rule, kept until a new one is set).
export function rollPool(n) {
  n = Math.max(0, Math.floor(Number(n) || 0));
  if (n === 0) {
    const a = d6();
    if (a < 4) return { dice: [a], successes: 0, sum: a, zero: true, crit: false, fumble: false };
    const b = d6();
    return { dice: [a, b], successes: b >= 4 ? 1 : 0, sum: b, zero: true, crit: false, fumble: false };
  }
  const dice = Array.from({ length: n }, d6);
  const successes = dice.filter((v) => v >= 4).length;
  const sixes = dice.filter((v) => v === 6).length;
  const ones = dice.filter((v) => v === 1).length;
  return {
    dice, successes, zero: false,
    sum: dice.reduce((a, b) => a + b, 0),
    crit: sixes >= 2 && ones === 0,
    fumble: ones >= 2 && successes === 0,
  };
}

// More successes wins, then the higher total of dice, then a coin flip.
export function contest(a, b) {
  if (a.successes !== b.successes) return a.successes > b.successes ? "a" : "b";
  if (a.sum !== b.sum) return a.sum > b.sum ? "a" : "b";
  return Math.random() < 0.5 ? "a" : "b";
}

// Formula like "2d6+3". Armor is subtracted unless ignoreArmor is true (crits ignore armor).
export function rollDamage(formula, armor = 0, ignoreArmor = false) {
  const m = /^\s*(\d+)d(\d+)\s*([+-]\s*\d+)?\s*$/i.exec(formula);
  if (!m) return null;
  const n = +m[1], sides = +m[2], mod = m[3] ? +m[3].replace(/\s/g, "") : 0;
  const dice = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * sides));
  const total = dice.reduce((a, b) => a + b, 0) + mod;
  return { dice, mod, total, final: ignoreArmor ? total : Math.max(0, total - armor) };
}
