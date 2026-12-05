import { clamp, blinkEnvelope, stateLabel } from '../src/blink-core.js';

const $ = (id) => document.getElementById(id);
const canvas = $('preview');
const ctx = canvas.getContext('2d');
const assets = new Map();
const layerMeta = [
  [1, '後ろ髪 / Back hair', true], [9, '顔ベース / Face base', true],
  [5, '眉 / Brows', true], [8, '白目 / Sclera', true],
  [15, '虹彩・瞳孔 / Iris', true], [6, '上まつ毛・アイライン / Upper lash', true],
  [17, '口 / Mouth', true], [11, '前髪 / Front hair', true],
  [13, '顔・表情の統合レイヤー（比較用）', false],
  [2, '補助レイヤー 02', false], [3, '補助レイヤー 03', false], [4, '補助レイヤー 04', false],
  [7, '補助レイヤー 07', false], [10, '補助レイヤー 10', false], [12, '補助レイヤー 12', false],
  [14, '補助レイヤー 14', false], [16, '補助レイヤー 16', false], [18, '補助レイヤー 18', false],
  [19, '補助レイヤー 19', false], [20, '補助レイヤー 20', false], [21, '補助レイヤー 21', false],
  [22, '補助レイヤー 22', false], [23, '補助レイヤー 23', false], [24, '補助レイヤー 24', false]
];
const visible = new Map(layerMeta.map(([n,,on]) => [n,on]));
let openness = 1, raf = 0, blinkStart = 0, blinkDuration = 220, isBlinking = false;
let lastBlink = performance.now(), nextBlinkDelay = 3000;

function image(n) { return assets.get(n); }
function drawLayer(n) { if (visible.get(n) && image(n)) ctx.drawImage(image(n), 0, 0, 768, 768); }

function drawEyeParts() {
  const sclera = image(8), iris = image(15), lash = image(6);
  if (!sclera || !iris || !lash) return;
  const open = clamp(openness), eyeAnchorY = 452, scale = Math.max(0.035, open);
  if (open > 0.035) {
    ctx.save();
    ctx.translate(0, eyeAnchorY * (1 - scale));
    ctx.scale(1, scale);
    if (visible.get(8)) ctx.drawImage(sclera, 0, 0, 768, 768);
    if (visible.get(15)) ctx.drawImage(iris, 0, 0, 768, 768);
    ctx.restore();
    if (visible.get(6)) {
      ctx.save(); ctx.translate(0, (1 - open) * 15); ctx.drawImage(lash, 0, 0, 768, 768); ctx.restore();
    }
  } else if (visible.get(6)) {
    // Provisional closed lid: mirror the extracted upper lash around its lower-eye anchor.
    const lidAnchorY = 415;
    ctx.save(); ctx.translate(0, lidAnchorY * 1.2); ctx.scale(1, -0.20); ctx.drawImage(lash, 0, 0, 768, 768); ctx.restore();
  }
}

function render() {
  ctx.clearRect(0, 0, 768, 768);
  drawLayer(1); drawLayer(9); drawLayer(5); drawEyeParts(); drawLayer(17); drawLayer(11);
  if (visible.get(13)) { ctx.save(); ctx.globalAlpha = 0.35; drawLayer(13); ctx.restore(); }
  $('opennessValue').textContent = `${Math.round(openness * 100)}%`;
  $('frameLabel').textContent = `${stateLabel(openness)} · ${Math.round(openness * 100)}%`;
  document.querySelectorAll('.state-button').forEach((b) => b.classList.toggle('active', Math.abs(Number(b.dataset.state) - openness) < 0.02));
}

function buildLayerList() {
  const list = $('layerList'); list.replaceChildren();
  layerMeta.forEach(([n,label]) => {
    const row = document.createElement('label'); row.className = `layer-row${visible.get(n) ? '' : ' disabled'}`;
    const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.checked = visible.get(n);
    checkbox.addEventListener('change', () => { visible.set(n, checkbox.checked); row.classList.toggle('disabled', !checkbox.checked); render(); });
    const name = document.createElement('span'); name.textContent = label;
    const tag = document.createElement('em'); tag.textContent = image(n) ? 'LOADED' : 'EMPTY';
    row.append(checkbox, name, tag); list.append(row);
  });
}

