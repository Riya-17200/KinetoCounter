# PulseCounter — Talk. Count. Flow.

**PulseCounter** is a voice-first, kinetic counting workspace built with vanilla HTML, CSS, and JavaScript. Designed to feel like a fast, distraction-free productivity and fitness utility, it lets you track multiple habits, workout reps, and focus sessions hands-free without breaking your flow.

---

## What Makes It Different

| Normal Counter | PulseCounter |
| :--- | :--- |
| Tap screen every time | **Voice-First NLP:** Speak natural sentences (*"I did 15 push-ups and drank 2 glasses of water"*) to update multiple trackers hands-free |
| One single number | **Multi-Tracker Workspace:** Independent counts, targets, steps, streaks, and undo histories per tracker |
| Plain or cluttered UI | **Flow Mode + Wake Lock:** Full-screen distraction-free mode that keeps your screen awake |
| Silent & static | **Kinetic Feedback:** Live CPS speed, pitch-rising Web Audio synth, SVG progress ring, confetti, and Aurora Pulse ambient background |
| No data portability | **Insights & Offline PWA:** 7-day real-data activity chart, CSV export, JSON backup/restore, and Service Worker offline caching |

---

## Key Features

- **Aurora Pulse Ambient Background:** Midnight navy `#0B1020` dark-first UI with slowly drifting aqua/blue/violet aurora blobs, subtle grain, Light Mode support, `prefers-reduced-motion`, and user-configurable intensity (`Off` / `Low` / `Medium`).
- **PulseCounter Flow Mode (`F` / `Esc`):** Full-screen distraction-free interface with large `−` / `+` controls, `Turbo: Hold / Auto`, quick `Undo`, instant tracker switcher, in-mode voice control, and optional **Screen Wake Lock** (`navigator.wakeLock`).
- **Natural-Language Multi-Tracker Voice Control:**
  - Multi-tracker sentences: *"I did fifteen push-ups and drank two glasses of water"*, *"Add five to workout and one to water"*
  - Counting & adjustments: *"Add five"*, *"Decrease by one"*, *"Set target to fifty"*, *"Set step to five"*, *"Undo last"*, *"Clear"*
  - Tracker switching: *"Switch to water"*, *"Open workout"*, *"Water next"*
  - Visual states (`Listening`, `Hearing`, `Processing`, `Completed`, `Clarify`, `Unclear`, `Denied`, `Unsupported`) with animated 5-bar waveform and ambiguity guard.
- **Tracker Manager & Templates:** Create trackers from **Fitness, Student, Productivity, and Daily Life** templates, edit tags/targets/steps, reorder (`← Move` / `Move →`), and delete with confirmation.
- **Insights, History & Backup:** Collapsible 7-day activity chart, real-time CPS, daily streaks, timestamped activity timeline, **Copy** summary, **CSV** export, and **JSON Backup / Restore**.
- **PWA & Offline Ready:** Includes `manifest.json`, `192×192` / `512×512` icons, and `sw.js` Service Worker caching.

---

## Project Structure

```text
counter/
├── counter.html           # Workspace & Flow Mode markup
├── counter.css            # Aurora Pulse design system & responsive styles
├── manifest.json          # PWA manifest
├── sw.js                  # Offline Service Worker
├── icons/                 # 192x192 & 512x512 app icons
├── js/
│   ├── main.js            # UI state, Flow Mode, modals, Wake Lock & SpeechRecognition
│   ├── storage.js         # localStorage persistence & legacy v1-v3 -> v4 migration
│   ├── audio.js           # Web Audio synth & Canvas confetti
│   └── voiceParser.js     # Pure natural-language & multi-tracker command parser
└── tests/
    ├── voiceParser.test.mjs
    └── storage.test.mjs
```

---

## How to Run & Test

### Run Locally
Open `counter.html` using **VS Code Live Server** (recommended so ES modules, Service Worker caching, and microphone permissions work over `http://localhost`).

### Run Unit Tests
Requires Node.js (v18+):
```bash
node --test counter/tests/voiceParser.test.mjs counter/tests/storage.test.mjs
```

### Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `↑` or `+` | Increment by step |
| `↓` or `-` | Decrement by step |
| `Z` | Undo last action |
| `R` | Reset current tracker |
| `F` | Toggle Flow Mode |
| `V` | Toggle Voice Control |
| `M` | Mute / Unmute Sound |
| `Esc` | Exit Flow Mode / Close Modal |

---

## Author

**Riya** — [GitHub](https://github.com/Riya-17200)
