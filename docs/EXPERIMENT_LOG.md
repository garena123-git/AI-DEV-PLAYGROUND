# Experiment Log

## 2026-12-05 — Environment bootstrap
- Repository: AI-DEV-PLAYGROUND
- Visibility: Public
- Default branch: main
- Goal: AI development benchmark environment
- Initial prototype: Signal Garden
- Tools planned: Context7, Superpowers, Figma, GitHub
- Verification: initial Quality checks passed; first GitHub Pages deployment succeeded
- Notes: Never commit credentials or private user data.

### 2026-12-05 — Experiment 002: FEEDBACK
- Goal: Make successful taps feel responsive without slowing the game loop.
- Tools used: GitHub connector; native Canvas, CSS, and browser APIs; Node.js built-in test runner.
- Changes: Added expanding hit rings, floating +1 feedback, score pulse, end-of-run result, and locally persisted best score. Updated the experiment label and duration tagline. Enabled automatic Pages deployment on pushes to main.
- Tests run: GitHub Actions Quality checks #10; all six existing unit tests passed.
- Results: CI passed. Pages deployment for the updated build is running after the latest commits.
- Limitations: Haptics and audio intentionally deferred; local best score is browser/device-specific. Visual timing still needs real-device confirmation.
- Next experiment: Validate hit feedback and result display on Android Chrome, then decide whether combo scoring is worth adding.

### 2026-12-06 — Experiment 003: BLINK LAB
- Goal: Validate a minimum Canvas workflow for blink animation using See-through layer exports.
- Tools used: GitHub connector, native Canvas/DOM APIs, browser-native ZIP decompression, Node.js built-in test runner.
- Changes: Added an isolated `/blink-lab/` page. It loads See-through ZIP files locally, composites the initial face/eye/hair layers, exposes layer visibility toggles, OPEN/HALF/CLOSED controls, a manual openness slider, automatic blink timing, speed control, and PNG export. Added four unit tests for blink interpolation and layer naming.
- Tests run: Four Blink Lab unit tests passed locally; GitHub Actions Quality checks #21 passed on the committed prototype.
- Results: Initial layer composition from the supplied 24-layer ZIP reconstructs the face and hair at the original 768×768 coordinates. HALF uses vertical compression of sclera/iris; CLOSED uses a mirrored, compressed upper-lash layer as a provisional lid line. GitHub Pages deployment #13 completed successfully.
- Limitations: The first version uses one global eye-opening parameter and fixed anchor/transform values. Per-eye calibration, automated eye-boundary detection, background repair, generated closed-eye assets, and sprite-sheet export are deferred. The browser must support `DecompressionStream('deflate-raw')`.
- Next experiment: Verify the ZIP import and animation on Android Chrome; tune the eye anchor and closed-lid curve against the source illustration.

Use this template for future entries:

### YYYY-MM-DD — Short title
- Goal:
- Tools used:
- Changes:
- Tests run:
- Results:
- Limitations:
- Next experiment:
