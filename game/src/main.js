// Aurora Mail Run — a night-post flight over a frozen fjord.
// One canvas, no libraries, no network. The fjord is one analytic heightfield:
// the same function shades the terrain, grows the pines, seats the villages and
// decides what the ski-plane can hit, so what you see is what you can crash into.
//
// Course: seven amber mail beacons up the fjord (thread them in order), three
// parcel drops to lit villages (B), then a landing on ice runway 18 at the
// far end. Chase view and a lit-instrument cockpit (C).

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
}
window.addEventListener('resize', resize); resize();

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
// Deterministic RNG so every screenshot and every run sees the same fjord.
let seed = 19621224;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const rr = (a, b) => a + rnd() * (b - a);

// ---------------------------------------------------------------- the fjord
// The frozen channel wanders north; mountains wall it on both sides.
const channelX = z => 620 * Math.sin(z / 1500) + 240 * Math.sin(z / 640 + 1.7);
const RUNWAY = { x: channelX(3550), z: 3550, len: 780, wid: 64, hdg: 0 }; // ice strip, heading north

function terrainH(x, z) {
  const d = Math.abs(x - channelX(z));
  // Glacier-carved walls: flat ice in the channel, steep rock, snowy tops.
  let h = Math.pow(smooth((d - 330) / 1050), 1.6) * 560;
  h += smooth((d - 700) / 900) * (150 * Math.sin(x / 420 + z / 310) + 110 * Math.sin(z / 230 - x / 510));
  h += smooth((d - 420) / 500) * 46 * Math.sin(x / 130 + z / 97) * Math.sin(z / 151);
  // The fjord closes in at both ends of the course.
  h += smooth((Math.abs(z) - 4600) / 1400) * 420;
  h += smooth((Math.abs(x) - 3400) / 1200) * 380;
  // Flatten the ice runway and its apron into the frozen lake.
  const rdx = Math.abs(x - RUNWAY.x), rdz = Math.abs(z - RUNWAY.z);
  const flat = smooth((RUNWAY.len / 2 + 260 - rdz) / 260) * smooth((RUNWAY.wid / 2 + 240 - rdx) / 240);
  return lerp(Math.max(0, h), 0, flat);
}

// Seven mail beacons strung up the fjord, alternating banks for a slalom feel.
const RINGS = [
  { z: -2050, off: -60,  alt: 210, name: 'Sørvik beacon' },
  { z: -1150, off: 330,  alt: 265, name: 'Fiskebu beacon' },
  { z: -260,  off: -380, alt: 190, name: 'Bjørkhaug beacon' },
  { z: 640,   off: 260,  alt: 320, name: 'Isbre beacon' },
  { z: 1420,  off: -300, alt: 230, name: 'Nordlys beacon' },
  { z: 2160,  off: 340,  alt: 300, name: 'Fyrvika beacon' },
  { z: 2820,  off: -40,  alt: 175, name: 'Runway beacon' },
].map(r => ({ ...r, x: channelX(r.z) + r.off, radius: 58, hit: false, centre: 0 }));

// Villages on the shore terraces; three of them wait for a parcel drop.
const VILLAGES = [
  { z: -1980, side: -1, name: 'Sørvik',    houses: 14, drop: false },
  { z: -1080, side: 1,  name: 'Fiskebu',   houses: 18, drop: true },
  { z: -190,  side: -1, name: 'Bjørkhaug', houses: 12, drop: false },
  { z: 720,   side: 1,  name: 'Isbre',     houses: 16, drop: true },
  { z: 1500,  side: -1, name: 'Nordlys',   houses: 13, drop: false },
  { z: 2240,  side: 1,  name: 'Fyrvika',   houses: 19, drop: true },
].map(v => {
  const x = channelX(v.z) + v.side * 470;
  return { ...v, x, y: terrainH(x, v.z), delivered: false };
});
const LIGHTHOUSE = { x: channelX(2380) - 430, z: 2380 };
LIGHTHOUSE.y = terrainH(LIGHTHOUSE.x, LIGHTHOUSE.z);

// Houses, pines and shore rocks, seated once on the heightfield.
const HOUSES = [], PINES = [], ROCKS = [];
for (const v of VILLAGES) {
  for (let i = 0; i < v.houses; i++) {
    const x = v.x + rr(-190, 190), z = v.z + rr(-210, 210);
    HOUSES.push({ x, z, y: terrainH(x, z), w: rr(16, 30), d: rr(14, 24), h: rr(9, 16),
      rot: rr(-0.5, 0.5), hue: [8, 42, 205, 355, 28][Math.floor(rnd() * 5)], lit: rnd() });
  }
  // A white church with a spire in every village — the post pilot's landmark.
  HOUSES.push({ x: v.x, z: v.z + 40, y: terrainH(v.x, v.z + 40), w: 20, d: 34, h: 17,
    rot: 0.1, hue: 0, lit: 0.9, church: true });
}
for (let i = 0; i < 1500; i++) {
  const z = rr(-4200, 4400), side = rnd() < 0.5 ? -1 : 1;
  const x = channelX(z) + side * rr(360, 1250);
  const y = terrainH(x, z);
  if (y > 300) continue; // tree line
  PINES.push({ x, z, y, s: rr(0.7, 1.5) });
}
for (let i = 0; i < 130; i++) {
  const z = rr(-4000, 4300), side = rnd() < 0.5 ? -1 : 1;
  const x = channelX(z) + side * rr(300, 520);
  ROCKS.push({ x, z, y: terrainH(x, z), s: rr(4, 15), rot: rr(0, TAU) });
}
const STARS = Array.from({ length: 340 }, () => ({ a: rnd() * TAU, e: Math.pow(rnd(), 0.6), s: rr(0.5, 1.9), tw: rr(0, TAU) }));

// ---------------------------------------------------------------- game state
const plane = {};
let mode = 'title';            // title | flying | paused | crashed | finished
let cockpit = false, muted = false, simT = 0, runT = 0;
let score = 0, combo = 0, parcelsLeft = 3, parcelsDropped = [];
let toast = '', toastT = 0, shake = 0, gust = 0;
const keys = new Set();
const mouse = { x: 0, y: 0, active: false };

function reset() {
  Object.assign(plane, {
    x: channelX(-2850), y: 240, z: -2850,
    hdg: 0.06, pitch: 0.02, roll: 0, speed: 92, throttle: 0.72, vy: 0,
  });
  for (const r of RINGS) { r.hit = false; r.centre = 0; }
  for (const v of VILLAGES) v.delivered = false;
  score = 0; combo = 0; runT = 0; parcelsLeft = 3; parcelsDropped = [];
  toast = 'Thread the amber beacons — Sørvik first'; toastT = 4;
}
reset();

const nextRing = () => RINGS.find(r => !r.hit) || null;
const ringsDone = () => RINGS.filter(r => r.hit).length;
function say(msg, secs = 3) { toast = msg; toastT = secs; }

// ------------------------------------------------------------------- audio
// Engine + wind are synthesised; chimes mark beacons, parcels and the landing.
let AC = null, engOsc = null, engGain = null, windGain = null;
function startAudio() {
  if (AC || muted) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    engOsc = AC.createOscillator(); engOsc.type = 'sawtooth';
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    engGain = AC.createGain(); engGain.gain.value = 0.05;
    engOsc.connect(lp).connect(engGain).connect(AC.destination); engOsc.start();
    const buf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700;
    windGain = AC.createGain(); windGain.gain.value = 0.02;
    src.connect(bp).connect(windGain).connect(AC.destination); src.start();
  } catch (e) { AC = null; }
}
function tone(freq, dur = 0.18, gain = 0.12, delay = 0, type = 'sine') {
  if (!AC || muted) return;
  const t = AC.currentTime + delay;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
}
const chime = centre => { tone(centre ? 1180 : 880, 0.35, 0.14); tone(centre ? 1770 : 1320, 0.4, 0.1, 0.09); };

