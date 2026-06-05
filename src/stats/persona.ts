import type { Persona, TimeStats, StreakStats, MessageStats, Totals } from "../types.js";

export const PERSONAS = {
  nightOwl: {
    id: "night-owl",
    title: "The Night Owl",
    emoji: "🦉",
    blurb: "Your best commits happen after dark.",
  },
  earlyBird: {
    id: "early-bird",
    title: "The Early Bird",
    emoji: "🐦",
    blurb: "Shipping before most people's first coffee.",
  },
  weekendWarrior: {
    id: "weekend-warrior",
    title: "The Weekend Warrior",
    emoji: "⚔️",
    blurb: "Monday to Friday is just the warm-up.",
  },
  firefighter: {
    id: "firefighter",
    title: "The Firefighter",
    emoji: "🚒",
    blurb: "A heroic share of your commits start with 'fix'.",
  },
  streamOfConsciousness: {
    id: "stream-of-consciousness",
    title: "The Stream of Consciousness",
    emoji: "🌊",
    blurb: "'wip', 'tmp', 'asdf' — commit now, explain never.",
  },
  marathoner: {
    id: "marathoner",
    title: "The Marathoner",
    emoji: "🏃",
    blurb: "You strung together a streak most people couldn't.",
  },
  machine: {
    id: "machine",
    title: "The Machine",
    emoji: "🤖",
    blurb: "When you sit down, the commits do not stop.",
  },
  surgeon: {
    id: "surgeon",
    title: "The Surgeon",
    emoji: "🔬",
    blurb: "Small, precise commits. Surgical.",
  },
  bulldozer: {
    id: "bulldozer",
    title: "The Bulldozer",
    emoji: "🚜",
    blurb: "Why make ten commits when one enormous one will do?",
  },
  steadyBuilder: {
    id: "steady-builder",
    title: "The Steady Builder",
    emoji: "🧱",
    blurb: "No drama. Just consistent, dependable progress.",
  },
} as const satisfies Record<string, Persona>;

export interface PersonaInput {
  time: TimeStats;
  streaks: StreakStats;
  messages: MessageStats;
  totals: Totals;
}

/**
 * Pick one persona from the patterns. Rules are evaluated in priority order and
 * the first match wins, so the result is fully deterministic.
 */
export function derivePersona(input: PersonaInput): Persona {
  const { time, streaks, messages, totals } = input;
  const commits = totals.commits || 1;
  const commitsPerActiveDay = totals.commits / (streaks.activeDays || 1);
  const churn = totals.insertions + totals.deletions;
  const churnPerCommit = churn / commits;

  if (time.nightOwlPct >= 35) return PERSONAS.nightOwl;
  if (time.earlyBirdPct >= 35) return PERSONAS.earlyBird;
  if (time.weekendPct >= 40) return PERSONAS.weekendWarrior;
  if (messages.fixPct >= 30) return PERSONAS.firefighter;
  if (messages.wipPct >= 30) return PERSONAS.streamOfConsciousness;
  if (streaks.longest >= 14) return PERSONAS.marathoner;
  if (commitsPerActiveDay >= 8) return PERSONAS.machine;
  if (totals.commits >= 10 && churnPerCommit <= 12) return PERSONAS.surgeon;
  if (totals.commits >= 5 && churnPerCommit >= 400) return PERSONAS.bulldozer;
  return PERSONAS.steadyBuilder;
}
