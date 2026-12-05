# Blink Lab — Experiment 003

A mobile-friendly Canvas prototype for testing blink animation from See-through layer exports.

## Use
1. Open `/blink-lab/` on GitHub Pages (or serve the repository over HTTP).
2. Select the ZIP exported by See-through. The browser extracts `image.webp` through `image-24.webp` locally; the file is not uploaded.
3. Toggle layer visibility, select OPEN / HALF / CLOSED, or move the openness slider.
4. Enable auto blink and adjust interval/speed. Export the current composite as PNG.

## Prototype assumptions
- All source layers use the same 768×768 canvas and original coordinates.
- Initial composite uses rear hair, face base, brows, sclera, iris, upper lash, mouth, and front hair.
- HALF compresses sclera/iris vertically while moving the upper lash slightly down.
- CLOSED hides sclera/iris and uses a vertically mirrored, compressed upper-lash layer as a provisional closed-eye line.
- Layer 13 is available as a low-opacity comparison layer.

## Limitations
- The blink transform is global to both eyes; per-eye alignment and asymmetric blink are not implemented.
- Eye anchor and eyelid curve are currently fixed prototype values, not automatically detected.
- Background repair, AI generation, PSD editing, and sprite-sheet export are out of scope for this first prototype.
- ZIP extraction uses the browser's native `DecompressionStream('deflate-raw')` support.