// ------------------------------------------------------------------- input
window.addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.code === 'KeyC') cockpit = !cockpit;
  if (e.code === 'KeyM') { muted = !muted; if (engGain) engGain.gain.value = muted ? 0 : 0.05; }
  if (e.code === 'KeyP' && (mode === 'flying' || mode === 'paused')) mode = mode === 'flying' ? 'paused' : 'flying';
  if (e.code === 'KeyR') { reset(); mode = 'flying'; }
  if (e.code === 'KeyB') dropParcel();
  if ((e.code === 'Enter' || e.code === 'Space') && mode !== 'flying') startRun();
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('mousemove', e => {
  mouse.x = (e.clientX / W) * 2 - 1; mouse.y = (e.clientY / H) * 2 - 1; mouse.active = true;
});
window.addEventListener('wheel', e => {
  plane.throttle = clamp(plane.throttle - Math.sign(e.deltaY) * 0.06, 0, 1);
}, { passive: true });
document.getElementById('startBtn').addEventListener('click', startRun);
function startRun() {
  if (mode === 'flying') return;
  reset(); mode = 'flying';
  document.getElementById('title').classList.add('hidden');
  startAudio(); if (AC && AC.state === 'suspended') AC.resume();
}

function dropParcel() {
  if (mode !== 'flying' || parcelsLeft <= 0) return;
  parcelsLeft--;
  parcelsDropped.push({
    x: plane.x, y: plane.y - 4, z: plane.z,
    vx: Math.sin(plane.hdg) * plane.speed * 0.51, vz: Math.cos(plane.hdg) * plane.speed * 0.51,
    vy: 0, landed: false, scored: false,
  });
  say(parcelsLeft > 0 ? `Parcel away — ${parcelsLeft} left in the hold` : 'Last parcel away!');
  tone(520, 0.15, 0.08, 0, 'triangle');
}

// ------------------------------------------------------------------ physics
function step(dt) {
  simT += dt;
  if (mode !== 'flying') return;
  runT += dt;
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');
  const up = keys.has('ArrowDown') || keys.has('KeyS');   // pull back to climb
  const down = keys.has('ArrowUp') || keys.has('KeyW');
  let rollIn = (right ? 1 : 0) - (left ? 1 : 0);
  let pitchIn = (up ? 1 : 0) - (down ? 1 : 0);
  if (mouse.active && !rollIn && !pitchIn) { rollIn = clamp(mouse.x * 1.4, -1, 1); pitchIn = clamp(-mouse.y * 1.2, -1, 1); }
  if (keys.has('ShiftLeft') || keys.has('ShiftRight')) plane.throttle = clamp(plane.throttle + dt * 0.55, 0, 1);
  if (keys.has('ControlLeft') || keys.has('ControlRight')) plane.throttle = clamp(plane.throttle - dt * 0.55, 0, 1);

  // Katabatic gusts spill off the glaciers in slow, readable pulses.
  gust = Math.sin(simT * 0.23) * Math.sin(simT * 0.071 + 2) ;
  const gustRoll = gust * 0.16 * smooth((plane.y - 60) / 300);

  plane.roll = lerp(plane.roll, rollIn * 0.95 + gustRoll, 1 - Math.exp(-dt * 3.2));
  plane.pitch = lerp(plane.pitch, pitchIn * 0.42, 1 - Math.exp(-dt * 2.6));
  const turnRate = Math.tan(plane.roll) * 9.81 / Math.max(28, plane.speed * 0.514);
  plane.hdg += turnRate * dt;

  const boost = keys.has('Space') ? 26 : 0;
  const targetSpeed = 34 + plane.throttle * 96 + boost - plane.pitch * 46;
  plane.speed = lerp(plane.speed, targetSpeed, 1 - Math.exp(-dt * 0.55));
  const stalled = plane.speed < 54;
  plane.vy = Math.sin(plane.pitch) * plane.speed * 0.514 - (stalled ? (54 - plane.speed) * 0.55 : 0);
  const prev = { x: plane.x, y: plane.y, z: plane.z };
  const v = plane.speed * 0.514;
  plane.x += Math.sin(plane.hdg) * Math.cos(plane.pitch) * v * dt + gust * 2.2 * dt;
  plane.z += Math.cos(plane.hdg) * Math.cos(plane.pitch) * v * dt;
  plane.y += plane.vy * dt;
  plane.y = Math.min(plane.y, 950);
  shake = stalled ? 0.5 : Math.abs(gust) > 0.82 ? 0.22 : 0;

  // Beacon threading: crossing the ring plane within its radius scores,
  // dead-centre crossings feed the combo.
  const ring = nextRing();
  if (ring) {
    const crossed = (prev.z - ring.z) * (plane.z - ring.z) <= 0 && Math.abs(plane.z - ring.z) < 60;
    if (crossed && Math.sign(plane.z - prev.z) !== 0) {
      const t = (ring.z - prev.z) / (plane.z - prev.z || 1);
      const cx = lerp(prev.x, plane.x, t), cy = lerp(prev.y, plane.y, t);
      const dist = Math.hypot(cx - ring.x, cy - ring.alt);
      if (dist < ring.radius) {
        ring.hit = true; ring.centre = 1 - dist / ring.radius;
        combo = ring.centre > 0.72 ? combo + 1 : 0;
        const pts = 300 + Math.round(ring.centre * 400) + combo * 150;
        score += pts; chime(ring.centre > 0.72);
        const nxt = nextRing();
        say(nxt ? `${ring.name} threaded +${pts}${combo ? ` · combo ×${combo}` : ''} — next: ${nxt.name}`
                : `${ring.name} threaded +${pts} — now land on ice runway 18`, 3.6);
      } else if (Math.abs(plane.z - ring.z) < 4 && dist < ring.radius * 2.4) {
        combo = 0; say(`Missed ${ring.name} — circle back through the amber ring`, 3);
        tone(240, 0.3, 0.1, 0, 'triangle');
      }
    }
  }

  // Parcels fall under a little orange parachute and drift with the gust.
  for (const p of parcelsDropped) {
    if (p.landed) continue;
    p.vy = Math.max(p.vy - 22 * dt, -9);
    p.vx *= (1 - dt * 0.5); p.vz *= (1 - dt * 0.5);
    p.x += (p.vx + gust * 3) * dt; p.z += p.vz * dt; p.y += p.vy * dt;
    const ground = terrainH(p.x, p.z);
    if (p.y <= ground + 2) {
      p.y = ground + 2; p.landed = true;
      const vlg = VILLAGES.find(v => v.drop && !v.delivered && Math.hypot(p.x - v.x, p.z - v.z) < 260);
      if (vlg) {
        vlg.delivered = true; p.scored = true; score += 500;
        say(`Post delivered to ${vlg.name}! +500 — the village lights flicker thanks`, 4);
        tone(740, 0.3, 0.12); tone(1108, 0.45, 0.12, 0.12);
      } else say('Parcel down in the snow — the reindeer will find it eventually', 3);
    }
  }

  // Ground contact: a gentle arrival on the ice strip after the last beacon
  // finishes the run; anything else is a snowdrift with paperwork.
  const ground = terrainH(plane.x, plane.z);
  if (plane.y <= ground + 3) {
    const onStrip = Math.abs(plane.x - RUNWAY.x) < RUNWAY.wid / 2 &&
                    Math.abs(plane.z - RUNWAY.z) < RUNWAY.len / 2;
    const gentle = plane.vy > -6 && Math.abs(plane.roll) < 0.35 && plane.speed < 118;
    if (onStrip && gentle && !nextRing()) {
      mode = 'finished';
      const timeBonus = Math.max(0, Math.round(2400 - runT * 9));
      const parcelBonus = VILLAGES.filter(v => v.delivered).length * 250;
      score += 1000 + timeBonus + parcelBonus;
      say(`Touchdown on the ice — mail run complete!`, 6);
      [659, 880, 1108, 1318].forEach((f, i) => tone(f, 0.5, 0.12, i * 0.14));
    } else if (onStrip && gentle && nextRing()) {
      plane.y = ground + 3; plane.vy = Math.abs(plane.vy) * 0.2; // ski bounce, keep flying
      say('Too soon — beacons still waiting up the fjord', 2.6);
    } else {
      mode = 'crashed'; shake = 1;
      say(onStrip ? 'Hard arrival — the skis dig in and the post spills' :
          'Into a snowdrift. The aurora pretends not to notice.', 6);
      tone(110, 0.7, 0.16, 0, 'sawtooth');
    }
  }
  if (toastT > 0) toastT -= dt;
  if (engOsc && !muted) {
    engOsc.frequency.value = 52 + plane.throttle * 74 + (keys.has('Space') ? 16 : 0);
    windGain.gain.value = 0.008 + plane.speed / 4200;
  }
}

