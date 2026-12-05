export function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, Number(value)));
}

export function blinkEnvelope(progress) {
  const t = clamp(progress);
  if (t < 0.45) return 1 - t / 0.45;
  if (t < 0.58) return 0;
  return clamp((t - 0.58) / 0.42);
}

export function stateLabel(openness) {
  if (openness <= 0.04) return 'CLOSED';
  if (openness < 0.96) return 'HALF';
  return 'OPEN';
}

export function getLayerFilename(index) {
  return index === 1 ? 'image.webp' : `image-${index}.webp`;
}
