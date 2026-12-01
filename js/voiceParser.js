const SMALL_NUMS = {
  zero: 0, one: 1, won: 1, two: 2, too: 2, to: 2,
  three: 3, four: 4, for: 4, five: 5, six: 6,
  seven: 7, eight: 8, ate: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14,
  fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
};

const TENS_NUMS = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

export const TRACKER_ALIASES = {
  hydration: ["water", "hydration", "glass", "glasses", "drink", "drank"],
  workout: ["workout", "rep", "reps", "push-up", "push-ups", "pushup", "pushups", "squat", "squats", "exercise"],
  focus: ["focus", "study", "studied", "question", "questions", "session", "sessions", "pomodoro"],
  custom: ["custom"],
};

export function parseSpokenNumber(phrase) {
  const digitMatch = phrase.match(/\b\d+\b/);
  if (digitMatch) return Number(digitMatch[0]);

  const words = phrase.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/[\s-]+/);
  let currentVal = 0;
  let total = 0;
  let found = false;

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w === "to" || w === "for") {
      const prev = words[i - 1] || "";
      if (["switch", "go", "target", "goal", "step", "add", "plus", "studied"].includes(prev)) {
        continue;
      }
      if (i < words.length - 1 && !(words[i + 1] in SMALL_NUMS) && !(words[i + 1] in TENS_NUMS)) {
        continue;
      }
    }

    if (w in SMALL_NUMS) {
      currentVal += SMALL_NUMS[w];
      found = true;
    } else if (w in TENS_NUMS) {
      currentVal += TENS_NUMS[w];
      found = true;
    } else if (w === "hundred" && found) {
      currentVal = (currentVal || 1) * 100;
    } else if (found) {
      total += currentVal;
      currentVal = 0;
    }
  }
  total += currentVal;
  return found ? total : null;
}

export function findTrackersInClause(clause, sessions) {
  const matches = new Set();
  for (const [key, s] of Object.entries(sessions)) {
    const nameLower = s.label.toLowerCase();
    if (clause.includes(nameLower)) matches.add(key);
  }
  for (const [key, aliases] of Object.entries(TRACKER_ALIASES)) {
    if (!sessions[key]) continue;
    for (const alias of aliases) {
      if (new RegExp(`\\b${alias}\\b`, "i").test(clause)) {
        matches.add(key);
        break;
      }
    }
  }
  return Array.from(matches);
}

/**
 * Pure parser: converts a transcript into a list of structured intents
 * without mutating DOM or state directly.
 */
export function parseVoiceTranscript(transcript, sessions, activePreset) {
  const clean = transcript.toLowerCase().trim();
  if (!clean) return { actions: [], ambiguous: false, stop: false };

  if (/\b(stop listening|mic off|stop voice)\b/.test(clean)) {
    return { actions: [], ambiguous: false, stop: true };
  }

  const clauses = clean
    .split(/\b(?:and then|and|then)\b|,/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const actions = [];
  let ambiguous = false;

  for (const clause of clauses) {
    if (/\b(target|goal)\b/.test(clause)) {
      const num = parseSpokenNumber(clause);
      if (num !== null && num > 0) {
        const matched = findTrackersInClause(clause, sessions);
        actions.push({ type: "set_goal", tracker: matched[0] || activePreset, value: num });
      }
      continue;
    }

    if (/\bstep\b/.test(clause)) {
      const num = parseSpokenNumber(clause);
      if (num !== null && num > 0) {
        const matched = findTrackersInClause(clause, sessions);
        actions.push({ type: "set_step", tracker: matched[0] || activePreset, value: num });
      }
      continue;
    }

    if (/\b(undo|undo last)\b/.test(clause)) {
      actions.push({ type: "undo" });
      continue;
    }

    if (/\b(reset|clear)\b/.test(clause)) {
      const matched = findTrackersInClause(clause, sessions);
      actions.push({ type: "reset", tracker: matched[0] || activePreset });
      continue;
    }

    const matchedList = findTrackersInClause(clause, sessions);
    if (matchedList.length > 1) {
      ambiguous = true;
      continue;
    }

    const matchedTracker = matchedList[0] || null;
    const num = parseSpokenNumber(clause);
    const targetKey = matchedTracker || activePreset;

    if (
      matchedTracker &&
      num === null &&
      /\b(switch|open|go to|start|tracker)\b/.test(clause) &&
      !/\b(next|add|plus|minus|subtract|increase|decrease)\b/.test(clause)
    ) {
      actions.push({ type: "switch", tracker: matchedTracker });
      continue;
    }

    if (/\b(minus|subtract|decrease|back|down)\b/.test(clause)) {
      actions.push({ type: "decrement", tracker: targetKey, delta: num });
      continue;
    }

    if (
      /\b(add|plus|increase|next|count|did|drank|solved|studied|completed|finished)\b/.test(clause) ||
      (matchedTracker && num !== null)
    ) {
      actions.push({ type: "increment", tracker: targetKey, delta: num });
      continue;
    }

    if (num !== null && clause.split(/\s+/).length <= 3) {
      actions.push({ type: "set_count", tracker: targetKey, value: num });
      continue;
    }

    if (matchedTracker && clause.split(/\s+/).length <= 2) {
      actions.push({ type: "switch", tracker: matchedTracker });
    }
  }

  return { actions, ambiguous, stop: false };
}