// ----------------------------------------------------------------- renderer
// A small software 3D pipeline: camera basis from heading/pitch/roll, painter
// sort by depth. Enough for a whole fjord at 60 fps in plain canvas 2D.
const cam = { x: 0, y: 0, z: 0, hdg: 0, pitch: 0, roll: 0 };
function placeCamera() {
  const back = cockpit ? 0 : 40, up = cockpit ? 2.2 : 13;
  cam.hdg = plane.hdg; cam.pitch = plane.pitch * (cockpit ? 1 : 0.72);
  cam.roll = plane.roll * (cockpit ? 1 : 0.62);
  cam.x = plane.x - Math.sin(plane.hdg) * back;
  cam.z = plane.z - Math.cos(plane.hdg) * back;
  cam.y = plane.y + up - Math.sin(plane.pitch) * back * 0.6;
}
let FOCAL = 800, COSH = 1, SINH = 0, COSP = 1, SINP = 0, COSR = 1, SINR = 0;
function beginFrame() {
  FOCAL = H * 1.02;
  COSH = Math.cos(cam.hdg); SINH = Math.sin(cam.hdg);
  COSP = Math.cos(cam.pitch); SINP = Math.sin(cam.pitch);
  COSR = Math.cos(cam.roll); SINR = Math.sin(cam.roll);
}
// World -> screen. Returns null behind the camera. d = depth in metres.
function proj(x, y, z) {
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const fwd = dx * SINH + dz * COSH;
  if (fwd < 2) return null;
  let right = dx * COSH - dz * SINH;
  let up = dy;
  const f2 = fwd * COSP + up * SINP;
  up = up * COSP - fwd * SINP;
  if (f2 < 2) return null;
  const r2 = right * COSR - up * SINR;
  const u2 = right * SINR + up * COSR;
  return { x: W / 2 + (r2 / f2) * FOCAL, y: H / 2 - (u2 / f2) * FOCAL, d: f2, s: FOCAL / f2 };
}
function poly(pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
const mixc = (a, b, t) => `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;

function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#02081a'); g.addColorStop(0.42, '#07203c');
  g.addColorStop(0.72, '#0d3a52'); g.addColorStop(1, '#155263');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // Stars ride the heading so turns feel real; they fade near the horizon.
  ctx.save();
  for (const s of STARS) {
    let a = s.a - cam.hdg;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    if (Math.abs(a) > 1.25) continue;
    const x = W / 2 + Math.tan(a) * FOCAL * 0.92;
    const y = H * 0.52 - s.e * H * 0.55 - cam.pitch * FOCAL * 0.5 + Math.tan(cam.roll) * (x - W / 2) * 0.6;
    if (y < -4 || y > H * 0.62) continue;
    const tw = 0.55 + 0.45 * Math.sin(simT * 2.2 + s.tw);
    ctx.globalAlpha = tw * (1 - s.e * 0.25);
    ctx.fillStyle = '#eaf4ff';
    ctx.beginPath(); ctx.arc(x, y, s.s, 0, TAU); ctx.fill();
  }
  ctx.restore();

  // The moon, low over the eastern wall, with a halo in the ice haze.
  let ma = Math.atan2(Math.sin(0.62 - cam.hdg), Math.cos(0.62 - cam.hdg));
  if (Math.abs(ma) < 1.3) {
    const mx = W / 2 + Math.tan(ma) * FOCAL * 0.92;
    const my = H * 0.16 - cam.pitch * FOCAL * 0.5;
    const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 130);
    halo.addColorStop(0, 'rgba(220,238,255,0.5)'); halo.addColorStop(1, 'rgba(220,238,255,0)');
    ctx.fillStyle = halo; ctx.fillRect(mx - 130, my - 130, 260, 260);
    ctx.fillStyle = '#f2f7ff'; ctx.beginPath(); ctx.arc(mx, my, 26, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(170,195,225,0.55)';
    for (const [ox, oy, r] of [[-8, -5, 6], [7, 8, 4.5], [10, -9, 3.5], [-3, 11, 3]]) {
      ctx.beginPath(); ctx.arc(mx + ox, my + oy, r, 0, TAU); ctx.fill();
    }
  }

  // Aurora: three breathing curtains of green, teal and violet light.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const bands = [
    { y: 0.09, amp: 34, hue: '64,255,178', a: 0.13, sp: 0.11, ph: 0 },
    { y: 0.15, amp: 42, hue: '52,214,255', a: 0.10, sp: 0.07, ph: 2.1 },
    { y: 0.04, amp: 26, hue: '168,110,255', a: 0.08, sp: 0.05, ph: 4.4 },
  ];
  for (const b of bands) {
    const baseY = H * b.y - cam.pitch * FOCAL * 0.45;
    const grad = ctx.createLinearGradient(0, baseY - 30, 0, baseY + H * 0.34);
    grad.addColorStop(0, `rgba(${b.hue},0)`);
    grad.addColorStop(0.25, `rgba(${b.hue},${b.a})`);
    grad.addColorStop(1, `rgba(${b.hue},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    const N = 56;
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * W;
      const sway = Math.sin(i * 0.32 + simT * b.sp * TAU + b.ph + cam.hdg * 2.2) * b.amp
                 + Math.sin(i * 0.09 - simT * b.sp * 3 + b.ph) * b.amp * 0.7;
      const y = baseY + sway + Math.tan(cam.roll) * (x - W / 2) * 0.55;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    for (let i = N; i >= 0; i--) {
      const x = (i / N) * W;
      const sway = Math.sin(i * 0.32 + simT * b.sp * TAU + b.ph + cam.hdg * 2.2) * b.amp
                 + Math.sin(i * 0.09 - simT * b.sp * 3 + b.ph) * b.amp * 0.7;
      const rays = 26 * Math.sin(i * 1.7 + simT * 0.7 + b.ph);
      ctx.lineTo(x, baseY + sway + H * 0.23 + rays + Math.tan(cam.roll) * (x - W / 2) * 0.55);
    }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// Terrain shading by height and steepness, moonlit blue with warm shore ice.
function groundColour(h, slope, x, z) {
  const dChan = Math.abs(x - channelX(z));
  let c;
  if (h < 4 && dChan < 430) c = [92, 142, 176];                    // frozen lake ice
  else if (h < 26) c = [172, 198, 222];                             // shore snow
  else if (slope > 0.85 && h < 430) c = [52, 66, 92];               // bare rock walls
  else if (h < 210) c = [74, 116, 118];                             // pine-dark slopes
  else c = [170, 196, 222];                                         // high snowfields
  const shade = clamp(1.06 - slope * 0.34, 0.55, 1.1);
  return [c[0] * shade, c[1] * shade, c[2] * shade];
}

function drawTerrain() {
  const step = 150, R = 4700;
  const gx0 = Math.floor((cam.x - R) / step), gx1 = Math.ceil((cam.x + R) / step);
  const gz0 = Math.floor((cam.z - R) / step), gz1 = Math.ceil((cam.z + R) / step);
  const quads = [];
  for (let gz = gz0; gz < gz1; gz++) {
    for (let gx = gx0; gx < gx1; gx++) {
      const x = gx * step, z = gz * step;
      const dcx = x + step / 2 - cam.x, dcz = z + step / 2 - cam.z;
      if (dcx * dcx + dcz * dcz > R * R) continue;
      if (dcx * SINH + dcz * COSH < -step) continue; // behind us
      const h00 = terrainH(x, z), h10 = terrainH(x + step, z);
      const h01 = terrainH(x, z + step), h11 = terrainH(x + step, z + step);
      const p = [proj(x, h00, z), proj(x + step, h10, z), proj(x + step, h11, z + step), proj(x, h01, z + step)];
      if (p.some(q => !q)) continue;
      const hMid = (h00 + h10 + h01 + h11) / 4;
      const slope = Math.max(Math.abs(h10 - h00), Math.abs(h01 - h00)) / step;
      const col = groundColour(hMid, slope, x + step / 2, z + step / 2);
      if (hMid < 4) { // pressure ridges and cracks break up the lake ice
        const j = 0.92 + ((gx * 73856093 ^ gz * 19349663) >>> 0) % 100 / 100 * 0.16;
        col[0] *= j; col[1] *= j; col[2] *= j;
      }
      quads.push({ p, d: Math.hypot(dcx, dcz), c: col });
    }
  }
  quads.sort((a, b) => b.d - a.d);
  for (const q of quads) {
    const fog = smooth((q.d - 1500) / 3200);
    poly(q.p, mixc(q.c, [26, 58, 86], fog * 0.78));
  }
}

function glow(x, y, r, colour, alpha = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour.replace('A', alpha));
  g.addColorStop(1, colour.replace('A', 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// The ice strip: ploughed snow, threshold bars, edge lanterns, approach lights.
function drawRunway() {
  const { x, z, len, wid } = RUNWAY;
  const corners = [
    proj(x - wid / 2, 0.4, z - len / 2), proj(x + wid / 2, 0.4, z - len / 2),
    proj(x + wid / 2, 0.4, z + len / 2), proj(x - wid / 2, 0.4, z + len / 2),
  ];
  if (corners.some(c => !c)) return;
  poly(corners, '#b9d4e6');
  // Centreline dashes and the big 18 at the threshold.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 9; i++) {
    const zz = z - len / 2 + 70 + i * 78;
    const a = proj(x, 0.6, zz), b = proj(x, 0.6, zz + 38);
    if (a && b) { ctx.lineWidth = Math.max(1, a.s * 1.6); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  const t18 = proj(x, 0.6, z - len / 2 + 46);
  if (t18 && t18.d < 2600) {
    ctx.save(); ctx.translate(t18.x, t18.y); ctx.scale(1, 0.42);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `700 ${Math.max(10, t18.s * 30)}px Verdana`;
    ctx.textAlign = 'center'; ctx.fillText('18', 0, 0); ctx.restore();
  }
  // Edge lanterns amber, threshold green, far end red; approach strobes south.
  for (let i = 0; i <= 10; i++) {
    const zz = z - len / 2 + (i / 10) * len;
    for (const side of [-1, 1]) {
      const p = proj(x + side * (wid / 2 + 7), 2.5, zz);
      if (!p || p.d > 4200) continue;
      const col = i === 0 ? '80,255,150' : i === 10 ? '255,90,80' : '255,190,90';
      glow(p.x, p.y, clamp(p.s * 9, 3, 26), `rgba(${col},A)`, 0.55);
      ctx.fillStyle = `rgb(${col})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.s * 1.1, 1, 4), 0, TAU); ctx.fill();
    }
  }
  for (let i = 1; i <= 5; i++) {
    const zz = z - len / 2 - i * 90;
    const p = proj(x, 2, zz);
    if (!p) continue;
    const blink = (simT * 1.4 + i * 0.16) % 1 < 0.14;
    glow(p.x, p.y, blink ? 30 : 12, 'rgba(255,240,200,A)', blink ? 0.8 : 0.3);
    ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, TAU); ctx.fill();
  }
  // Two hangars and a windsock by the apron.
  drawHouse({ x: x + 95, z: z - 120, y: 0, w: 54, d: 40, h: 18, rot: 0.05, hue: 205, lit: 0.8 });
  drawHouse({ x: x + 105, z: z + 30, y: 0, w: 44, d: 34, h: 15, rot: -0.04, hue: 8, lit: 0.7 });
  const ws = proj(x - 70, 0, z - 200), wt = proj(x - 70, 15, z - 200);
  if (ws && wt) {
    ctx.strokeStyle = '#dfe9f4'; ctx.lineWidth = Math.max(1, ws.s * 0.5);
    ctx.beginPath(); ctx.moveTo(ws.x, ws.y); ctx.lineTo(wt.x, wt.y); ctx.stroke();
    const tip = proj(x - 70 + 9 + gust * 4, 14, z - 200);
    if (tip) { ctx.strokeStyle = '#ff8a3c'; ctx.lineWidth = Math.max(2, ws.s * 1.1);
      ctx.beginPath(); ctx.moveTo(wt.x, wt.y); ctx.lineTo(tip.x, tip.y); ctx.stroke(); }
  }
}

// A shore house: coloured walls, snow roof, windows lit against the night.
function drawHouse(hs) {
  const c = proj(hs.x, hs.y, hs.z);
  if (!c || c.d > 3800) return;
  const cos = Math.cos(hs.rot), sin = Math.sin(hs.rot);
  const corner = (lx, ly, lz) => proj(
    hs.x + lx * cos - lz * sin, hs.y + ly, hs.z + lx * sin + lz * cos);
  const w = hs.w / 2, d = hs.d / 2;
  const base = [corner(-w, 0, -d), corner(w, 0, -d), corner(w, 0, d), corner(-w, 0, d)];
  const top = [corner(-w, hs.h, -d), corner(w, hs.h, -d), corner(w, hs.h, d), corner(-w, hs.h, d)];
  if (base.some(p => !p) || top.some(p => !p)) return;
  const wall = hs.church ? '#e9edf2' : `hsl(${hs.hue} 42% ${26 + hs.lit * 8}%)`;
  const wallDark = hs.church ? '#c3ccd8' : `hsl(${hs.hue} 40% ${17 + hs.lit * 6}%)`;
  // Draw the two faces turned toward the camera.
  const faces = [[0, 1], [1, 2], [2, 3], [3, 0]];
  const camSide = Math.atan2(cam.x - hs.x, cam.z - hs.z) - hs.rot;
  for (const [i, j] of faces) {
    const faceAng = Math.atan2([0, 1, 0, -1][i] + [0, 1, 0, -1][j], [-1, 0, 1, 0][i] + [-1, 0, 1, 0][j]);
    if (Math.cos(faceAng - camSide) < -0.15) continue;
    poly([base[i], base[j], top[j], top[i]], (i % 2) ? wallDark : wall);
    // Lit windows on the visible wall.
    if (c.d < 1900) {
      ctx.fillStyle = 'rgba(255,205,110,0.95)';
      for (let k = 0; k < 3; k++) {
        const t = 0.22 + k * 0.28;
        const wx = lerp(base[i].x, base[j].x, t), wy = lerp(top[i].y, top[j].y, t) + (base[i].y - top[i].y) * 0.42;
        const s = clamp(c.s * 1.7, 0.8, 5);
        ctx.fillRect(wx - s / 2, wy - s / 2, s, s * 1.25);
      }
    }
  }
  // Snowy pitched roof (ridge along the long axis) or a church spire.
  const ridgeA = corner(0, hs.h + hs.w * 0.34, -d), ridgeB = corner(0, hs.h + hs.w * 0.34, d);
  if (ridgeA && ridgeB) {
    poly([top[0], top[3], ridgeB, ridgeA], '#dbe9f6');
    poly([top[1], ridgeA, ridgeB, top[2]], '#b9cfe4');
  }
  if (hs.church) {
    const spireBase = corner(0, hs.h + 4, -d + 4), spireTip = corner(0, hs.h + 30, -d + 4);
    if (spireBase && spireTip) {
      ctx.strokeStyle = '#eef3fa'; ctx.lineWidth = Math.max(2, c.s * 3.2);
      ctx.beginPath(); ctx.moveTo(spireBase.x, spireBase.y); ctx.lineTo(spireTip.x, spireTip.y); ctx.stroke();
      glow(spireTip.x, spireTip.y, clamp(c.s * 10, 4, 22), 'rgba(255,214,130,A)', 0.7);
    }
  }
  if (c.d < 2800) glow(c.x, c.y - c.s * hs.h * 0.4, clamp(c.s * 34, 8, 84), 'rgba(255,190,100,A)', 0.24);
}

function drawPinesAndRocks() {
  const items = [];
  for (const p of PINES) {
    const dx = p.x - cam.x, dz = p.z - cam.z;
    const d2 = dx * dx + dz * dz;
    if (d2 > 2600 * 2600 || dx * SINH + dz * COSH < 0) continue;
    items.push({ p, d: Math.sqrt(d2) });
  }
  items.sort((a, b) => b.d - a.d);
  for (const { p, d } of items) {
    const base = proj(p.x, p.y, p.z), tip = proj(p.x, p.y + 17 * p.s, p.z);
    if (!base || !tip) continue;
    const wdt = clamp(base.s * 6.5 * p.s, 0.7, 30);
    const fog = smooth((d - 900) / 1700);
    ctx.fillStyle = mixc([18, 52, 54], [30, 62, 88], fog);
    ctx.beginPath();
    ctx.moveTo(base.x - wdt, base.y); ctx.lineTo(tip.x, tip.y); ctx.lineTo(base.x + wdt, base.y);
    ctx.closePath(); ctx.fill();
    if (d < 900) { // snow dusting on the crown
      ctx.fillStyle = 'rgba(220,238,250,0.75)';
      ctx.beginPath();
      ctx.moveTo(lerp(base.x - wdt, tip.x, 0.62), lerp(base.y, tip.y, 0.62));
      ctx.lineTo(tip.x, tip.y);
      ctx.lineTo(lerp(base.x + wdt, tip.x, 0.62), lerp(base.y, tip.y, 0.62));
      ctx.closePath(); ctx.fill();
    }
  }
  for (const r of ROCKS) {
    const c = proj(r.x, r.y + r.s * 0.4, r.z);
    if (!c || c.d > 2200) continue;
    ctx.fillStyle = '#46586e';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, clamp(c.s * r.s, 1, 40), clamp(c.s * r.s * 0.55, 1, 22), r.rot, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(215,233,248,0.8)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y - c.s * r.s * 0.28, clamp(c.s * r.s * 0.7, 1, 28), clamp(c.s * r.s * 0.2, 0.6, 8), r.rot, 0, TAU); ctx.fill();
  }
}

// Fyrvika lighthouse: red-white bands and a beam sweeping the ice.
function drawLighthouse() {
  const L = LIGHTHOUSE;
  const base = proj(L.x, L.y, L.z), top = proj(L.x, L.y + 52, L.z);
  if (!base || !top || base.d > 5200) return;
  const wdt = clamp(base.s * 7, 2, 46);
  for (let i = 0; i < 5; i++) {
    const y0 = lerp(base.y, top.y, i / 5), y1 = lerp(base.y, top.y, (i + 1) / 5);
    const w0 = wdt * (1 - i * 0.09), w1 = wdt * (1 - (i + 1) * 0.09);
    ctx.fillStyle = i % 2 ? '#e8edf4' : '#c23b2e';
    ctx.beginPath();
    ctx.moveTo(base.x - w0, y0); ctx.lineTo(base.x + w0, y0);
    ctx.lineTo(base.x + w1, y1); ctx.lineTo(base.x - w1, y1);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#1c2a3a';
  ctx.fillRect(top.x - wdt * 0.62, top.y - clamp(base.s * 6, 3, 30), wdt * 1.24, clamp(base.s * 6, 3, 30));
  const lampY = top.y - clamp(base.s * 3, 2, 15);
  glow(top.x, lampY, clamp(base.s * 46, 14, 130), 'rgba(255,232,170,A)', 0.75);
  ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(top.x, lampY, clamp(base.s * 2.6, 1.6, 8), 0, TAU); ctx.fill();
  // Rotating beam, drawn as a translucent wedge toward its ground spot.
  const ang = simT * 0.55;
  const gx = L.x + Math.sin(ang) * 900, gz = L.z + Math.cos(ang) * 900;
  const spot = proj(gx, terrainH(gx, gz) + 2, gz);
  if (spot) {
    const grad = ctx.createLinearGradient(top.x, lampY, spot.x, spot.y);
    grad.addColorStop(0, 'rgba(255,240,190,0.34)'); grad.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = grad;
    const spread = clamp(spot.s * 60, 8, 120);
    ctx.beginPath();
    ctx.moveTo(top.x, lampY);
    ctx.lineTo(spot.x - spread, spot.y); ctx.lineTo(spot.x + spread, spot.y);
    ctx.closePath(); ctx.fill();
    glow(spot.x, spot.y, spread * 1.2, 'rgba(255,240,190,A)', 0.22);
  }
}

// Amber mail beacons: a glowing ring on a pillar of light, next one pulsing.
function drawRings() {
  const active = nextRing();
  for (const r of RINGS) {
    const c = proj(r.x, r.alt, r.z);
    if (!c || c.d > 6200) continue;
    const isNext = r === active;
    const pulse = isNext ? 1 + Math.sin(simT * 4.2) * 0.045 : 1;
    // Light pillar down to the ice so the beacon reads from miles away.
    const foot = proj(r.x, terrainH(r.x, r.z), r.z);
    if (foot && !r.hit) {
      const grad = ctx.createLinearGradient(0, c.y, 0, foot.y);
      grad.addColorStop(0, `rgba(255,190,80,${isNext ? 0.30 : 0.13})`);
      grad.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = grad;
      const pw = clamp(c.s * 5, 1.5, 16);
      ctx.fillRect(c.x - pw / 2, c.y, pw, Math.max(0, foot.y - c.y));
    }
    ctx.save();
    ctx.strokeStyle = r.hit ? 'rgba(110,255,190,0.5)' : isNext ? '#ffc46e' : 'rgba(255,196,110,0.55)';
    ctx.lineWidth = clamp(c.s * (isNext ? 3.4 : 2.2), 1.2, 15);
    ctx.shadowColor = r.hit ? '#6effbe' : '#ffb347';
    ctx.shadowBlur = isNext ? 26 : 12;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * TAU;
      const p = proj(r.x + Math.cos(a) * r.radius * pulse, r.alt + Math.sin(a) * r.radius * pulse, r.z);
      if (!p) continue;
      i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();
    // Beacon lamps around the rim.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + simT * (isNext ? 0.9 : 0.25);
      const p = proj(r.x + Math.cos(a) * r.radius * pulse, r.alt + Math.sin(a) * r.radius * pulse, r.z);
      if (!p) continue;
      glow(p.x, p.y, clamp(p.s * 8, 3, 22), 'rgba(255,205,110,A)', 0.65);
      ctx.fillStyle = '#ffe9bd'; ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.s * 1.3, 1, 4.5), 0, TAU); ctx.fill();
    }
    if (isNext && c.d < 3400) {
      ctx.fillStyle = 'rgba(255,233,189,0.95)';
      ctx.font = `700 ${clamp(c.s * 11, 11, 22)}px Verdana`;
      ctx.textAlign = 'center';
      ctx.fillText(r.name.toUpperCase(), c.x, c.y - c.s * r.radius - 14);
    }
  }
  // Drop-zone markers over the three villages still waiting for post.
  for (const v of VILLAGES) {
    if (!v.drop || v.delivered) continue;
    const c = proj(v.x, v.y + 3, v.z);
    if (!c || c.d > 3600) continue;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,150,70,0.85)';
    ctx.lineWidth = clamp(c.s * 2, 1, 6);
    ctx.setLineDash([10, 8]); ctx.lineDashOffset = -simT * 26;
    ctx.beginPath();
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * TAU;
      const p = proj(v.x + Math.cos(a) * 150, v.y + 3, v.z + Math.sin(a) * 150);
      if (!p) continue;
      i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
    }
    ctx.stroke(); ctx.restore();
  }
  // Falling parcels under orange parachutes.
  for (const p of parcelsDropped) {
    const s = proj(p.x, p.y, p.z);
    if (!s || s.d > 3000) continue;
    const u = clamp(s.s, 0.25, 3);
    ctx.fillStyle = '#ff8a3c';
    ctx.beginPath(); ctx.arc(s.x, s.y - 9 * u, 11 * u, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(s.x - 11 * u, s.y - 9 * u); ctx.lineTo(s.x, s.y + 4 * u);
    ctx.moveTo(s.x + 11 * u, s.y - 9 * u); ctx.lineTo(s.x, s.y + 4 * u);
    ctx.stroke();
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(s.x - 4.5 * u, s.y + 3 * u, 9 * u, 7 * u);
    ctx.fillStyle = '#f4ecd8'; ctx.fillRect(s.x - 4.5 * u, s.y + 5.6 * u, 9 * u, 1.8 * u);
    if (p.scored) glow(s.x, s.y, 42 * u, 'rgba(140,255,190,A)', 0.5);
  }
}

// The red mail plane from behind: high wing, ski gear, blinking nav lights,
// exhaust puffs in the cold air. Banks and pitches with the flight model.
const puffs = [];
function drawPlane() {
  const cx = W / 2, cy = H * 0.605 - plane.pitch * H * 0.16;
  const s = Math.min(W, H) / 790;
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(plane.roll * 0.38); ctx.scale(s, s);
  // Exhaust puffs trail from the cowling.
  if (mode === 'flying' && Math.random() < 0.55)
    puffs.push({ x: rr(-14, 14), y: 26, r: rr(4, 8), life: 1 });
  for (let i = puffs.length - 1; i >= 0; i--) {
    const p = puffs[i]; p.life -= 0.022; p.y += 2.6; p.r += 0.55;
    if (p.life <= 0) { puffs.splice(i, 1); continue; }
    ctx.fillStyle = `rgba(225,238,250,${p.life * 0.20})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
  }
  // Skis and struts.
  ctx.strokeStyle = '#2c3542'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 26, 30); ctx.lineTo(side * 44, 66); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 8, 44); ctx.lineTo(side * 44, 66); ctx.stroke();
    ctx.strokeStyle = '#aebfd2'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(side * 44, 66); ctx.lineTo(side * 44, 88); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 44, 88); ctx.quadraticCurveTo(side * 44, 78, side * 38, 74); ctx.stroke();
    ctx.strokeStyle = '#2c3542'; ctx.lineWidth = 5;
  }
  // Wing with cream tips and a mail stripe, slight dihedral.
  const wing = (side) => {
    const g = ctx.createLinearGradient(0, -34, 0, -6);
    g.addColorStop(0, '#e2483a'); g.addColorStop(1, '#a8231a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(side * 14, -30); ctx.lineTo(side * 196, -46);
    ctx.lineTo(side * 204, -30); ctx.lineTo(side * 16, -4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath();
    ctx.moveTo(side * 168, -43); ctx.lineTo(side * 196, -46);
    ctx.lineTo(side * 204, -30); ctx.lineTo(side * 176, -27);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,20,20,0.5)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(side * 30, 34); ctx.lineTo(side * 150, -34); ctx.stroke();
  };
  wing(-1); wing(1);
  // Fuselage tapering away from us, cream cheatline, cabin windows glowing.
  const fus = ctx.createLinearGradient(-34, 0, 34, 0);
  fus.addColorStop(0, '#8f1d14'); fus.addColorStop(0.5, '#d63a2c'); fus.addColorStop(1, '#8f1d14');
  ctx.fillStyle = fus;
  ctx.beginPath();
  ctx.moveTo(-17, -58); ctx.quadraticCurveTo(-30, 6, -24, 58);
  ctx.quadraticCurveTo(-12, 84, 0, 86);
  ctx.quadraticCurveTo(12, 84, 24, 58);
  ctx.quadraticCurveTo(30, 6, 17, -58);
  ctx.quadraticCurveTo(0, -70, -17, -58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4ecd8';
  ctx.fillRect(-25, 30, 50, 7);
  ctx.fillStyle = 'rgba(255,214,140,0.95)';
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++)
    ctx.fillRect(side * 19 - 3.5, -34 + i * 17, 7, 10);
  // Tailplane and fin with the post horn.
  ctx.fillStyle = '#c23327';
  ctx.beginPath();
  ctx.moveTo(-72, 66); ctx.lineTo(72, 66); ctx.lineTo(60, 82); ctx.lineTo(-60, 82);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e2483a';
  ctx.beginPath();
  ctx.moveTo(-6, 88); ctx.lineTo(-4, 34); ctx.quadraticCurveTo(0, 26, 6, 34);
  ctx.lineTo(8, 88); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a'; ctx.font = '700 17px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('✉', 1, 66);
  // Propeller blur disc ahead of the cowling, strobing in the moonlight.
  ctx.save(); ctx.translate(0, -64); ctx.scale(1, 0.30);
  ctx.fillStyle = 'rgba(200,220,240,0.13)';
  ctx.beginPath(); ctx.arc(0, 0, 74, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(230,242,255,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 74, 0, TAU); ctx.stroke();
  ctx.rotate(simT * 46);
  ctx.fillStyle = 'rgba(40,34,30,0.55)';
  ctx.fillRect(-5, -74, 10, 148); ctx.fillRect(-74, -5, 148, 10);
  ctx.restore();
  ctx.fillStyle = '#f4ecd8'; ctx.beginPath(); ctx.arc(0, -64, 8, 0, TAU); ctx.fill();
  // Nav lights: port red, starboard green, tail strobe.
  const blink = simT % 1 < 0.09;
  glow(-204, -34, 30, 'rgba(255,70,60,A)', 0.8);
  glow(204, -34, 30, 'rgba(80,255,150,A)', 0.8);
  if (blink) glow(0, 86, 44, 'rgba(255,255,255,A)', 0.9);
  ctx.restore();
}

// Cockpit: riveted panel, six lit gauges, moving yoke, throttle quadrant.
function gauge(x, y, r, label, frac, text, redFrom = 2) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#10161f'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#5a6b80'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,205,130,0.9)';
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.lineWidth = i % 5 === 0 ? 2.6 : 1.3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.80, Math.sin(a) * r * 0.80);
    ctx.lineTo(Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93);
    ctx.stroke();
  }
  if (redFrom < 1) {
    ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, Math.PI * 0.75 + redFrom * Math.PI * 1.5, Math.PI * 2.25);
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(na) * r * 0.78, Math.sin(na) * r * 0.78); ctx.stroke();
  ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#cfe0f2'; ctx.font = `700 ${Math.max(9, r * 0.30)}px Verdana`; ctx.textAlign = 'center';
  ctx.fillText(text, 0, r * 0.52);
  ctx.fillStyle = '#8fa6bf'; ctx.font = `${Math.max(8, r * 0.24)}px Verdana`;
  ctx.fillText(label, 0, -r * 0.42);
  ctx.restore();
}
function drawCockpit() {
  const panelY = H * 0.665;
  // Windshield pillars and the glareshield.
  ctx.fillStyle = '#141c28';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, H * 0.30); ctx.lineTo(W * 0.085, panelY); ctx.lineTo(W * 0.10, H);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, H); ctx.lineTo(W, H * 0.30); ctx.lineTo(W * 0.915, panelY); ctx.lineTo(W * 0.90, H);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(W * 0.494, 0, W * 0.012, H * 0.10); // centre post
  const g = ctx.createLinearGradient(0, panelY, 0, H);
  g.addColorStop(0, '#232f40'); g.addColorStop(0.12, '#18222f'); g.addColorStop(1, '#0d141e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, panelY + 26);
  ctx.quadraticCurveTo(W / 2, panelY - 34, W, panelY + 26);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,130,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, panelY + 26); ctx.quadraticCurveTo(W / 2, panelY - 34, W, panelY + 26);
  ctx.stroke();
  // Rivets along the panel edge.
  ctx.fillStyle = '#4a5a6e';
  for (let i = 0; i <= 22; i++) {
    const x = (i / 22) * W;
    const y = panelY + 20 - Math.sin((i / 22) * Math.PI) * 30;
    ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill();
  }
  // Warm instrument backlight wash.
  glow(W / 2, H * 0.86, W * 0.42, 'rgba(255,180,90,A)', 0.10);
  const r = Math.min(W, H) * 0.072, gy = H * 0.845;
  const hdgDeg = ((plane.hdg * 180 / Math.PI) % 360 + 360) % 360;
  gauge(W * 0.205, gy, r, 'KNOTS', plane.speed / 170, String(Math.round(plane.speed)), 0.82);
  // Artificial horizon.
  ctx.save(); ctx.translate(W * 0.345, gy);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  ctx.rotate(-plane.roll);
  const horizonOff = plane.pitch * r * 1.5;
  ctx.fillStyle = '#1d4e6b'; ctx.fillRect(-r * 1.4, -r * 1.4 + horizonOff, r * 2.8, r * 1.4);
  ctx.fillStyle = '#3a2c1e'; ctx.fillRect(-r * 1.4, horizonOff, r * 2.8, r * 1.4);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(-r * 1.4, horizonOff - 1.5, r * 2.8, 3);
  ctx.restore();
  ctx.strokeStyle = '#5a6b80'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(W * 0.345, gy, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(W * 0.345 - r * 0.55, gy); ctx.lineTo(W * 0.345 - r * 0.16, gy);
  ctx.lineTo(W * 0.345, gy + r * 0.14); ctx.lineTo(W * 0.345 + r * 0.16, gy);
  ctx.lineTo(W * 0.345 + r * 0.55, gy); ctx.stroke();
  gauge(W * 0.485, gy, r, 'ALT FT', (plane.y * 3.281) / 3200, String(Math.round(plane.y * 3.281)));
  gauge(W * 0.625, gy, r, 'HEADING', hdgDeg / 360, String(Math.round(hdgDeg)).padStart(3, '0') + '°');
  gauge(W * 0.765, gy, r, 'CLIMB', 0.5 + plane.vy / 36, (plane.vy >= 0 ? '+' : '') + Math.round(plane.vy * 197));
  // Throttle quadrant with a red knob.
  const tx = W * 0.885, ty = H * 0.93, th = H * 0.17;
  ctx.strokeStyle = '#5a6b80'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty - th); ctx.stroke();
  const knobY = ty - plane.throttle * th;
  ctx.strokeStyle = '#c8d6e6'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + 14, knobY); ctx.stroke();
  ctx.fillStyle = '#d63a2c'; ctx.beginPath(); ctx.arc(tx + 16, knobY, 13, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8fa6bf'; ctx.font = '700 11px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('THROTTLE', tx + 6, ty + 24);
  // Yoke, turning and pushing with the controls.
  const yx = W * 0.345, yy = H * 0.985 + plane.pitch * H * 0.05;
  ctx.save(); ctx.translate(yx, yy); ctx.rotate(plane.roll * 0.85);
  ctx.strokeStyle = '#0a0f16'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, r * 1.05, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -r * 0.2); ctx.lineTo(0, r * 0.75); ctx.stroke();
  ctx.fillStyle = '#d63a2c'; ctx.beginPath(); ctx.arc(0, -r * 0.18, 11, 0, TAU); ctx.fill();
  ctx.restore();
  // Parcel counter lamp: green while post remains in the hold.
  ctx.fillStyle = parcelsLeft > 0 ? '#69f0ae' : '#3a4656';
  ctx.beginPath(); ctx.arc(W * 0.138, gy, 9, 0, TAU); ctx.fill();
  if (parcelsLeft > 0) glow(W * 0.138, gy, 30, 'rgba(105,240,174,A)', 0.55);
  ctx.fillStyle = '#8fa6bf'; ctx.font = '700 11px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(`POST ×${parcelsLeft}`, W * 0.138, gy + 30);
}

