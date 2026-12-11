// <bias-runner mode="framed|backdrop"> — pixel-art infinite runner. No external assets.
(() => {
if (customElements.get('bias-runner')) return;

const C = {
  sky0: '#060416', sky1: '#130C49', far: '#1F137D', mid: '#2A1A8F', accent: '#874AD7',
  violet: '#5C21C3', lav: '#B794F6', light: '#F4F4F4', ground: '#0E0A2A', pave: '#1A1440',
  skin: '#E9B48A', skinS: '#C98E66', hair: '#1B1220', jacket: '#3B3550', jacketS: '#2A2540',
  pants: '#23203A', shoe: '#0B0912', plug: '#D9D6E6', plugS: '#9A95B0', cable: '#0B0912'
};
const FONT = '"Press Start 2P", ui-monospace, monospace';
const LH = 150;           // logical height
const GROUND = 124;       // ground line y
const KEY = 'biasRunner.top3';

// Sprite maps: chars -> colors. '.' = empty
const PAL = { h: C.hair, s: C.skin, S: C.skinS, j: C.jacket, J: C.jacketS, p: C.pants, b: C.shoe, w: C.light, e: C.hair };
const HEAD = [
  '..hhhhh.',
  '.hhhhhhh',
  '.hhsshhh',
  '.hssessh',
  '..ssSsS.',
  '..sSSSS.',
  '...sSs..'
];
const TORSO = [
  '..jjjjj.',
  '.jjjjjjj',
  '.jjjJjjj',
  '.jjjJjjj',
  '.jjjjjjj',
  '..jjjjj.'
];
const LEGS = [
  [ '..pp.pp.', '..pp..pp', '.pp...pp', '.bb...bb' ],
  [ '...ppp..', '...pp...', '...ppp..', '...bbb..' ],
  [ '..pp.pp.', '.pp..pp.', 'pp...pp.', 'bb....bb' ],
  [ '...ppp..', '....pp..', '...ppp..', '..bbb...' ]
];
const LEGS_JUMP = [ '..pp.pp.', '..pppp..', '.pp..pp.', '.bb..bb.' ];
const DUCK = [
  '..........hhhh.',
  '.jjjjjjj.hhhhhh',
  'jjjjjjjjjhsseSs',
  'jjjJjjjjjjsSSS.',
  '.pppppp..pp....',
  'pp....pp..pp...',
  'bb....bb..bb...'
];
const GHOST = [
  '....xxxxxx....',
  '..xxxxxxxxxx..',
  '.xxxxxxxxxxxx.',
  'xxxwwxxxxwwxxx',
  'xxxwkxxxxwkxxx',
  'xxxxxxxxxxxxxx',
  'xxxxxxxxxxxxxx',
  'xxxxxxxxxxxxxx',
  'xxxxxxxxxxxxxx',
  'xxxxxxxxxxxxxx',
  'xxxxxxxxxxxxxx',
  'xx.xxx..xxx.xx',
  'x...x....x...x'
];

function drawMap(g, map, x, y, pal, px = 1) {
  for (let r = 0; r < map.length; r++) {
    const row = map[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c]; if (ch === '.') continue;
      g.fillStyle = pal[ch] || ch; g.fillRect(x + c * px, y + r * px, px, px);
    }
  }
}

class BiasRunner extends HTMLElement {
  connectedCallback() {
    if (this._init) return; this._init = true;
    this.mode = this.getAttribute('mode') || 'framed';
    this.muted = localStorage.getItem('biasRunner.muted') !== '0';
    this.top3 = this.loadTop();
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.style.display = 'block'; this.style.position = 'relative'; this.style.width = '100%'; this.style.height = '100%';
    this.innerHTML = '';
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <div id="wrap" tabindex="0" role="application" aria-label="Bias Runner mini game. Press Space or Up to start and jump, Down to duck."
        style="position:relative;width:100%;height:100%;outline:none;overflow:hidden;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;">
        <canvas id="cv" style="display:block;width:100%;height:100%;image-rendering:pixelated;"></canvas>
        <div id="hud" style="position:absolute;top:12px;right:14px;display:flex;gap:16px;align-items:center;font-family:${FONT};font-size:10px;letter-spacing:.06em;color:${C.light};pointer-events:none;">
          <span id="hi" style="color:${C.lav}">HI 00000</span><span id="sc">00000</span>
        </div>
        <button id="mute" aria-label="Sound off" title="Toggle sound"
          style="position:absolute;top:6px;left:8px;width:44px;height:44px;display:flex;align-items:center;justify-content:center;background:rgba(6,4,22,.55);border:2px solid ${C.violet};color:${C.light};cursor:pointer;padding:0;"></button>
        <div id="start" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;pointer-events:none;">
          <div style="font-family:${FONT};font-size:clamp(9px,1.4vw,12px);color:${C.light};background:rgba(6,4,22,.72);padding:12px 16px;border:2px solid ${C.accent};letter-spacing:.06em;text-align:center;line-height:1.8;">
            <span id="startLabel">PRESS SPACE TO START</span><br><span style="color:${C.lav};font-size:.8em">OR TAP · CLICK</span>
          </div>
        </div>
        <div id="over" style="position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(6,4,22,.62);">
          <div style="font-family:${FONT};color:${C.light};background:${C.sky0};border:2px solid ${C.accent};box-shadow:4px 4px 0 ${C.violet};padding:16px 18px;min-width:230px;max-width:92%;display:flex;flex-direction:column;gap:12px;align-items:center;">
            <div style="font-size:13px;letter-spacing:.08em">GAME OVER</div>
            <div id="final" style="font-size:9px;color:${C.lav}">SCORE 00000</div>
            <form id="entry" style="display:none;flex-direction:column;gap:8px;align-items:center;">
              <label for="ini" style="font-size:8px;color:${C.light}">NEW TOP 3! ENTER INITIALS</label>
              <div style="display:flex;gap:8px;">
                <input id="ini" maxlength="3" autocomplete="off" spellcheck="false" aria-label="Your initials, 3 letters"
                  style="width:72px;font-family:${FONT};font-size:14px;text-transform:uppercase;text-align:center;letter-spacing:.2em;background:${C.sky1};color:${C.light};border:2px solid ${C.lav};padding:6px 4px;outline:none;">
                <button type="submit" style="font-family:${FONT};font-size:9px;background:${C.accent};color:${C.light};border:0;padding:0 12px;min-height:36px;cursor:pointer;">OK</button>
              </div>
            </form>
            <ol id="board" style="list-style:none;margin:0;padding:0;width:100%;font-size:9px;display:flex;flex-direction:column;gap:6px;"></ol>
            <button id="retry" style="font-family:${FONT};font-size:9px;letter-spacing:.06em;background:${C.light};color:${C.sky0};border:0;padding:10px 14px;min-height:40px;cursor:pointer;box-shadow:3px 3px 0 ${C.accent};">↻ PLAY AGAIN</button>
            <div style="font-size:7px;color:${C.lav}">SPACE / TAP TO RESTART</div>
          </div>
        </div>
      </div>`;
    const $ = id => root.getElementById(id);
    Object.assign(this, { wrap: $('wrap'), cv: $('cv'), hiEl: $('hi'), scEl: $('sc'), startEl: $('start'), overEl: $('over'),
      finalEl: $('final'), entry: $('entry'), ini: $('ini'), board: $('board'), retry: $('retry'), muteBtn: $('mute'), startLabel: $('startLabel') });
    this.g = this.cv.getContext('2d');
    this.state = 'idle';
    this.visible = true;
    this.reset();
    this.updateMute();
    this.hiEl.textContent = 'HI ' + this.pad(this.best());

    this.onResize = () => this.resize();
    this.ro = new ResizeObserver(this.onResize); this.ro.observe(this);
    this.resize();

    this.io = new IntersectionObserver(es => { this.visible = es[0].intersectionRatio > 0.35; if (!this.visible && this.state === 'run') this.pause(); }, { threshold: [0, 0.35, 1] });
    this.io.observe(this);

    this.onKeyDown = e => this.keyDown(e); this.onKeyUp = e => this.keyUp(e);
    addEventListener('keydown', this.onKeyDown); addEventListener('keyup', this.onKeyUp);
    this.wrap.addEventListener('pointerdown', e => {
      if (e.target.closest && (e.target.closest('#over') || e.target.closest('#mute'))) return;
      e.preventDefault(); this.wrap.focus({ preventScroll: true }); this.press();
    });
    this.wrap.addEventListener('pointerup', () => this.release());
    this.wrap.addEventListener('pointercancel', () => this.release());
    this.retry.addEventListener('click', () => this.start());
    this.muteBtn.addEventListener('click', e => { e.stopPropagation(); this.muted = !this.muted; localStorage.setItem('biasRunner.muted', this.muted ? '1' : '0'); this.updateMute(); if (!this.muted) this.beep(660, .06, 'square'); });
    this.entry.addEventListener('submit', e => { e.preventDefault(); this.saveInitials(); });
    this.ini.addEventListener('input', () => { this.ini.value = this.ini.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3); });

    this.last = performance.now();
    this.loop = t => { this.raf = requestAnimationFrame(this.loop); this.tick(t); };
    this.raf = requestAnimationFrame(this.loop);
  }
  disconnectedCallback() {
    cancelAnimationFrame(this.raf); this.ro && this.ro.disconnect(); this.io && this.io.disconnect();
    removeEventListener('keydown', this.onKeyDown); removeEventListener('keyup', this.onKeyUp); this._init = false;
  }
  pad(n) { return String(Math.floor(n)).padStart(5, '0'); }
  loadTop() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  best() { return this.top3.length ? this.top3[0].s : 0; }
  updateMute() {
    const body = '<rect x="2" y="6" width="3" height="4"/><rect x="5" y="5" width="1" height="6"/><rect x="6" y="4" width="1" height="8"/><rect x="7" y="3" width="1" height="10"/><rect x="8" y="2" width="1" height="12"/>';
    const waves = '<rect x="10" y="6" width="1" height="4"/><rect x="12" y="4" width="1" height="2"/><rect x="12" y="10" width="1" height="2"/><rect x="13" y="6" width="1" height="4"/>';
    const cross = '<rect x="10" y="5" width="1" height="1"/><rect x="11" y="6" width="1" height="1"/><rect x="12" y="7" width="1" height="2"/><rect x="13" y="6" width="1" height="1"/><rect x="14" y="5" width="1" height="1"/><rect x="11" y="9" width="1" height="1"/><rect x="10" y="10" width="1" height="1"/><rect x="13" y="9" width="1" height="1"/><rect x="14" y="10" width="1" height="1"/>';
    this.muteBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">' + body + (this.muted ? cross : waves) + '</svg>';
    this.muteBtn.style.color = this.muted ? C.lav : C.light; this.muteBtn.setAttribute('aria-label', this.muted ? 'Sound off. Turn on' : 'Sound on. Turn off'); this.muteBtn.setAttribute('aria-pressed', String(!this.muted)); }

  resize() {
    const r = this.getBoundingClientRect(); if (!r.width || !r.height) return;
    this.scale = r.height / LH;
    this.LW = Math.max(220, Math.round(r.width / this.scale));
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    this.px = this.cv.width / this.LW;
    this.heroX = this.mode === 'backdrop' ? Math.round(Math.min(this.LW * 0.12, 120)) : 44;
    if (!this.city) this.buildScenery();
    this.draw();
  }
  buildScenery() {
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    this.city = []; let x = 0; while (x < 1400) { const w = 14 + Math.floor(rnd() * 22), h = 18 + Math.floor(rnd() * 44); this.city.push({ x, w, h, win: rnd() }); x += w + 2 + Math.floor(rnd() * 6); }
    this.cityW = x;
    this.near = []; x = 0; while (x < 1400) { const w = 22 + Math.floor(rnd() * 30), h = 10 + Math.floor(rnd() * 26); this.near.push({ x, w, h }); x += w + 6 + Math.floor(rnd() * 20); }
    this.nearW = x;
    this.clouds = []; for (let i = 0; i < 7; i++) this.clouds.push({ x: rnd() * 900, y: 10 + rnd() * 44, w: 18 + Math.floor(rnd() * 26) });
    this.stars = []; for (let i = 0; i < 60; i++) this.stars.push({ x: rnd() * 1400, y: rnd() * 70, b: rnd() });
  }
  reset() {
    this.score = 0; this.speed = 2.6; this.dist = 0; this.t = 0;
    this.p = { y: GROUND, vy: 0, jumping: false, holding: false, duck: false, holdT: 0 };
    this.obs = []; this.nextGap = 90; this.flash = 0; this.milestone = 0;
    this.cableTrail = [];
  }
  start() {
    this.reset(); this.state = 'run'; this.startEl.style.display = 'none'; this.overEl.style.display = 'none';
    this.wrap.focus({ preventScroll: true }); this.ensureAudio();
  }
  pause() { this.state = 'paused'; this.startLabel.textContent = 'PAUSED · PRESS SPACE'; this.startEl.style.display = 'flex'; }
  resume() { this.state = 'run'; this.startEl.style.display = 'none'; this.last = performance.now(); }

  shouldCapture(e) {
    const a = this.getRootNode().activeElement || document.activeElement;
    const tag = a && a.tagName;
    if (a === this) return true;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable)) return false;
    if ((tag === 'BUTTON' || tag === 'A') && e.code === 'Space') return false;
    if (document.querySelector('[data-modal-open="true"]')) return false;
    return this.visible;
  }
  keyDown(e) {
    if (this.shadowRoot.activeElement === this.ini) return;
    const up = e.code === 'Space' || e.code === 'ArrowUp', down = e.code === 'ArrowDown';
    if (!(up || down)) return;
    if (!this.shouldCapture(e) && this.shadowRoot.activeElement !== this.wrap) return;
    e.preventDefault();
    if (up) { if (!e.repeat) this.press(); }
    if (down) { this.p.duck = true; if (this.state === 'run' && this.p.jumping) this.p.vy = Math.max(this.p.vy, 4); }
  }
  keyUp(e) {
    if (e.code === 'Space' || e.code === 'ArrowUp') this.release();
    if (e.code === 'ArrowDown') this.p.duck = false;
  }
  press() {
    if (this.state === 'idle') return this.start();
    if (this.state === 'paused') return this.resume();
    if (this.state === 'over') { if (this.entry.style.display === 'flex') return; if (performance.now() - this.overAt > 450) this.start(); return; }
    const p = this.p;
    if (!p.jumping) { p.jumping = true; p.holding = true; p.holdT = 0; p.vy = -4.1; this.beep(520, .09, 'square', 880); }
  }
  release() { this.p.holding = false; }

  tick(now) {
    let dt = Math.min(2.5, (now - this.last) / 16.67); this.last = now;
    if (this.state === 'run') this.update(dt);
    if (this.state !== 'run') this.t += dt * 0.25;
    this.draw();
  }
  update(dt) {
    const p = this.p; this.t += dt;
    this.speed = Math.min(7.5, 2.6 + this.score / 260);
    const v = this.speed * dt; this.dist += v;
    this.score += v * 0.12;
    const m = Math.floor(this.score / 100);
    if (m > this.milestone) { this.milestone = m; this.flash = 30; this.beep(780, .07, 'square', 1170); setTimeout(() => this.beep(1170, .09, 'square'), 80); }
    if (this.flash > 0) this.flash -= dt;
    // physics: variable jump (hold extends lift up to ~13 frames)
    if (p.jumping) {
      if (p.holding && p.holdT < 13) { p.vy -= 0.24 * dt; p.holdT += dt; }
      p.vy += (p.duck ? 0.75 : 0.36) * dt; p.y += p.vy * dt;
      if (p.y >= GROUND) { p.y = GROUND; p.vy = 0; p.jumping = false; }
    }
    // spawn
    this.nextGap -= v;
    if (this.nextGap <= 0) this.spawn();
    for (const o of this.obs) { o.x -= v * (o.fly ? 1.12 : 1); o.bob = (o.bob || 0) + dt * 0.12; }
    this.obs = this.obs.filter(o => o.x + o.w > -20);
    // collisions (15% inset)
    const hb = this.heroBox();
    for (const o of this.obs) {
      for (const b of this.ghostBoxes(o)) {
        if (hb.x < b.x + b.w && hb.x + hb.w > b.x && hb.y < b.y + b.h && hb.y + hb.h > b.y) return this.gameOver();
      }
    }
    this.scEl.textContent = this.pad(this.score);
  }
  spawn() {
    const r = Math.random(), sc = this.score;
    const types = [{ s: 1, n: 1 }];
    if (sc > 60) types.push({ s: 1.35, n: 1 });
    if (sc > 140) types.push({ s: 1, n: 2 });
    if (sc > 220) types.push({ s: 0.9, n: 3 });
    if (sc > 180) types.push({ fly: true, s: 1 });
    const t = types[Math.floor(r * types.length)];
    const gw = 14 * t.s, gh = 13 * t.s;
    if (t.fly) {
      const high = Math.random() < 0.5;
      this.obs.push({ x: this.LW + 10, w: gw, h: gh, s: t.s, n: 1, fly: true, y: high ? GROUND - 42 : GROUND - 28, tint: 2 });
    } else {
      this.obs.push({ x: this.LW + 10, w: gw * t.n + (t.n - 1) * 2, h: gh, s: t.s, n: t.n, y: GROUND - gh, tint: t.s > 1.2 ? 1 : 0 });
    }
    const minGap = 70 + this.speed * 14;
    this.nextGap = minGap + Math.random() * (110 + this.speed * 8);
  }
  heroBox() {
    const p = this.p, x = this.heroX;
    let w = 13, h = 25.5, y = p.y - 25.5;
    if (p.duck && !p.jumping) { w = 22; h = 10.5; y = p.y - 10.5; }
    const ix = w * 0.075, iy = h * 0.075;
    return { x: x + ix, y: y + iy, w: w * 0.85, h: h * 0.85 };
  }
  ghostBoxes(o) {
    const out = [], gw = 14 * o.s, gh = 13 * o.s;
    for (let i = 0; i < o.n; i++) {
      const gx = o.x + i * (gw + 2), gy = o.y + (o.fly ? Math.sin(o.bob) * 1.5 : 0);
      out.push({ x: gx + gw * 0.075, y: gy + gh * 0.075, w: gw * 0.85, h: gh * 0.85 });
    }
    return out;
  }
  gameOver() {
    this.state = 'over'; this.overAt = performance.now();
    this.beep(220, .12, 'sawtooth', 90); setTimeout(() => this.beep(140, .22, 'sawtooth', 50), 110);
    const s = Math.floor(this.score);
    this.finalEl.textContent = 'SCORE ' + this.pad(s);
    const qualifies = s > 0 && (this.top3.length < 3 || s > this.top3[this.top3.length - 1].s);
    this.pending = qualifies ? s : null;
    this.entry.style.display = qualifies ? 'flex' : 'none';
    this.renderBoard();
    this.overEl.style.display = 'flex';
    if (qualifies) { this.ini.value = localStorage.getItem('biasRunner.lastIni') || ''; setTimeout(() => this.ini.focus({ preventScroll: true }), 30); }
    else setTimeout(() => this.retry.focus({ preventScroll: true }), 30);
  }
  saveInitials() {
    const name = (this.ini.value || 'YOU').toUpperCase().padEnd(3, '-').slice(0, 3);
    localStorage.setItem('biasRunner.lastIni', this.ini.value);
    this.top3.push({ n: name, s: this.pending, me: true });
    this.top3.sort((a, b) => b.s - a.s); this.top3 = this.top3.slice(0, 3);
    localStorage.setItem(KEY, JSON.stringify(this.top3.map(({ n, s }) => ({ n, s }))));
    this.entry.style.display = 'none'; this.pending = null;
    this.hiEl.textContent = 'HI ' + this.pad(this.best());
    this.renderBoard(); this.top3.forEach(t => delete t.me);
    this.retry.focus({ preventScroll: true });
  }
  renderBoard() {
    const rows = [0, 1, 2].map(i => {
      const t = this.top3[i];
      const col = t && t.me ? C.lav : C.light;
      return `<li style="display:flex;justify-content:space-between;gap:14px;color:${col};${t ? '' : 'opacity:.4'}"><span>${i + 1}. ${t ? t.n : '---'}</span><span>${t ? this.pad(t.s) : '00000'}</span></li>`;
    });
    this.board.innerHTML = `<li style="font-size:7px;color:${C.lav};letter-spacing:.1em;">TOP 3</li>` + rows.join('');
  }

  ensureAudio() { if (!this.ac) { try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (this.ac && this.ac.state === 'suspended') this.ac.resume(); }
  beep(f, d, type = 'square', f2) {
    if (this.muted) return; this.ensureAudio(); const ac = this.ac; if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
  }

  draw() {
    const g = this.g; if (!g || !this.LW) return;
    const W = this.LW;
    g.setTransform(this.px, 0, 0, this.px, 0, 0); g.imageSmoothingEnabled = false;
    // sky
    const grd = g.createLinearGradient(0, 0, 0, GROUND);
    grd.addColorStop(0, C.sky0); grd.addColorStop(1, C.sky1);
    g.fillStyle = grd; g.fillRect(0, 0, W, LH);
    const d = this.dist + this.t * 0.4;
    // stars
    for (const s of this.stars) { const x = ((s.x - d * 0.03) % 1400 + 1400) % 1400; if (x > W) continue; g.fillStyle = s.b > 0.7 ? C.lav : C.far; g.fillRect(Math.round(x), Math.round(s.y), 1, 1); }
    // clouds
    for (const c of this.clouds) {
      const x = Math.round(((c.x - d * 0.08) % (W + 80) + W + 80) % (W + 80) - 40);
      g.fillStyle = 'rgba(183,148,246,.16)';
      g.fillRect(x, c.y, c.w, 3); g.fillRect(x + 4, c.y - 3, c.w - 10, 3); g.fillRect(x + 8, c.y - 5, c.w * 0.4, 2);
    }
    // far city
    const offF = d * 0.18;
    for (let k = 0; k < 3; k++) for (const b of this.city) {
      const x = Math.round(b.x - (offF % this.cityW) + k * this.cityW); if (x > W || x + b.w < 0) continue;
      g.fillStyle = C.far; g.fillRect(x, GROUND - 6 - b.h, b.w, b.h + 6);
      if (b.win > 0.35) { g.fillStyle = 'rgba(183,148,246,.35)'; for (let wy = GROUND - b.h; wy < GROUND - 10; wy += 6) for (let wx = x + 3; wx < x + b.w - 3; wx += 5) if (((wx * 7 + wy * 3) | 0) % 3) g.fillRect(wx, wy, 2, 2); }
    }
    // near city
    const offN = d * 0.4;
    for (let k = 0; k < 3; k++) for (const b of this.near) {
      const x = Math.round(b.x - (offN % this.nearW) + k * this.nearW); if (x > W || x + b.w < 0) continue;
      g.fillStyle = C.mid; g.fillRect(x, GROUND - b.h, b.w, b.h);
      g.fillStyle = C.violet; g.fillRect(x, GROUND - b.h, b.w, 1);
    }
    // ground / pavement
    g.fillStyle = C.ground; g.fillRect(0, GROUND, W, LH - GROUND);
    g.fillStyle = C.accent; g.fillRect(0, GROUND, W, 1);
    g.fillStyle = C.violet; g.fillRect(0, GROUND + 1, W, 1);
    g.fillStyle = C.pave; const off = Math.floor(d) % 24;
    for (let x = -off; x < W; x += 24) { g.fillRect(x, GROUND + 5, 14, 2); g.fillRect(x + 8, GROUND + 12, 10, 1); }
    g.fillStyle = 'rgba(92,33,195,.5)'; const off2 = Math.floor(d) % 9;
    for (let x = -off2; x < W; x += 9) g.fillRect(x, GROUND + 19, 2, 1);
    // obstacles
    for (const o of this.obs) this.drawGhosts(o);
    // hero
    this.drawHero();
    if (this.flash > 0 && Math.floor(this.flash / 4) % 2 === 0) this.scEl.style.color = C.lav; else this.scEl.style.color = C.light;
  }
  drawGhosts(o) {
    const g = this.g, gw = 14 * o.s, tints = [C.accent, C.violet, C.lav];
    for (let i = 0; i < o.n; i++) {
      const x = Math.round(o.x + i * (gw + 2)), y = Math.round(o.y + (o.fly ? Math.sin(o.bob) * 1.5 : 0));
      const s = o.s;
      g.save(); g.translate(x, y); g.scale(s, s);
      const body = tints[o.tint];
      // outline
      g.fillStyle = C.sky0; g.fillRect(-1, 3, 16, 9);
      drawMap(g, GHOST, 0, 0, { x: body, w: C.light, k: C.sky0 }, 1);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(2, 2, 2, 1);
      g.restore();
      // BIAS label
      const fs = Math.max(3, Math.round(3.2 * s));
      g.font = `${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = o.tint === 2 ? C.sky0 : C.light;
      g.fillText('BIAS', x + gw / 2, y + 8.4 * s);
    }
  }
  drawHero() {
    const g = this.g, p = this.p, x = this.heroX, run = this.state === 'run';
    const duck = p.duck && !p.jumping;
    const frame = run ? Math.floor(this.t / 4) % 4 : 1;
    const bob = run && !p.jumping && !duck ? (frame % 2 ? 0 : -1) : 0;
    const S = 1.5; let ox, oy, plugX, plugY;
    g.save();
    if (duck) {
      ox = x; oy = p.y - 7 * S; g.translate(ox, oy); g.scale(S, S);
      drawMap(g, DUCK, 0, 0, PAL);
      plugX = ox + 15 * S; plugY = oy + 2.2 * S;
    } else {
      ox = x; oy = p.y - 17 * S + bob; g.translate(ox, oy); g.scale(S, S);
      drawMap(g, HEAD, 0, 0, PAL);
      drawMap(g, TORSO, 0, 7, PAL);
      g.fillStyle = C.jacketS; g.fillRect(5, 9, 4, 2);
      g.fillStyle = C.skin; g.fillRect(9, 9, 1, 2);
      drawMap(g, p.jumping ? LEGS_JUMP : LEGS[frame], 0, 13, PAL);
      plugX = ox + 10 * S; plugY = oy + 8.4 * S;
    }
    g.restore();
    // plug
    g.fillStyle = C.plugS; g.fillRect(plugX - 1, plugY + 1, 2, 2);
    g.fillStyle = C.plug; g.fillRect(plugX + 1, plugY, 4, 4);
    g.fillStyle = C.light; g.fillRect(plugX + 5, plugY + 0.5, 2, 1); g.fillRect(plugX + 5, plugY + 2.5, 2, 1);
    // cable: from plug back behind character, sagging to ground and off-screen left
    g.strokeStyle = C.cable; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(plugX - 1, plugY + 2);
    const sag = run ? Math.sin(this.t / 3) * 1.5 : 0;
    g.bezierCurveTo(plugX - 6, plugY + 8 + sag, x - 6, GROUND - 2, x - 14, GROUND - 1);
    g.lineTo(-2, GROUND - 1);
    g.stroke();
    g.strokeStyle = 'rgba(135,74,215,.55)'; g.lineWidth = 0.6;
    g.beginPath(); g.moveTo(x - 14, GROUND - 1.6); g.lineTo(-2, GROUND - 1.6); g.stroke();
    // dust when running
    if (run && !p.jumping && frame % 2 === 0) { g.fillStyle = 'rgba(183,148,246,.4)'; g.fillRect(x - 3, GROUND - 2, 2, 1); g.fillRect(x - 6, GROUND - 3, 1, 1); }
  }
}
customElements.define('bias-runner', BiasRunner);
})();
