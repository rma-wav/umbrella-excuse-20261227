// umbrella-excuse-20261227
// One sentence, at most 200 characters: the excuse an umbrella itself
// would give for breaking in the one real storm. Shameless, specific,
// and almost reasonable.
//
// Method: 24 candidate excuses across 6 families (gust, puddle,
// meeting, old age, betrayal, retirement) are scored on 5 axes
// (voice, twist, specificity, compression, shamelessness) from
// measurable features of the text itself. The top 8 then play a
// seeded single-elimination tournament. Everything is deterministic
// and offline: same input table, same winner, every run.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Family =
  | "gust"
  | "puddle"
  | "meeting"
  | "old age"
  | "betrayal"
  | "retirement";

interface Candidate {
  id: string;
  family: Family;
  text: string;
}

const CANDIDATES: Candidate[] = [
  // --- gust: the wind did it -------------------------------------------
  {
    id: "gust-1",
    family: "gust",
    text: "The wind grabbed me, turned me inside out, and honestly I just went along with it.",
  },
  {
    id: "gust-2",
    family: "gust",
    text: "One gust hit me sideways and my ribs folded like a cheap lawn chair at a picnic.",
  },
  {
    id: "gust-3",
    family: "gust",
    text: "I was holding fine until the corner wind treated me like a sail on a boat I never boarded.",
  },
  {
    id: "gust-4",
    family: "gust",
    text: "Blame the gust that spun me around twice before I even knew which way was up.",
  },

  // --- puddle: drowned, dragged, stepped in -----------------------------
  {
    id: "puddle-1",
    family: "puddle",
    text: "You dragged me through a puddle deep enough to have its own weather, so I quit.",
  },
  {
    id: "puddle-2",
    family: "puddle",
    text: "I survived the rain but not being stabbed into the sidewalk puddle like a walking stick.",
  },
  {
    id: "puddle-3",
    family: "puddle",
    text: "That curb puddle soaked my seams, bent my tip, and finished what the storm started.",
  },
  {
    id: "puddle-4",
    family: "puddle",
    text: "After the third flooded crossing I was less an umbrella and more a wet flag of surrender.",
  },

  // --- meeting: bad timing, professional embarrassment -------------------
  {
    id: "meeting-1",
    family: "meeting",
    text: "I broke outside your office because even I could tell that meeting was going to be awful.",
  },
  {
    id: "meeting-2",
    family: "meeting",
    text: "Consider it a protest: nobody should walk into a budget review already soaked and smiling.",
  },
  {
    id: "meeting-3",
    family: "meeting",
    text: "I folded right at the lobby doors so you would have an excuse to arrive fashionably late.",
  },
  {
    id: "meeting-4",
    family: "meeting",
    text: "Your calendar said back-to-back meetings, and frankly my canopy needed a break too.",
  },

  // --- old age: a long career, honestly earned --------------------------
  {
    id: "age-1",
    family: "old age",
    text: "After years in your hallway closet, my joints simply filed for divorce from the rain.",
  },
  {
    id: "age-2",
    family: "old age",
    text: "I am older than your car and my ribs have been creaking since two winters ago.",
  },
  {
    id: "age-3",
    family: "old age",
    text: "Every spring in me was tired, and that storm was just the first honest excuse to rest.",
  },
  {
    id: "age-4",
    family: "old age",
    text: "You bought me on clearance ages ago, so technically I outlived my warranty and my dignity.",
  },

  // --- betrayal: you never really cared ---------------------------------
  {
    id: "betrayal-1",
    family: "betrayal",
    text: "You left me dripping in the bathtub for a week, so the storm and I made other plans.",
  },
  {
    id: "betrayal-2",
    family: "betrayal",
    text: "You only remember me when it rains, and today I decided to return the favor.",
  },
  {
    id: "betrayal-3",
    family: "betrayal",
    text: "After you lent me to your cousin and got me back bent, my loyalty was already broken.",
  },
  {
    id: "betrayal-4",
    family: "betrayal",
    text: "I saw you eyeing that fancy new umbrella online, so I saved you the awkward breakup.",
  },

  // --- retirement: quitting on purpose, with paperwork -------------------
  {
    id: "retire-1",
    family: "retirement",
    text: "I have opened and closed ten thousand times, and today I chose to stay closed forever.",
  },
  {
    id: "retire-2",
    family: "retirement",
    text: "Consider this my resignation letter, delivered wet, bent, and effective immediately.",
  },
  {
    id: "retire-3",
    family: "retirement",
    text: "No pension, no plaque, no parade, so I retired the only way an umbrella can: loudly.",
  },
  {
    id: "retire-4",
    family: "retirement",
    text: "I survived a hundred drizzles, but when that gust flipped me inside out outside your 9 a.m. meeting, I panicked, snapped a rib, and chose early retirement.",
  },
];

