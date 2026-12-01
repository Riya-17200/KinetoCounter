import test from "node:test";
import assert from "node:assert/strict";
import { parseSpokenNumber, parseVoiceTranscript } from "../js/voiceParser.js";

const mockSessions = {
  focus: { label: "Focus Session", short: "FC", count: 0, goal: 25, step: 1 },
  hydration: { label: "Water Glasses", short: "WT", count: 0, goal: 8, step: 1 },
  workout: { label: "Workout Reps", short: "RP", count: 0, goal: 30, step: 1 },
  custom: { label: "Custom Session", short: "CS", count: 0, goal: 50, step: 1 },
};

test("parseSpokenNumber handles digits, single words, and compound numbers", () => {
  assert.equal(parseSpokenNumber("add 15"), 15);
  assert.equal(parseSpokenNumber("twenty five"), 25);
  assert.equal(parseSpokenNumber("one hundred twenty"), 120);
  assert.equal(parseSpokenNumber("switch to water"), null);
});

test("parseVoiceTranscript handles multi-tracker sentences", () => {
  const res = parseVoiceTranscript(
    "I did fifteen push-ups and drank two glasses of water",
    mockSessions,
    "focus"
  );
  assert.equal(res.ambiguous, false);
  assert.deepEqual(res.actions, [
    { type: "increment", tracker: "workout", delta: 15 },
    { type: "increment", tracker: "hydration", delta: 2 },
  ]);
});

test("parseVoiceTranscript handles add five to workout and one to water", () => {
  const res = parseVoiceTranscript(
    "Add five to workout and one to water",
    mockSessions,
    "focus"
  );
  assert.deepEqual(res.actions, [
    { type: "increment", tracker: "workout", delta: 5 },
    { type: "increment", tracker: "hydration", delta: 1 },
  ]);
});

test("parseVoiceTranscript handles target, step, switch, undo, and reset", () => {
  assert.deepEqual(
    parseVoiceTranscript("Set target to fifty", mockSessions, "focus").actions,
    [{ type: "set_goal", tracker: "focus", value: 50 }]
  );
  assert.deepEqual(
    parseVoiceTranscript("Set step to five", mockSessions, "focus").actions,
    [{ type: "set_step", tracker: "focus", value: 5 }]
  );
  assert.deepEqual(
    parseVoiceTranscript("Switch to water", mockSessions, "focus").actions,
    [{ type: "switch", tracker: "hydration" }]
  );
  assert.deepEqual(
    parseVoiceTranscript("Undo last", mockSessions, "focus").actions,
    [{ type: "undo" }]
  );
  assert.deepEqual(
    parseVoiceTranscript("Clear", mockSessions, "focus").actions,
    [{ type: "reset", tracker: "focus" }]
  );
});

test("parseVoiceTranscript flags ambiguous multi-tracker single clauses", () => {
  const res = parseVoiceTranscript("water and workout", mockSessions, "focus");
  // Split by 'and' -> each clause has one tracker, so both switch cleanly
  assert.equal(res.actions.length, 2);

  const singleClauseAmbiguous = parseVoiceTranscript(
    "water workout 5",
    mockSessions,
    "focus"
  );
  assert.equal(singleClauseAmbiguous.ambiguous, true);
  assert.equal(singleClauseAmbiguous.actions.length, 0);
});
