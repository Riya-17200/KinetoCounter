KinetoCounter — Talk. Count. Flow.
KinetoCounter is a voice-first, kinetic counting workspace built with vanilla HTML, CSS, and JavaScript. Track workouts, habits, hydration, study sessions, and custom activities with natural voice commands or quick interactions—without breaking your flow.
<p align="center">
  <a href="https://kinetocount.vercel.app"><strong>🌐 Live Demo</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/Riya-17200/KinetoCount"><strong>💻 Source Code</strong></a>
</p>Talk. Count. Flow. A flexible tracking workspace built to make everyday logging fast and frictionless.

✨ Features
- Voice-first, natural-language tracking: Log activities with conversational commands, including multi-tracker sentences (for example, “I did fifteen push-ups and drank two glasses of water”).
- Custom multi-tracker workspace: Create trackers from Fitness, Student, Productivity, and Daily Life templates; configure tags, goals, steps, reorder, edit, and delete trackers.
- Flow Mode: Full-screen, distraction-free tracking with large controls, quick undo, tracker switching, voice control, Turbo, and optional Screen Wake Lock.
- Fast controls: Increment, decrement, reset, undo, tracker switching, and keyboard shortcuts.
- Progress & insights: Daily activity, streaks, history timeline, 7-day chart, and real-time CPS feedback.
- Data portability: CSV export and JSON backup/restore.
- Kinetic feedback: Sound, vibration, progress ring, confetti, and animated feedback.
- Personalization: Dark/light themes and Aurora Pulse ambient backgrounds with intensity controls and reduced-motion support.
- PWA & offline support: Web app manifest, app icons, and service-worker caching.
- Responsive UI: Designed for desktop and mobile screens.
🎙️ Voice command examples
Say	Action
“Add five”	Add 5 to the current tracker
“Decrease by one”	Decrease the current count
“I did fifteen push-ups and drank two glasses of water”	Update multiple trackers from one sentence
“Add five to workout and one to water”	Apply separate changes to named trackers
“Set target to fifty”	Change the current tracker’s goal
“Set step to five”	Change its increment/decrement step
“Undo last”	Undo the previous action
“Switch to water” / “Open workout”	Switch tracker
“Clear”	Reset the current tracker


Voice recognition depends on browser support and microphone permission. Speech-recognition behavior and processing can vary by browser/provider.
🧭 Project structure
KinetoCount/
├── counter.html           # Main app markup and Flow Mode
├── counter.css            # UI styles, responsive layout, themes, ambient visuals
├── manifest.json           # PWA manifest
├── sw.js                  # Service worker / offline caching
├── icons/                  # App icons
├── js/
│   ├── main.js            # UI, app interactions, Flow Mode, voice integration
│   ├── storage.js         # Persistence, migration, streaks, backup and CSV logic
│   ├── audio.js           # Audio feedback and confetti
│   └── voiceParser.js     # Natural-language command parsing
└── tests/
    ├── voiceParser.test.mjs
    └── storage.test.mjs
🚀 Run locally
1. Clone the repository:git clone https://github.com/Riya-17200/KinetoCount.git
   cd KinetoCount
2. Open counter.html using VS Code Live Server (recommended). Using localhost helps with ES modules, service-worker features, and microphone permissions.
3. Allow microphone access if you want to use voice tracking.
No build step or package installation is required for the static app.
🧪 Run tests
Requires Node.js (v18+):
node --test tests/*.test.mjs
The test suite covers storage normalization and migration, persistence, streak logic, daily deltas, local date handling, CSV escaping/formula protection, backup validation, spoken-number parsing, multi-tracker voice commands, and ambiguous-command handling.
⌨️ Keyboard shortcuts
Key	Action
↑ or +	Increment by step
↓ or -	Decrement by step
Z	Undo last action
R	Reset current tracker
F	Toggle Flow Mode
V	Toggle Voice Control
M	Mute / unmute sound
Esc	Exit Flow Mode / close modal


🔐 Privacy & data
Tracker state and activity data are stored locally in the browser using local storage. The app does not require an account or its own backend. Voice recognition requires browser support and microphone permission; speech-recognition privacy and processing behavior depends on the browser/provider you use.
🛠️ Built with
- HTML5
- CSS3
- Vanilla JavaScript (ES modules)
- Web APIs (Speech Recognition, Wake Lock, Audio, Vibration where supported)
- Local Storage
- Service Workers / PWA
- Node.js built-in test runner
👩‍💻 Author
Riya · GitHub