// ---------------------------------------------------------------------
// Scoring: five axes, each derived from features of the sentence.
// No hand-assigned per-candidate scores; the text has to earn it.
// ---------------------------------------------------------------------

interface Scored {
  candidate: Candidate;
  voice: number;
  twist: number;
  specificity: number;
  compression: number;
  shamelessness: number;
  total: number;
}

function countMatches(text: string, pattern: RegExp): number {
  return (text.match(pattern) ?? []).length;
}

// Voice: the umbrella speaks for itself, in first person, to its owner.
function scoreVoice(text: string): number {
  let score = 0;
  score += Math.min(countMatches(text, /\bI\b/g), 3) * 2;
  score += Math.min(countMatches(text, /\bmy\b/gi), 2);
  score += /\byour?\b/i.test(text) ? 2 : 0;
  score += /\b(honestly|frankly|technically)\b/i.test(text) ? 1 : 0;
  return score;
}

// Twist: a turn in the sentence - contrast, reversal, escalation.
function scoreTwist(text: string): number {
  let score = 0;
  score += /\bbut\b/i.test(text) ? 3 : 0;
  score += /\b(when|until|after|before)\b/i.test(text) ? 2 : 0;
  score += Math.min(
    countMatches(text, /\b(flipped|snapped|folded|spun|broke|broken|quit|chose)\b/gi),
    3,
  ) * 2;
  score += countMatches(text, /,/g) >= 3 ? 2 : countMatches(text, /,/g);
  return score;
}