async function inflateRaw(data) {
  if (typeof DecompressionStream === 'undefined') throw new Error('このブラウザはZIPの展開に対応していません。Chromeの最新版をお試しください。');
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function readZip(file) {
  const bytes = new Uint8Array(await file.arrayBuffer()), view = new DataView(bytes.buffer);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('ZIPの終端情報が見つかりません。');
  const count = view.getUint16(eocd + 10, true); let cursor = view.getUint32(eocd + 16, true);
  const decoded = new Map(), decoder = new TextDecoder();
  for (let i = 0; i < count; i++) {
    if (view.getUint32(cursor, true) !== 0x02014b50) break;
    const method = view.getUint16(cursor + 10, true), compressedSize = view.getUint32(cursor + 20, true);
    const nameLen = view.getUint16(cursor + 28, true), extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true), localOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(bytes.slice(cursor + 46, cursor + 46 + nameLen)).split('/').pop();
    cursor += 46 + nameLen + extraLen + commentLen;
    if (!/^image(?:-\d+)?\.webp$/i.test(name)) continue;
    const localNameLen = view.getUint16(localOffset + 26, true), localExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const compressed = bytes.slice(dataStart, dataStart + compressedSize);
    const raw = method === 0 ? compressed : method === 8 ? await inflateRaw(compressed) : null;
    if (!raw) continue;
    const n = name.toLowerCase() === 'image.webp' ? 1 : Number(name.match(/image-(\d+)\.webp/i)[1]);
    decoded.set(n, new Blob([raw], {type:'image/webp'}));
  }
  return decoded;
}

async function loadZip(file) {
  $('loadState').textContent = '読み込み中…'; $('fileInfo').textContent = file.name;
  try {
    const decoded = await readZip(file); assets.clear();
    for (const [n, blob] of decoded) {
      const url = URL.createObjectURL(blob), img = new Image(); img.src = url; await img.decode(); assets.set(n, img);
    }
    if (!assets.has(9) || !assets.has(8) || !assets.has(6) || !assets.has(15)) throw new Error('必要な目・顔レイヤーが見つかりません。See-throughの出力ZIPか確認してください。');
    $('emptyState').hidden = true; $('loadState').textContent = `${assets.size}/24 LAYERS`;
    $('loadState').classList.add('ready'); $('exportPng').disabled = false;
    $('fileInfo').textContent = `${assets.size}枚を読み込みました · 768×768`;
    buildLayerList(); render();
  } catch (error) { $('loadState').textContent = '読込エラー'; $('fileInfo').textContent = error.message; }
}

function setOpenness(value) {
  openness = clamp(Number(value) / 100); $('openness').value = String(Math.round(openness * 100)); render();
}
function playBlink() {
  if (!assets.size || isBlinking) return;
  isBlinking = true; blinkStart = performance.now(); lastBlink = blinkStart;
  const step = (now) => {
    const progress = (now - blinkStart) / blinkDuration;
    if (progress >= 1) { isBlinking = false; setOpenness(100); return; }
    setOpenness(blinkEnvelope(progress) * 100); raf = requestAnimationFrame(step);
  };
  cancelAnimationFrame(raf); raf = requestAnimationFrame(step);
}
function autoLoop(now) {
  if ($('autoBlink').checked && assets.size && !isBlinking && now - lastBlink > nextBlinkDelay) {
    nextBlinkDelay = (Number($('interval').value) + (Math.random() * 1.8 - 0.9)) * 1000; playBlink();
  }
  requestAnimationFrame(autoLoop);
}

$('zipInput').addEventListener('change', (e) => { const file = e.target.files?.[0]; if (file) loadZip(file); });
$('openness').addEventListener('input', (e) => { cancelAnimationFrame(raf); isBlinking = false; setOpenness(e.target.value); });
document.querySelectorAll('.state-button').forEach((b) => b.addEventListener('click', () => { cancelAnimationFrame(raf); isBlinking = false; setOpenness(Number(b.dataset.state) * 100); }));
$('interval').addEventListener('input', (e) => $('intervalValue').textContent = `${Number(e.target.value).toFixed(1)}秒`);
$('duration').addEventListener('input', (e) => { blinkDuration = Number(e.target.value); $('durationValue').textContent = `${blinkDuration}ms`; });
$('blinkOnce').addEventListener('click', playBlink);
$('exportPng').addEventListener('click', () => { const a = document.createElement('a'); a.download = `blink-${stateLabel(openness).toLowerCase()}.png`; a.href = canvas.toDataURL('image/png'); a.click(); });
render(); requestAnimationFrame(autoLoop);