// Blowing snow streaks past the camera, faster with airspeed.
const SNOW = Array.from({ length: 130 }, () => ({ x: rnd(), y: rnd(), z: rr(0.25, 1) }));
function drawSnow(dt) {
  ctx.strokeStyle = 'rgba(235,245,255,0.5)';
  for (const f of SNOW) {
    f.y += dt * (0.05 + f.z * 0.10);
    f.x += dt * (gust * 0.05 - plane.roll * 0.06 * f.z);
    if (f.y > 1) { f.y = -0.02; f.x = rnd(); }
    if (f.x > 1.05) f.x = -0.05; if (f.x < -0.05) f.x = 1.05;
    const x = f.x * W, y = f.y * H, len = 3 + f.z * plane.speed * 0.09;
    ctx.lineWidth = f.z * 1.7;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - gust * 6 * f.z, y + len); ctx.stroke();
  }
}

// ---------------------------------------------------------------------- HUD
function tape(x, y, w, h, value, step, fmt, label, danger) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,18,32,0.62)';
  ctx.strokeStyle = 'rgba(255,205,130,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.clip();
  ctx.fillStyle = '#dcebf8'; ctx.font = '600 12px Verdana'; ctx.textAlign = 'center';
  const pxPer = h / (step * 6);
  const first = Math.floor((value - step * 3) / step) * step;
  for (let v = first; v < value + step * 3.5; v += step) {
    const yy = y + h / 2 - (v - value) * pxPer;
    ctx.fillRect(x + w - 13, yy - 0.75, 9, 1.5);
    ctx.fillText(fmt(v), x + w / 2 - 4, yy + 4);
  }
  ctx.restore();
  // Current-value window.
  ctx.fillStyle = danger ? '#c22e22' : '#f5a83c';
  ctx.beginPath(); ctx.roundRect(x - 3, y + h / 2 - 15, w + 6, 30, 6); ctx.fill();
  ctx.fillStyle = '#1c1002'; ctx.font = '800 17px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(fmt(value), x + w / 2, y + h / 2 + 6);
  ctx.fillStyle = '#a9c2dc'; ctx.font = '700 10.5px Verdana';
  ctx.fillText(label, x + w / 2, y - 8);
}