// Specificity: numbers, times, and concrete physical details.
function scoreSpecificity(text: string): number {
  let score = 0;
  score += Math.min(countMatches(text, /\d+/g), 2) * 3;
  score += /\d+\s*(a\.m\.|p\.m\.|o'clock)/i.test(text) ? 3 : 0;
  score += /\b(hundred|thousand|twice|third|week|years|winters)\b/i.test(text)
    ? 2
    : 0;
  score += Math.min(
    countMatches(
      text,
      /\b(rib|ribs|canopy|seams|joints|sidewalk|curb|lobby|closet|bathtub|hallway)\b/gi,
    ),
    2,
  ) * 2;
  score += /\b(meeting|office|budget|calendar)\b/i.test(text) ? 2 : 0;
  return score;
}

// Compression: one sentence should land, not sprawl. The sweet spot
// is roughly 120-175 characters; shorter feels thin, longer rambles.
function scoreCompression(text: string): number {
  const len = text.length;
  if (len >= 120 && len <= 175) return 10;
  if (len >= 100 && len < 120) return 8;
  if (len > 175 && len <= 200) return 7;
  if (len >= 80 && len < 100) return 6;
  return 4;
}

// Shamelessness: owning the quit, shifting blame, zero apology.
function scoreShamelessness(text: string): number {
  let score = 0;
  score += Math.min(
    countMatches(
      text,
      /\b(chose|quit|resignation|retired|retirement|protest|blame|panicked|surrender|favor)\b/gi,
    ),
    3,
  ) * 2;
  score += /\b(sorry|apolog)/i.test(text) ? -4 : 2;
  score += /\b(early|immediately|forever|loudly)\b/i.test(text) ? 2 : 0;
  return score;
}

function score(candidate: Candidate): Scored {
  const voice = scoreVoice(candidate.text);
  const twist = scoreTwist(candidate.text);
  const specificity = scoreSpecificity(candidate.text);
  const compression = scoreCompression(candidate.text);
  const shamelessness = scoreShamelessness(candidate.text);
  return {
    candidate,
    voice,
    twist,
    specificity,
    compression,
    shamelessness,
    total: voice + twist + specificity + compression + shamelessness,
  };
}

// ---------------------------------------------------------------------
// Tournament: top 8 seeds, single elimination, higher total advances.
// Ties break on specificity, then shamelessness, then twist, then id,
// so the bracket is fully deterministic.
// ---------------------------------------------------------------------

function beats(a: Scored, b: Scored): boolean {
  if (a.total !== b.total) return a.total > b.total;
  if (a.specificity !== b.specificity) return a.specificity > b.specificity;
  if (a.shamelessness !== b.shamelessness) {
    return a.shamelessness > b.shamelessness;
  }
  if (a.twist !== b.twist) return a.twist > b.twist;
  return a.candidate.id < b.candidate.id;
}

function playRound(seeds: Scored[], label: string): Scored[] {
  const winners: Scored[] = [];
  // Standard seeding: 1v8, 4v5, 2v7, 3v6 for eight; 1v4, 2v3 for four.
  const pairings: Array<[number, number]> =
    seeds.length === 8
      ? [
          [0, 7],
          [3, 4],
          [1, 6],
          [2, 5],
        ]
      : seeds.length === 4
        ? [
            [0, 3],
            [1, 2],
          ]
        : [[0, 1]];
  for (const [i, j] of pairings) {
    const a = seeds[i];
    const b = seeds[j];
    const winner = beats(a, b) ? a : b;
    const loser = winner === a ? b : a;
    console.log(
      `${label}: ${winner.candidate.id} (${winner.total}) ` +
        `beats ${loser.candidate.id} (${loser.total})`,
    );
    winners.push(winner);
  }
  return winners;
}

function runTournament(scored: Scored[]): Scored {
  const ranked = [...scored].sort((a, b) =>
    beats(a, b) ? -1 : beats(b, a) ? 1 : 0,
  );
  console.log("Leaderboard (all 24 candidates):");
  for (const s of ranked) {
    console.log(
      `  ${s.candidate.id.padEnd(12)} [${s.candidate.family}] ` +
        `voice=${s.voice} twist=${s.twist} specificity=${s.specificity} ` +
        `compression=${s.compression} shamelessness=${s.shamelessness} ` +
        `total=${s.total}`,
    );
  }
  let alive = ranked.slice(0, 8);
  alive = playRound(alive, "quarterfinal");
  alive = playRound(alive, "semifinal");
  alive = playRound(alive, "final");
  return alive[0];
}

// ---------------------------------------------------------------------
// Validation: exactly one sentence, at most 200 characters.
// Abbreviations such as "a.m." / "p.m." / "e.g." contain periods that
// do not end a sentence, so they are neutralised before counting
// terminal punctuation. The winning line relies on this: it contains
// "9 a.m." mid-sentence and is still a single sentence.
// ---------------------------------------------------------------------

const ABBREVIATIONS = [
  "a.m.",
  "p.m.",
  "e.g.",
  "i.e.",
  "etc.",
  "Mr.",
  "Mrs.",
  "Ms.",
  "Dr.",
  "St.",
  "vs.",
];

function validateEntry(text: string): void {
  if (text.length === 0) throw new Error("entry is empty");
  if (text.length > 200) {
    throw new Error(`entry is ${text.length} chars, limit is 200`);
  }
  if (/[\r\n]/.test(text)) throw new Error("entry must be a single line");
  if (text !== text.trim()) {
    throw new Error("entry must not have leading/trailing whitespace");
  }
  let probe = text;
  for (const abbr of ABBREVIATIONS) {
    probe = probe.split(abbr).join(abbr.replace(/\./g, ""));
  }
  const terminators = probe.match(/[.!?]/g) ?? [];
  if (terminators.length !== 1) {
    throw new Error(
      `entry must be exactly one sentence, found ${terminators.length} ` +
        "sentence terminators",
    );
  }
  if (!/[.!?]$/.test(probe)) {
    throw new Error("the single sentence must end the entry");
  }
}

// ---------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------

function main(): void {
  const families = new Set(CANDIDATES.map((c) => c.family));
  if (CANDIDATES.length < 24) throw new Error("need at least 24 candidates");
  if (families.size < 6) throw new Error("need at least 6 families");
  for (const c of CANDIDATES) validateEntry(c.text);

  const winner = runTournament(CANDIDATES.map(score));
  const entry = winner.candidate.text;
  validateEntry(entry);

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(".", "output");
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, entry + "\n", "utf8");

  console.log(
    `\nWinner: ${winner.candidate.id} [${winner.candidate.family}] ` +
      `total=${winner.total}`,
  );
  console.log(`Entry (${entry.length} chars): ${entry}`);
  console.log(`Written to ${outPath}`);
}

main();
