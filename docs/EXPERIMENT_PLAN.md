# Experiment 002 — FEEDBACK

## Hypothesis
Immediate visual confirmation at the touch point will make each successful hit feel more satisfying without reducing the pace of the 30-second score attack.

## Scope
- Add a short expanding ring at the successful hit position.
- Float a +1 label upward and fade it out.
- Briefly pulse the score counter.
- Replace the generic finished overlay with a result showing this run's score and the best score saved in the current browser.
- Keep target relocation immediate; effects must not block input.
- Keep the existing visual identity, canvas playfield, game duration, and touch model.

## Out of scope
- Audio and vibration.
- Combo scoring or difficulty scaling.
- External libraries, server dependencies, and build tooling.

## Acceptance criteria
- A successful hit produces a ring and +1 feedback at the tap location.
- A miss produces no score feedback and does not increment the score.
- Effects expire automatically and do not accumulate indefinitely.
- The score counter pulses without affecting game input.
- The finished overlay displays the final score and best score.
- Best score survives reloads where browser storage is available; storage restrictions do not prevent play.
- The game remains playable with touch and mouse input.
- Existing game-core tests continue to pass.