function drawHUD() {
  const hdgDeg = ((plane.hdg * 180 / Math.PI) % 360 + 360) % 360;
  // Compass tape across the top.
  ctx.save();
  ctx.fillStyle = 'rgba(6,18,32,0.58)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 230, 14, 460, 38, 9); ctx.fill();
  ctx.beginPath(); ctx.roundRect(W / 2 - 230, 14, 460, 38, 9); ctx.clip();
  ctx.font = '700 14px Verdana'; ctx.textAlign = 'center';
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -70; d <= 70; d += 5) {
    const deg = ((Math.round(hdgDeg / 5) * 5 + d) % 360 + 360) % 360;
    const x = W / 2 + (d - (hdgDeg % 5)) * 3.1;
    if (deg % 45 === 0) { ctx.fillStyle = '#ffd98a'; ctx.fillText(names[deg], x, 39); }
    else if (deg % 30 === 0) { ctx.fillStyle = '#cfe0f2'; ctx.fillText(String(deg / 10), x, 39); }
    else { ctx.fillStyle = 'rgba(207,224,242,0.6)'; ctx.fillRect(x - 0.75, 40, 1.5, 7); }
  }
  ctx.restore();
  ctx.fillStyle = '#ffc46e';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 8, 52); ctx.lineTo(W / 2 + 8, 52); ctx.lineTo(W / 2, 63);
  ctx.closePath(); ctx.fill();

  if (!cockpit) {
    tape(26, H * 0.27, 74, H * 0.33, Math.round(plane.speed), 10,
      v => String(v), 'KNOTS', plane.speed < 54);
    tape(W - 100, H * 0.27, 74, H * 0.33, Math.round(plane.y * 3.281 / 10) * 10, 100,
      v => String(v), 'ALTITUDE FT', plane.y - terrainH(plane.x, plane.z) < 45);
  }

  // Score block, top right.
  ctx.fillStyle = 'rgba(6,18,32,0.62)';
  ctx.beginPath(); ctx.roundRect(W - 252, 14, 226, 96, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,130,0.45)'; ctx.stroke();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd98a'; ctx.font = '800 27px Verdana';
  ctx.fillText(String(score).padStart(5, '0'), W - 44, 49);
  ctx.fillStyle = '#cfe0f2'; ctx.font = '600 13.5px Verdana';
  const mm = String(Math.floor(runT / 60)), ss = String(Math.floor(runT % 60)).padStart(2, '0');
  ctx.fillText(`beacons ${ringsDone()}/7 · post ×${parcelsLeft} · ${mm}:${ss}`, W - 44, 74);
  ctx.fillStyle = combo ? '#69f0ae' : '#7e97b2'; ctx.font = '700 13px Verdana';
  ctx.fillText(combo ? `COMBO ×${combo}` : cockpit ? 'cockpit · C for chase' : 'chase · C for cockpit', W - 44, 96);

  // Minimap: the whole fjord, beacons, villages, runway and us.
  const mw = 118, mh = 236, mx = 22, my = H - mh - 20;
  ctx.fillStyle = 'rgba(6,18,32,0.66)';
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,130,0.45)'; ctx.stroke();
  const mapX = x => mx + mw / 2 + (x / 2400) * (mw / 2 - 8);
  const mapY = z => my + mh - 14 - ((z + 3300) / 7600) * (mh - 30);
  ctx.strokeStyle = 'rgba(140,200,235,0.75)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let z = -3300; z <= 4300; z += 200) {
    const x = mapX(channelX(z)), y = mapY(z);
    z === -3300 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fillRect(mapX(RUNWAY.x) - 3, mapY(RUNWAY.z) - 9, 6, 18);
  for (const v of VILLAGES) {
    ctx.fillStyle = v.delivered ? '#69f0ae' : '#ffb46e';
    ctx.beginPath(); ctx.arc(mapX(v.x), mapY(v.z), 3, 0, TAU); ctx.fill();
  }
  const active = nextRing();
  for (const r of RINGS) {
    ctx.strokeStyle = r.hit ? '#69f0ae' : r === active ? '#ffc46e' : 'rgba(255,196,110,0.55)';
    ctx.lineWidth = r === active ? 2.6 : 1.6;
    ctx.beginPath(); ctx.arc(mapX(r.x), mapY(r.z), r === active ? 6 + Math.sin(simT * 4) * 1.4 : 4.5, 0, TAU); ctx.stroke();
  }
  ctx.save();
  ctx.translate(mapX(plane.x), mapY(plane.z)); ctx.rotate(plane.hdg);
  ctx.fillStyle = '#ff5a4a';
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5.5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5.5, 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#a9c2dc'; ctx.font = '700 10px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('SVALFJORD', mx + mw / 2, my + 15);

  // Next-beacon marker with distance; an edge arrow when it is off-screen.
  const target = active || { x: RUNWAY.x, alt: 30, z: RUNWAY.z, name: 'Ice runway 18' };
  const tp = proj(target.x, target.alt, target.z);
  const dist = Math.hypot(target.x - plane.x, target.z - plane.z);
  if (tp && tp.x > 40 && tp.x < W - 40 && tp.y > 70 && tp.y < H - 40) {
    ctx.strokeStyle = '#ffc46e'; ctx.lineWidth = 2.4;
    ctx.save(); ctx.translate(tp.x, tp.y); ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-13, -13, 26, 26); ctx.restore();
    ctx.fillStyle = '#ffe9bd'; ctx.font = '700 13px Verdana'; ctx.textAlign = 'center';
    ctx.fillText(`${target.name} · ${(dist / 1000).toFixed(1)} km`, tp.x, tp.y + 38);
  } else {
    const bearing = Math.atan2(target.x - plane.x, target.z - plane.z);
    let rel = bearing - plane.hdg;
    rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    const ax = W / 2 + Math.sin(rel) * (W * 0.40);
    const ay = H * 0.30 + (Math.cos(rel) < 0 ? H * 0.34 : 0);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(rel);
    ctx.fillStyle = '#ffc46e';
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(13, 12); ctx.lineTo(0, 5); ctx.lineTo(-13, 12);
    ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#ffe9bd'; ctx.font = '700 13px Verdana'; ctx.textAlign = 'center';
    ctx.fillText(`${target.name} · ${(dist / 1000).toFixed(1)} km`, ax, ay + 36);
  }

  // Warnings and the toast line.
  const agl = plane.y - terrainH(plane.x, plane.z);
  let warn = '';
  if (mode === 'flying' && plane.speed < 54) warn = '⚠ STALL — nose down, add power';
  else if (mode === 'flying' && agl < 42 && plane.vy < -4) warn = '⚠ PULL UP — terrain';
  else if (mode === 'flying' && Math.abs(gust) > 0.86) warn = '≋ KATABATIC GUST off the glacier';
  if (warn) {
    ctx.fillStyle = 'rgba(160,30,20,0.82)';
    ctx.beginPath(); ctx.roundRect(W / 2 - 210, 72, 420, 38, 9); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 16px Verdana'; ctx.textAlign = 'center';
    ctx.fillText(warn, W / 2, 97);
  }
  if (toastT > 0 && toast) {
    ctx.globalAlpha = clamp(toastT, 0, 1);
    ctx.font = '600 17px Georgia'; ctx.textAlign = 'center';
    const tw = ctx.measureText(toast).width + 44;
    ctx.fillStyle = 'rgba(6,18,32,0.68)';
    const toastY = cockpit ? H * 0.575 : H - 64;
    ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2, toastY, tw, 40, 10); ctx.fill();
    ctx.fillStyle = '#f4ecd8';
    ctx.fillText(toast, W / 2, toastY + 26);
    ctx.globalAlpha = 1;
  }
  if (mode === 'paused' || mode === 'crashed' || mode === 'finished') {
    ctx.fillStyle = 'rgba(3,10,20,0.45)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd98a'; ctx.font = '700 54px Georgia';
    ctx.fillText(mode === 'paused' ? 'Paused over the fjord'
      : mode === 'finished' ? 'Mail delivered! 🎄' : 'Down in the snow', W / 2, H * 0.40);
    ctx.fillStyle = '#e8f1fa'; ctx.font = '600 19px Verdana';
    const delivered = VILLAGES.filter(v => v.delivered).length;
    ctx.fillText(mode === 'paused' ? 'P to resume · R to restart'
      : `Score ${score} · beacons ${ringsDone()}/7 · parcels delivered ${delivered}/3 · ${mm}:${ss}`, W / 2, H * 0.40 + 44);
    if (mode !== 'paused') ctx.fillText('Press R or Enter to fly the run again', W / 2, H * 0.40 + 80);
  }
}

// ------------------------------------------------------------- shot staging
// Deterministic poses for the dossier screenshots (?shot=cover etc.).
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  document.getElementById('title').classList.add('hidden');
  mode = 'flying'; simT = 7.3; runT = 96; score = 2450; combo = 2;
  if (shot === 'cover') {
    Object.assign(plane, { x: -130, y: 238, z: -1010, hdg: -0.07, pitch: 0.03, roll: -0.20, speed: 104, throttle: 0.78 });
    RINGS[0].hit = RINGS[1].hit = true; score = 2450;
    say('Bjørkhaug beacon ahead — village lights below', 9);
  } else if (shot === 'cockpit') {
    cockpit = true;
    Object.assign(plane, { x: 420, y: 318, z: 210, hdg: 0.20, pitch: 0.02, roll: 0.14, speed: 98, throttle: 0.74 });
    RINGS[0].hit = RINGS[1].hit = RINGS[2].hit = true;
    say('Isbre beacon — gauges lit, aurora overhead', 9);
  } else if (shot === 'approach') {
    Object.assign(plane, { x: RUNWAY.x - 165, y: 102, z: RUNWAY.z - 610, hdg: 0.17, pitch: -0.05, roll: 0.06, speed: 76, throttle: 0.42 });
    for (const r of RINGS) r.hit = true;
    VILLAGES.forEach(v => { if (v.drop) v.delivered = true; });
    parcelsLeft = 0; say('Final for ice runway 18 — lanterns lit, wind calm', 9);
  } else if (shot === 'aurora') {
    Object.assign(plane, { x: 170, y: 305, z: 1480, hdg: 0.24, pitch: 0.05, roll: -0.40, speed: 112, throttle: 0.84 });
    RINGS.slice(0, 5).forEach(r => r.hit = true);
    parcelsDropped.push({ x: plane.x + 95, y: plane.y - 38, z: plane.z + 230, vx: 0, vz: 0, vy: -8, landed: false, scored: false });
    say('Fyrvika lighthouse sweeping the ice — post away!', 9);
  }
}

// ---------------------------------------------------------------- main loop
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (shot) dt = 0;                       // frozen pose, live aurora time below
  else step(dt);
  if (shot) simT += 1 / 60;
  placeCamera(); beginFrame();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (shake > 0 && mode === 'flying')
    ctx.translate(rr(-shake, shake) * 5, rr(-shake, shake) * 5);
  drawSky();
  drawTerrain();
  drawRunway();
  drawPinesAndRocks();
  const houses = [...HOUSES].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const hs of houses) drawHouse(hs);
  drawLighthouse();
  drawRings();
  drawSnow(shot ? 0.016 : dt);
  if (cockpit) drawCockpit(); else drawPlane();
  if (mode !== 'title') drawHUD();
  else { // title backdrop still shows the fjord drifting by
    plane.z += 0.55; plane.x = channelX(plane.z) + Math.sin(simT * 0.1) * 160;
    plane.y = 270 + Math.sin(simT * 0.23) * 26; plane.roll = Math.sin(simT * 0.17) * 0.2;
    if (plane.z > 2600) { plane.z = -2850; }
    simT += dt;
  }
}
requestAnimationFrame(frame);
