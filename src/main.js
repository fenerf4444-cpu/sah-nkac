import './fonts.css';
import './style.css';
import * as THREE from 'three';
import * as G from './gfx.js';
import * as W from './world.js';
import * as A from './audio.js';
import { CITIES } from './cities.js';
import { tap } from './input.js';
import { initRoads, MAP, size, edges, pointOn, nodes, nearestRoad, route, routeLength, geo, hoodAt } from './roads.js';
import { Effects, Reflection } from './effects.js';
import { makeCar, simplifierReady } from './carmodel.js';
import { Body, ChaseCam, syncCar, clamp, damp, wrap } from './car.js';
import { Traffic, Police, parkedCars } from './ai.js';
import { People, Skids } from './life.js';
import { CHAPTERS, CAST, INTRO, CHASE_LINES, COP_LINES, RADIO_CHASE, RADIO_CALM, RADIO_CRASH, RADIO_FIRE } from './story.js';
import { MODS, DEFAULT_MOD } from './mods.js';
import { Damage } from './damage.js';
import { read, bindTouch, releaseAll, actions } from './input.js';

const $ = id => document.getElementById(id);
const { scene, camera, renderer, composer, fx, sun } = G;
const isTouch = matchMedia('(pointer:coarse)').matches;

/* ---------- kayıt ---------- */
const KEY = 'sahinkac.v1';
const save = { city: 'istanbul', cityDone: [], fails: {}, pending: null, money: 0, done: 0, color: 0xa63a22, up: { engine: 0, grip: 0, nitro: 0, armor: 0 }, best: 0, seenIntro: false, mod: { ...DEFAULT_MOD }, snd: { exhaust: 2, turbo: 0.6, stutu: 0.7, pops: 0.7 },
  set: { quality: isTouch ? 'medium' : 'high', music: 0.7, sfx: 0.85, voice: true, steer: 'slide', smart: true, autoGas: true, assist: true, diff: 'kolay' } };
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) Object.assign(save, d, { up: { ...save.up, ...d.up }, set: { ...save.set, ...d.set }, mod: { ...DEFAULT_MOD, ...d.mod }, snd: { ...save.snd, ...d.snd } }); } catch { /* bozuk kayıt: sıfırdan */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* gizli sekme */ } };

/* ---------- şehir ve zorluk ---------- */
if (!CITIES[save.city]) save.city = 'istanbul';
const CITY = CITIES[save.city];
const MISSIONS = save.city === 'istanbul' ? CHAPTERS : CITY.missions;
/* dmg: hasar, time: süre, cop: polis hızı, bust: yakalanma hızı */
const DIFF = { kolay: { dmg: 0.4, time: 1.8, cop: 0.8, bust: 0.45 }, normal: { dmg: 0.7, time: 1.35, cop: 0.92, bust: 0.75 }, zor: { dmg: 1, time: 1, cop: 1, bust: 1 } };
const ease = () => DIFF[save.set.diff] || DIFF.kolay;
/* şehir değişince dünya baştan kurulur */
function goCity(key) { save.city = key; store(); location.reload(); }
let countT = 0, stuckT = 0, backT = 0;

/* ---------- durum ---------- */
let people, skids, effects, mirror, slowmo = 0, combo = 0, comboT = 0, lastGear = 1, state = 'load', t = 0, acc = 0, tod = G.TOD.sunset, traffic, police, hero, rain, marker, runner;
const player = new Body({ canDrift: true });
let menuA = 2.3, damage, radioT = 8, showT = 0, crashSayT = 0;
Object.assign(A.tune, save.snd);
const cam = new ChaseCam(camera);
let M = null; // görev
let gps = [], gpsT = 0, sayQ = [], sayT = 0, heat = 0, driftPts = 0, copSay = 0, lastStars = -1;

/* ---------- arayüz yardımcıları ---------- */
function show(id) { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id); }
function sheet(html, handlers = {}) {
  const c = $('sheetCard');
  if (html) {
    c.innerHTML = html; c.scrollTop = 0;
    c.querySelectorAll('[data-act]').forEach(b => b.onclick = () => { A.sfx('ui'); handlers[b.dataset.act](); });
  }
  $('sheet').classList.toggle('on', !!html);
}
const lineHTML = ([who, text], i) => `<div class="line" style="animation-delay:${0.15 + i * 0.35}s"><em style="background:${CAST[who].color}">${CAST[who].name[0]}</em><div><b style="color:${CAST[who].color}">${CAST[who].name}</b><p>${text}</p></div></div>`;
function toast(text, color = '#fff') { const e = $('toast'); e.textContent = text; e.style.color = color; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function say(who, text) { sayQ.push([who, text]); }
function dialogTick(dt) {
  sayT -= dt;
  if (sayT > 0) return;
  const el = $('dialog');
  if (!sayQ.length) { el.classList.remove('on'); return; }
  const [who, text] = sayQ.shift(), c = CAST[who];
  $('dlgAv').textContent = c.name[0]; $('dlgAv').style.background = c.color;
  $('dlgName').textContent = c.name; $('dlgName').style.color = c.color; $('dlgText').textContent = text;
  el.classList.add('on'); sayT = 2.5 + text.length * 0.05;
  if (who !== 'sen') { A.sfx('radio'); A.speak(text, who); }
}

/* ---------- radyo arayüzü ---------- */
function radioUI() {
  const r = A.radio, st = r.station;
  $('rName').textContent = st.name; $('rSong').textContent = r.on ? `♪ ${r.title}` : 'Radyo kapalı';
  $('radio').style.setProperty('--st', st.color); $('radio').classList.toggle('off', !r.on);
  $('rSmart').classList.toggle('on', r.smart);
  [...$('stationList').children].forEach((b, i) => b.classList.toggle('on', i === r.i && r.on));
}
function initRadio() {
  A.STATIONS.forEach((s, i) => {
    const b = document.createElement('button');
    b.innerHTML = `<i style="color:${s.color}">●</i><span><b>${s.name}</b><small>${s.tag}</small></span>`;
    b.onclick = () => { A.radio.tune(i); $('radioSheet').classList.remove('on'); };
    $('stationList').append(b);
  });
  A.radio.smart = save.set.smart;
  A.radio.listeners.push(radioUI);
  const R = { prev: () => A.radio.tune(A.radio.i - 1), next: () => A.radio.tune(A.radio.i + 1), power: () => A.radio.toggle(),
    open: () => $('radioSheet').classList.toggle('on'), smart: () => { A.radio.smart = save.set.smart = !A.radio.smart; store(); toast(A.radio.smart ? 'Akıllı radyo açık' : 'Akıllı radyo kapalı'); radioUI(); } };
  document.querySelectorAll('[data-r]').forEach(b => tap(b, () => R[b.dataset.r]()));
  Object.assign(actions, { prev: R.prev, next: R.next, skip: R.skip, power: R.power });
  radioUI();
}

/* ---------- ana menü ---------- */
const PAINTS = [0xa63a22, 0xf1ede2, 0x14161b, 0x1f4f8f, 0x2e6b4f, 0xd8a21f, 0x7a1f4f, 0x8d949c];
const UPG = [['engine', 'Motor', 'Hız ve ivme'], ['grip', 'Lastik', 'Viraj tutuşu ve fren'], ['nitro', 'Nitro', 'Daha uzun itiş'], ['armor', 'Kaporta', 'Hasar direnci']];
const PRICE = [800, 1800, 3500];
const GRAD = [['#ff9a3d', '#e0214f'], ['#e0214f', '#6b2bd9'], ['#3a7bd5', '#3bd6c6'], ['#6b2bd9', '#1b2a6b'], ['#f2c14e', '#d9632b'], ['#1b2a6b', '#e0214f'], ['#35c9a5', '#1f4f8f'], ['#ffb23d', '#7a1f4f']];
let tab = 'story', freeTod = 'sunset';
const page = n => document.querySelector(`[data-page="${n}"]`);
function renderPage(n) {
  const el = page(n), top = el.scrollTop;
  $('money').textContent = save.money.toLocaleString('tr-TR');
  const cities = `<div class="cities">${Object.entries(CITIES).map(([k, c]) => `<button data-city="${k}" class="${k === save.city ? 'on' : ''}" style="--c1:${c.color[0]};--c2:${c.color[1]}"><i>${c.plate}</i><b>${c.name}</b><small>${c.tag}</small></button>`).join('')}</div>`;
  const bind = () => el.querySelectorAll('[data-city]').forEach(b => b.onclick = () => { if (b.dataset.city !== save.city) { A.sfx('ui'); goCity(b.dataset.city); } });
  const chap = (c, i, cls, mark) => `<button class="chap ${cls}" data-ch="${i}" style="--c1:${GRAD[i % 8][0]};--c2:${GRAD[i % 8][1]}"><span class="n">${i + 1}</span><span><b>${c.title}</b><small>${c.place}</small></span><span>${mark}</span></button>`;
  if (n === 'story') {
    const ist = save.city === 'istanbul';
    el.innerHTML = cities + (ist ? `<h2>Usta'nın Emaneti</h2><p class="sub">${INTRO}</p>` + CHAPTERS.map((c, i) => chap(c, i, `${i > save.done ? 'locked' : ''} ${i === save.done ? 'next' : ''}`, i < save.done ? '✓' : i > save.done ? '🔒' : '▶')).join('')
      : `<h2>${CITY.name} Görevleri</h2><p class="sub">Gerçek ${CITY.name} sokakları. Hepsi açık, istediğinden başla.</p>` + CITY.missions.map((c, i) => chap(c, i, save.cityDone.includes(c.id) ? '' : 'next', save.cityDone.includes(c.id) ? '✓' : '▶')).join(''));
    el.querySelectorAll('.chap').forEach(b => b.onclick = () => { const i = +b.dataset.ch; if (!ist || i <= save.done) { A.sfx('ui'); brief(MISSIONS[i]); } });
    bind();
  } else if (n === 'free') {
    el.innerHTML = `<h2>Serbest Sürüş</h2><p class="sub">Şehri keşfet. Makas at, drift yap, teslimat yap, para kazan.</p>${cities}
      <label class="lbl">Hava ve saat</label><div class="opts">${[['day', 'Gündüz'], ['sunset', 'Akşam'], ['night', 'Gece'], ['rain', 'Yağmur']].map(([k, v]) => `<button data-tod="${k}" class="${k === freeTod ? 'on' : ''}">${v}</button>`).join('')}</div>
      <button class="btn" data-go="free">YOLA ÇIK • ${CITY.name.toLocaleUpperCase('tr')}</button><button class="btn ghost" data-go="chase">KOVALAMACA (3 YILDIZ)</button>
      <p class="sub" style="margin-top:14px">En uzun kovalamaca: <b>${Math.floor(save.best)} sn</b></p>`;
    el.querySelectorAll('[data-tod]').forEach(b => b.onclick = () => { freeTod = b.dataset.tod; A.sfx('ui'); setTime(freeTod); renderPage('free'); });
    el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => startFree(b.dataset.go === 'chase'));
    bind();
  } else if (n === 'garage') {
    const pick = (attr, list, cur) => `<div class="opts wrap">${list.map((l, i) => `<button ${attr} data-v="${i}" class="${cur === i ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const slider = (k, label) => `<label class="lbl">${label}</label><input type="range" data-snd="${k}" min="0" max="1" step="0.05" value="${save.snd[k]}">`;
    el.innerHTML = `<h2>Rıfat Usta Oto</h2><p class="sub">Modifiye bedava, performans parçaları parayla. Değişiklik yandaki araçta anında görünür.</p>
      <h3>Egzoz ve turbo ses stüdyosu</h3>${pick('data-exh', A.EXHAUSTS.map(e => e.name), save.snd.exhaust)}
      ${slider('pops', 'Patlama (popcorn)')}${slider('turbo', 'Turbo ıslığı')}${slider('stutu', 'Stututu (blow-off)')}
      <button class="btn" data-show>🔥 DİNLE VE ATEŞLE</button>
      <h3>Boya</h3><div class="swatches">${PAINTS.map(c => `<button data-c="${c}" class="${c === save.color ? 'on' : ''}" style="background:#${c.toString(16).padStart(6, '0')}" aria-label="Boya rengi"></button>`).join('')}</div>
      <h3>Modifiye</h3>${MODS.map(([k, name, list]) => `<label class="lbl">${name}</label>${pick(`data-m="${k}"`, list, save.mod[k])}`).join('')}
      <label class="lbl">Ön cam yazısı</label><input type="text" id="banner" maxlength="18" placeholder="örn. ŞAHİN KAÇ 1907">
      <h3>Performans</h3>` +
      UPG.map(([k, name, d]) => { const l = save.up[k]; return `<div class="upg"><span><b>${name}</b> <small class="sub">${d}</small></span><div class="pips">${[0, 1, 2].map(i => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div><button data-u="${k}" ${l > 2 || save.money < PRICE[l] ? 'disabled' : ''}>${l > 2 ? 'TAM' : '₺' + PRICE[l]}</button></div>`; }).join('');
    el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { save.color = +b.dataset.c; hero.paint.color.set(save.mod.finish === 2 ? 0xdfe6ee : save.color); store(); A.sfx('ui'); renderPage(n); });
    el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { save.mod[b.dataset.m] = +b.dataset.v; store(); A.sfx('coin'); rebuildHero(); renderPage(n); });
    el.querySelectorAll('[data-exh]').forEach(b => b.onclick = () => { save.snd.exhaust = A.tune.exhaust = +b.dataset.v; store(); showT = 2.8; renderPage(n); });
    el.querySelectorAll('[data-snd]').forEach(i => i.oninput = () => { save.snd[i.dataset.snd] = A.tune[i.dataset.snd] = +i.value; store(); });
    el.querySelector('[data-show]').onclick = () => { showT = 2.8; };
    const bn = el.querySelector('#banner'); bn.value = save.mod.banner; bn.onchange = () => { save.mod.banner = bn.value.toLocaleUpperCase('tr').slice(0, 18); store(); rebuildHero(); };
    el.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { const k = b.dataset.u; save.money -= PRICE[save.up[k]]; save.up[k]++; store(); A.sfx('coin'); renderPage(n); });
  } else {
    const S = save.set;
    const opts = (k, list) => `<div class="opts">${list.map(([v, l]) => `<button data-s="${k}" data-v="${v}" class="${String(S[k]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    el.innerHTML = `<h2>Ayarlar</h2><label class="lbl">Zorluk</label>${opts('diff', [['kolay', 'Kolay'], ['normal', 'Normal'], ['zor', 'Zor']])}
      <label class="lbl">Otomatik gaz</label>${opts('autoGas', [[true, 'Açık'], [false, 'Kapalı']])}
      <label class="lbl">Sürüş yardımı (şeritte tutar; kolayda rotayı izler)</label>${opts('assist', [[true, 'Açık'], [false, 'Kapalı']])}
      <label class="lbl">Grafik kalitesi</label>${opts('quality', [['low', 'Düşük'], ['medium', 'Orta'], ['high', 'Ultra']])}
      <label class="lbl">Dokunmatik direksiyon</label>${opts('steer', [['slide', 'Kaydırmalı'], ['arrows', 'Ok tuşlu']])}
      <label class="lbl">Karakter sesleri</label>${opts('voice', [[true, 'Açık'], [false, 'Kapalı']])}
      <label class="lbl">Radyo müziği</label><input type="range" data-r2="music" min="0" max="1" step="0.05" value="${S.music}">
      <label class="lbl">Efektler</label><input type="range" data-r2="sfx" min="0" max="1" step="0.05" value="${S.sfx}">
      <button class="btn ghost" data-full>TAM EKRAN</button>
      <p class="sub" style="margin-top:14px">Klavye: WASD / oklar • Boşluk el freni • Shift nitro • C kamera • Z X istasyon • T şarkı • M radyo • H korna • R düzelt • Esc duraklat. Oyun kolu desteklenir.</p>`;
    el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { S[b.dataset.s] = b.dataset.v === 'true' ? true : b.dataset.v === 'false' ? false : b.dataset.v; applySettings(b.dataset.s === 'quality'); store(); A.sfx('ui'); renderPage(n); });
    el.querySelectorAll('[data-r2]').forEach(i => i.oninput = () => { S[i.dataset.r2] = +i.value; applySettings(false); store(); });
    el.querySelector('[data-full]').onclick = fullscreen;
  }
  el.scrollTop = top;
}
function switchTab(n) {
  const order = ['story', 'free', 'garage', 'settings'];
  renderPage(n); tab = n;
  order.forEach((k, i) => { page(k).classList.toggle('on', k === n); page(k).classList.toggle('left', i < order.indexOf(n)); });
  $('tabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab === n));
}
function fullscreen() {
  const d = document.documentElement;
  if (!document.fullscreenElement) d.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => toast('Tam ekran desteklenmiyor'));
  else document.exitFullscreen?.();
}
function applySettings(q) {
  const S = save.set;
  A.settings.music = S.music; A.settings.sfx = S.sfx; A.settings.voice = S.voice; A.setVolumes();
  document.body.classList.toggle('arrows', S.steer === 'arrows');
  document.body.classList.toggle('auto', S.autoGas);
  if (q) { G.setQuality(S.quality); mirror.enable(S.quality !== 'low'); }
}

function setTime(name) {
  tod = G.applyTime(name); W.setNight(tod);
  rain.visible = name === 'rain';
  for (const l of hero.lights) l.intensity = tod.night > 0.5 ? l.userData.i : 0;
  hero.head.emissiveIntensity = (tod.night > 0.5 ? 1.2 : 0.35) * (save.mod.light ? 2 : 1);
}

/* ---------- menüye dön ---------- */
function toMenu(t2 = tab) {
  state = 'menu'; M = null; sayQ = []; sayT = 0; A.hush(); A.quiet(); A.radio.muffle(false); releaseAll();
  $('dialog').classList.remove('on'); sheet(null);
  police.clear(); traffic.clear(); effects.clear(); damage.reset(); A.quiet(); marker.visible = false; if (runner) runner.m.root.visible = false;
  setTime('sunset');
  const n = geo(...CITY.menu), r = nearestRoad(n.x, n.z), d = pointOn(r.e, r.s);
  player.place(r.x, r.z, Math.atan2(d.dx, d.dz)); syncCar(hero, player, 1);
  camera.up.set(0, 1, 0);
  show('home'); switchTab(t2);
}

/* ---------- görevler ---------- */
function brief(c) {
  sheet(`<h2>${MISSIONS.indexOf(c) + 1}. ${c.title}</h2><p class="sub">${c.place} • Ödül ₺${c.reward}</p><p class="sub">${c.brief}</p>${c.before.map(lineHTML).join('')}
    <button class="btn" data-act="go">BAŞLA</button><button class="btn ghost" data-act="back">GERİ</button>`,
    { go: () => startChapter(c), back: () => { A.hush(); sheet(null); } });
}
function reset(start, look) {
  const r = nearestRoad(start.x, start.z), p = pointOn(r.e, r.s);
  let yaw = Math.atan2(p.dx, p.dz);
  if (look) { const rt = route(r.x, r.z, look.x, look.z), q = rt.find(q => Math.hypot(q.x - r.x, q.z - r.z) > 12); if (q && (q.x - r.x) * p.dx + (q.z - r.z) * p.dz < 0) yaw += Math.PI; }
  const off = r.e.one ? 0 : r.e.w * 0.2;
  player.place(r.x - Math.cos(yaw) * off, r.z + Math.sin(yaw) * off, yaw);
}
function begin() {
  const u = save.up;
  player.spec = { top: 54 + u.engine * 4.5, acc: 14 + u.engine * 1.8, grip: 15 + u.grip * 1.7, brake: 30 + u.grip * 3 };
  Object.assign(player, { hp: 100, nitro: 1, gear: 1 });
  police.ease = ease().cop; police.bustK = ease().bust; countT = 2.4; stuckT = 0; backT = 0;
  police.clear(); traffic.clear(); skids.clear(); effects.clear(); cam.reset(); releaseAll(); combo = 0; comboT = 0; slowmo = 0;
  damage.reset(); radioT = 6; showT = 0;
  sayQ = []; sayT = 0; heat = 0; driftPts = 0; gps = []; gpsT = 0; copSay = 0; lastStars = -1; street = ''; streetT = 0;
  sheet(null); $('radioSheet').classList.remove('on'); show('hud'); state = 'play';
  if (save.set.quality !== 'low' && isTouch && innerWidth < innerHeight) toast('Telefonu yan çevirirsen daha keyifli');
}
const onRoad = ([lat, lon]) => { const p = geo(lat, lon), r = nearestRoad(p.x, p.z); return { x: r.x, z: r.z }; };
function startChapter(c) {
  setTime(c.tod);
  const g = { ...c.goal, to: c.goal.to?.map(onRoad), items: c.goal.items?.map(onRoad) }, start = onRoad(c.start);
  if (!g.time) { /* süre gerçek yol uzunluğundan hesaplanır */
    let from = start, L = 0;
    for (const p of g.to || g.items) { L += routeLength(route(from.x, from.z, p.x, p.z)); from = p; }
    g.time = L / 14 + 35 + (g.items ? 20 : 0);
  }
  g.time = Math.round(g.time * ease().time);
  M = { c, g, time: g.time, elapsed: 0, idx: 0, left: g.items ? [...g.items] : null, said: 0, hits: 0, lost: 0, hitCd: 0, reCop: 0, crashes: 0, top: 0 };
  reset(start, g.to?.[0] || g.items?.[0]);
  begin();
  if (g.type === 'tail') {
    const r = nearestRoad(player.x + Math.sin(player.yaw) * 45, player.z + Math.cos(player.yaw) * 45);
    const fwd = pointOn(r.e, r.s), dir = fwd.dx * Math.sin(player.yaw) + fwd.dz * Math.cos(player.yaw) >= 0 ? 1 : -1;
    Object.assign(runner, { e: r.e, dir, s: dir > 0 ? r.s : r.e.len - r.s, x: r.x, z: r.z, v: 8, stun: 0, yaw: player.yaw });
    runner.m.root.visible = true; runnerMove(0.016);
  }
  if (g.wanted) police.setLevel(g.wanted);
  if (c.id === 2) say('telsiz', COP_LINES[0]);
}
function startFree(chase) {
  setTime(freeTod);
  M = { free: true, elapsed: 0, chaseT: 0, top: 0, crashes: 0, earned: 0 };
  reset({ x: player.x, z: player.z }); begin();
  if (chase) { police.setLevel(3); say('deniz', CHASE_LINES[0]); }
  else say('deniz', 'Serbest gece senin. Makas at, puanı topla. Ama kaportaya dikkat.');
}

function runnerMove(dt) {
  const c = runner;
  c.stun = Math.max(0, c.stun - dt);
  const d = Math.hypot(c.x - player.x, c.z - player.z);
  const target = (c.stun > 0 ? 9 : d > 90 ? 13 : d < 25 ? 27 : 23) * ease().cop;
  c.v = damp(c.v, target, 1.2, dt); c.s += c.v * dt;
  if (c.s >= c.e.len) {
    const n = c.dir > 0 ? c.e.b : c.e.a;
    let opts = nodes[n].adj.filter(e => e !== c.e); if (!opts.length) opts = [c.e];
    const score = e => { const o = nodes[e.a === n ? e.b : e.a]; return Math.hypot(o.x - player.x, o.z - player.z) + Math.random() * 180; };
    const e = opts.sort((a, b) => score(b) - score(a))[0];
    c.dir = e.a === n ? 1 : -1; c.s -= c.e.len; c.e = e;
  }
  const p = pointOn(c.e, c.dir > 0 ? c.s : c.e.len - c.s), dx = p.dx * c.dir, dz = p.dz * c.dir, off = c.e.w * 0.2;
  c.x = damp(c.x, p.x - dz * off, 8, dt); c.z = damp(c.z, p.z + dx * off, 8, dt);
  c.yaw = wrap(c.yaw + wrap(Math.atan2(dx, dz) - c.yaw) * (1 - Math.exp(-7 * dt)));
  c.m.root.position.set(c.x, 0, c.z); c.m.root.rotation.y = c.yaw;
  for (const w of c.m.wheels) w.spin.rotation.x += c.v * dt / 0.33;
}

const events = {
  crash(k, car, cop) {
    if (k < 2 || countT > 0) return;
    A.sfx('crash', k); cam.shake = Math.min(1, cam.shake + k / 22);
    let lx = player.hitAt?.x, lz = player.hitAt?.z;
    if (!player.hitV) { /* trafik ya da polis: darbe yönünü araçtan bul */
      const dx = car ? car.x - player.x : Math.sin(player.yaw), dz = car ? car.z - player.z : Math.cos(player.yaw), f = Math.sin(player.yaw), g = Math.cos(player.yaw), L = Math.hypot(dx, dz) || 1;
      lx = Math.max(-0.85, Math.min(0.85, (-dx * g + dz * f) / L * 1.6)); lz = Math.max(-2.1, Math.min(2.1, (dx * f + dz * g) / L * 2.4));
    }
    const fs = Math.sin(player.yaw), fc = Math.cos(player.yaw), wx = player.x + fs * lz - fc * lx, wz = player.z + fc * lz + fs * lx;
    effects.sparks(wx, wz, k); combo = 0;
    damage.dent(lx, lz, k);
    if (k > 8) { damage.chips(wx, wz, k, save.color); A.sfx('break'); }
    if (k > 11 && crashSayT <= 0) { crashSayT = 12; radioSay(RADIO_CRASH); }
    navigator.vibrate?.(Math.min(120, k * 6));
    const armor = 1 - save.up.armor * 0.18;
    player.hp = Math.max(0, player.hp - Math.max(0, k - 4) * (cop ? 0.55 : 0.75) * armor * ease().dmg);
    if (M) M.crashes++;
    if (M?.free && !cop) { heat += k * (car ? 4 : 1); if (heat > 100) { heat = 0; police.setLevel(police.level + 1); say('telsiz', COP_LINES[1]); } }
  },
  nearMiss(speed) {
    combo = comboT > 0 ? Math.min(combo + 1, 8) : 1; comboT = 4;
    const gain = Math.round(speed * 1.5) * combo, x = combo > 1 ? ` x${combo}` : '';
    A.sfx('miss'); player.nitro = clamp(player.nitro + 0.14 + combo * 0.02, 0, 1);
    if (speed > 27) slowmo = 0.32; /* kıl payı: kısa ağır çekim */
    if (M?.free) { save.money += gain; M.earned += gain; toast(`MAKAS${x}! +₺${gain}`, '#ffd23f'); } else toast(`MAKAS${x}! +NİTRO`, '#ffd23f');
  },
  busted() { if (M?.free) finish(false, 'YAKALANDIN', 'Komiserin adamları bu sefer hızlıydı.'); else finish(false, 'YAKALANDIN', 'Polisin yanında yavaşlama, hareket etmeye devam et.'); },
  escaped() {
    A.sfx('win'); toast('İZİNİ KAYBETTİRDİN!', '#39d98a'); say('telsiz', 'Şüpheli gözden kayboldu. Arama sonlandırılıyor.');
    if (!M) return;
    if (M.free) { const gain = Math.round(200 + M.chaseT * 8); save.money += gain; M.earned += gain; save.best = Math.max(save.best, M.chaseT); M.chaseT = 0; store(); toast(`KAÇTIN! +₺${gain}`, '#39d98a'); }
    else if (M.g.type === 'escape') finish(true);
    else if (M.g.wanted) M.reCop = 14;
  },
  roadblock() { say('telsiz', 'Barikat kuruldu. Şahin o yoldan geçemeyecek.'); toast('BARİKAT!', '#ff4d5e'); },
};

function finish(win, title, why) {
  if (state !== 'play') return;
  state = 'over'; A.quiet(); A.hush(); A.sfx(win ? 'win' : 'lose'); releaseAll(); sayQ = []; $('dialog').classList.remove('on');
  const c = M.c;
  if (win && c) { save.money += c.reward; if (c.id > 100) { if (!save.cityDone.includes(c.id)) save.cityDone.push(c.id); } else save.done = Math.max(save.done, c.id); save.fails[c.id] = 0; }
  if (!win && c) save.fails[c.id] = (save.fails[c.id] || 0) + 1;
  if (M.free) save.best = Math.max(save.best, M.chaseT);
  store();
  const stats = `<div class="stats"><div><b>${Math.floor(M.elapsed)} sn</b><small>süre</small></div><div><b>${Math.round(M.top * 3.6)}</b><small>en yüksek km/s</small></div><div><b>${M.crashes}</b><small>çarpma</small></div></div>`;
  const next = c && MISSIONS[MISSIONS.indexOf(c) + 1];
  const skip = !win && next && save.fails[c.id] >= 2;
  sheet(`<h2 style="color:${win ? '#39d98a' : '#ff4d5e'}">${win ? (next ? 'BÖLÜM TAMAM' : c.id > 100 ? 'ŞEHİR TAMAM' : 'HİKÂYE TAMAMLANDI') : title}</h2>
    <p class="sub">${win ? `+₺${c.reward}` : why}</p>${stats}${win ? c.after.map(lineHTML).join('') : ''}
    ${win && next ? '<button class="btn" data-act="next">SONRAKİ BÖLÜM</button>' : ''}${!win ? '<button class="btn" data-act="retry">TEKRAR DENE</button>' : ''}${skip ? '<button class="btn ghost" data-act="skip">BU BÖLÜMÜ GEÇ</button>' : ''}<button class="btn ghost" data-act="menu">ANA MENÜ</button>`,
    { next: () => { toMenu('story'); brief(next); }, skip: () => { if (c.id < 100) { save.done = Math.max(save.done, c.id); store(); } toMenu('story'); brief(next); }, retry: () => c ? startChapter(c) : startFree(false), menu: () => toMenu(c ? 'story' : 'free') });
}

function pause() {
  if (state === 'pause') { state = 'play'; sheet(null); A.radio.muffle(false); return; }
  if (state !== 'play') return;
  state = 'pause'; A.quiet(); A.hush(); A.radio.muffle(true); releaseAll();
  sheet(`<h2>Duraklatıldı</h2><p class="sub">${M.c ? M.c.brief : 'Serbest sürüş'}</p>
    <button class="btn" data-act="go">DEVAM ET</button>${M.c ? '<button class="btn ghost" data-act="again">BÖLÜMÜ YENİDEN BAŞLAT</button>' : ''}<button class="btn ghost" data-act="full">TAM EKRAN</button><button class="btn ghost" data-act="menu">ANA MENÜ</button>`,
    { go: pause, again: () => startChapter(M.c), full: fullscreen, menu: () => { save.best = Math.max(save.best, M.chaseT || 0); store(); toMenu(M.c ? 'story' : 'free'); } });
}

/* ---------- hedef ve görev mantığı ---------- */
function targetPoint() {
  if (!M) return null;
  if (M.free) return police.level ? null : M.dest || null;
  const g = M.g;
  if (g.type === 'reach') return g.to[M.idx];
  if (g.type === 'collect') return M.left.reduce((b, p) => Math.hypot(p.x - player.x, p.z - player.z) < Math.hypot(b.x - player.x, b.z - player.z) ? p : b, M.left[0]);
  if (g.type === 'tail') return runner;
  return null;
}
function newDest() {
  for (let i = 0; i < 40; i++) {
    const e = edges[Math.floor(Math.random() * edges.length)], p = pointOn(e, e.len / 2), d = Math.hypot(p.x - player.x, p.z - player.z);
    if (e.name && !e.bridge && d > 250 && d < 650) { M.dest = { x: p.x, z: p.z, name: e.name, len: d }; gpsT = 0; return; }
  }
}
function mission(dt) {
  M.elapsed += dt; M.top = Math.max(M.top, player.speed);
  if (police.level) {
    if ((copSay -= dt) < 0) { copSay = 18 + Math.random() * 10; if (police.seen) say('telsiz', COP_LINES[Math.floor(Math.random() * 3)]); }
  }
  if (M.free) {
    if (police.level) { M.chaseT += dt; const lv = Math.min(5, 1 + Math.floor(M.chaseT / 40)); if (lv > police.level) { police.setLevel(lv); say('deniz', CHASE_LINES[2]); } }
    heat = Math.max(0, heat - dt * 3);
    if (player.hp <= 0 && damage.fireT <= 0) return finish(false, 'MOTOR ALEV ALDI', 'Usta olsa kızardı. Kaporta yükseltmesi işe yarar.');
    if (!police.level && player.hp > 0) { /* adres teslimi: gidilecek yer yukarıdaki okta */
      if (!M.dest) newDest();
      if (Math.hypot(M.dest.x - player.x, M.dest.z - player.z) < 14) {
        const gain = Math.round(150 + M.dest.len * 0.6); save.money += gain; M.earned += gain; store(); A.sfx('coin'); toast(`TESLİMAT! +₺${gain}`, '#39d98a'); newDest();
      }
    }
    return;
  }
  const g = M.g, c = M.c;
  const d = c.during[M.said];
  if (d && M.elapsed >= d[0]) { say(d[1], d[2]); M.said++; }
  M.time -= dt;
  if (M.reCop > 0 && (M.reCop -= dt) <= 0) police.setLevel(g.wanted);
  if (player.hp <= 0 && damage.fireT <= 0) return finish(false, 'ŞAHİN ALEV ALDI', 'Çarpmadan sür ya da garajda kaportayı güçlendir.');
  if (M.time <= 0) return finish(false, 'SÜRE BİTTİ', 'Nitroyu düzlüklerde kullan, haritadaki sarı çizgiyi izle.');
  const tp = targetPoint();
  if (g.type === 'reach' && Math.hypot(tp.x - player.x, tp.z - player.z) < 17) {
    M.idx++; A.sfx('coin'); gpsT = 0;
    if (M.idx >= g.to.length) return finish(true);
    toast(`KONTROL NOKTASI ${M.idx}/${g.to.length}`, '#ffd23f');
  } else if (g.type === 'collect' && Math.hypot(tp.x - player.x, tp.z - player.z) < 13) {
    M.left.splice(M.left.indexOf(tp), 1); A.sfx('coin'); gpsT = 0; toast(`KASET PARÇASI ${g.items.length - M.left.length}/${g.items.length}`, '#ffd23f');
    if (!M.left.length) return finish(true);
  } else if (g.type === 'tail') {
    runnerMove(dt); M.hitCd -= dt;
    const dx = runner.x - player.x, dz = runner.z - player.z, q = Math.hypot(dx, dz);
    if (q < 3.6) {
      const nx = dx / (q || 1), nz = dz / (q || 1), vn = (player.vx - Math.sin(runner.yaw) * runner.v) * nx + (player.vz - Math.cos(runner.yaw) * runner.v) * nz;
      player.x -= nx * (3.6 - q); player.z -= nz * (3.6 - q);
      if (vn > 0) { player.vx -= nx * vn * 1.3; player.vz -= nz * vn * 1.3; }
      if (vn > 4 && M.hitCd <= 0) {
        M.hits++; M.hitCd = 2.5; runner.stun = 2.5; events.crash(vn * 0.7, null, true);
        toast(`MİNİBÜS VURULDU ${M.hits}/3`, '#ff8a3d');
        if (M.hits >= 3) return finish(true);
      }
    }
    M.lost = q > 170 ? M.lost + dt : 0;
    if (M.lost > 8) return finish(false, 'İZİNİ KAYBETTİN', 'Minibüsü gözden kaçırma.');
  }
}

/* ---------- gösterge ve harita ---------- */
const dash = $('dash').getContext('2d'), map = $('map').getContext('2d');
let mapImg;
const MS = 0.8;
const mx = x => (x + size.x) * MS, mz = z => (z + size.z) * MS;
function buildMap() {
  mapImg = document.createElement('canvas'); mapImg.width = size.x * 2 * MS; mapImg.height = size.z * 2 * MS;
  const g = mapImg.getContext('2d');
  g.fillStyle = '#9cc7e8'; g.fillRect(0, 0, mapImg.width, mapImg.height);
  const ring = f => { g.moveTo(mx(f[0]), mz(f[1])); for (let i = 2; i < f.length; i += 2) g.lineTo(mx(f[i]), mz(f[i + 1])); g.closePath(); };
  g.fillStyle = '#f1eee7'; g.beginPath(); for (const r of MAP.land) r.forEach(ring); g.fill('evenodd');
  g.fillStyle = '#c6e3b4'; g.beginPath(); MAP.parks.forEach(ring); g.fill();
  g.fillStyle = '#ddd5c9'; g.beginPath(); for (const [, f] of MAP.buildings) ring(f); g.fill();
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#bdb6a8';
  for (const e of edges) { g.lineWidth = e.w * MS + 2.5; g.beginPath(); for (const p of e.pts) g.lineTo(mx(p.x), mz(p.z)); g.stroke(); }
  for (const e of edges) { g.strokeStyle = e.bridge ? '#f0a95c' : e.type === 'ana' ? '#f6c653' : e.type === 'cadde' ? '#ffffff' : '#ffffff'; g.lineWidth = e.w * MS; g.beginPath(); for (const p of e.pts) g.lineTo(mx(p.x), mz(p.z)); g.stroke(); }
}
/* büyük harita: gerçek sokak ve mahalle adları + gerçek harita görünümü */
function bigMap() {
  const wasPlaying = state === 'play';
  if (wasPlaying) { state = 'pause'; A.quiet(); A.radio.muffle(true); releaseAll(); }
  sheet(`<h2>Harita</h2><p class="sub">${streetName() || 'Ara sokak'} • ${hoodAt(player.x, player.z)}</p>
    <canvas id="bigMap" width="900" height="900"></canvas>
    <p class="sub" style="margin-top:12px">Harita verisi © OpenStreetMap katkıcıları, Overture Maps Foundation (ODbL).</p>
    <button class="btn" data-act="close">KAPAT</button>`, { close: () => { sheet(null); if (wasPlaying) { state = 'play'; A.radio.muffle(false); } } });
  const c = $('bigMap').getContext('2d'), span = 1100, k = 900 / span;
  c.drawImage(mapImg, mx(player.x - span / 2), mz(player.z - span / 2), span * MS, span * MS, 0, 0, 900, 900);
  const P = (x, z) => [(x - player.x) * k + 450, (z - player.z) * k + 450];
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const label = (text, x, y, angle, font, color) => { c.save(); c.translate(x, y); c.rotate(angle); c.font = font; c.lineWidth = 5; c.strokeStyle = '#fff'; c.strokeText(text, 0, 0); c.fillStyle = color; c.fillText(text, 0, 0); c.restore(); };
  const done = new Set(), boxes = [];
  for (const e of [...edges].sort((a, b) => b.len - a.len)) {
    if (!e.name || done.has(e.name)) continue;
    const p = pointOn(e, e.len / 2), [x, y] = P(p.x, p.z);
    if (x < 30 || x > 870 || y < 20 || y > 880 || boxes.some(b => Math.hypot(b[0] - x, b[1] - y) < 70)) continue;
    let a = Math.atan2(p.dz, p.dx); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI;
    done.add(e.name); boxes.push([x, y]); label(e.name, x, y, a, '600 17px Barlow', '#2b2f3a');
  }
  for (const [n, hx, hz] of MAP.hoods) { const [x, y] = P(hx, hz); if (x > 40 && x < 860 && y > 30 && y < 870) label(n.toLocaleUpperCase('tr'), x, y, 0, '900 22px "Barlow Condensed"', '#a0460f'); }
  const tp = targetPoint();
  if (tp) { const [x, y] = P(tp.x, tp.z); c.fillStyle = '#e0214f'; c.beginPath(); c.arc(Math.max(16, Math.min(884, x)), Math.max(16, Math.min(884, y)), 13, 0, 7); c.fill(); }
  c.translate(450, 450); c.rotate(Math.PI - player.yaw); c.fillStyle = '#1a73e8'; c.strokeStyle = '#fff'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(0, -20); c.lineTo(14, 16); c.lineTo(0, 8); c.lineTo(-14, 16); c.closePath(); c.stroke(); c.fill();
}
let street = '', streetT = 0;
const streetName = () => { const r = nearestRoad(player.x, player.z); return r.d < r.e.w + 4 ? r.e.name : ''; };
function drawMap() {
  const W2 = 340, k = 1.15;
  map.clearRect(0, 0, W2, W2);
  map.save(); map.beginPath(); map.arc(170, 170, 170, 0, 7); map.clip();
  map.translate(170, 215); map.rotate(player.yaw + Math.PI); map.scale(k, k);
  const P = p => [(p.x - player.x) * MS, (p.z - player.z) * MS];
  map.drawImage(mapImg, -mx(player.x), -mz(player.z));
  if (gps.length > 1) { map.strokeStyle = '#ffd23f'; map.lineWidth = 7; map.lineJoin = 'round'; map.beginPath(); map.moveTo(0, 0); for (const p of gps.slice(1)) map.lineTo(...P(p)); map.stroke(); }
  const dot = (p, c, r) => { let [x, y] = P(p); const d = Math.hypot(x, y), lim = 118; if (d > lim) { x *= lim / d; y *= lim / d; } map.fillStyle = c; map.beginPath(); map.arc(x, y, r, 0, 7); map.fill(); };
  for (const u of police.units) if (u.alive) dot(u.b, Math.sin(t * 10) > 0 ? '#ff3346' : '#2f8cff', 7);
  const tp = targetPoint(); if (tp) dot(tp, '#ffd23f', 10);
  map.restore();
  map.fillStyle = '#fff'; map.strokeStyle = '#0b0d14'; map.lineWidth = 4;
  map.beginPath(); map.moveTo(170, 196); map.lineTo(184, 232); map.lineTo(170, 224); map.lineTo(156, 232); map.closePath(); map.stroke(); map.fill();
}
function drawDash() {
  const g = dash, c = 220, a0 = Math.PI * 0.75, span = Math.PI * 1.5;
  const kmh = Math.round(player.speed * 3.6);
  g.clearRect(0, 0, 440, 440);
  g.fillStyle = 'rgba(10,12,20,.66)'; g.beginPath(); g.arc(c, c, 214, 0, 7); g.fill();
  g.lineCap = 'butt';
  g.strokeStyle = '#ffffff1c'; g.lineWidth = 22; g.beginPath(); g.arc(c, c, 190, a0, a0 + span); g.stroke();
  const gr = g.createLinearGradient(0, 440, 440, 0); gr.addColorStop(0, '#35c9a5'); gr.addColorStop(0.55, '#ffb23d'); gr.addColorStop(1, '#ff2d55');
  g.strokeStyle = gr; g.beginPath(); g.arc(c, c, 190, a0, a0 + span * clamp(player.rpm, 0, 1)); g.stroke();
  g.strokeStyle = '#ffffff55'; g.lineWidth = 4;
  for (let i = 0; i <= 12; i++) { const a = a0 + span * i / 12; g.beginPath(); g.moveTo(c + Math.cos(a) * 165, c + Math.sin(a) * 165); g.lineTo(c + Math.cos(a) * 150, c + Math.sin(a) * 150); g.stroke(); }
  g.strokeStyle = '#ffffff1c'; g.lineWidth = 10; g.beginPath(); g.arc(c, c, 132, a0, a0 + span); g.stroke();
  g.strokeStyle = player.boost ? '#9fd4ff' : '#4da3ff'; g.beginPath(); g.arc(c, c, 132, a0, a0 + span * player.nitro); g.stroke();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'italic 900 128px "Barlow Condensed"'; g.fillText(kmh, c - 4, c + 40);
  g.font = '700 30px Barlow'; g.fillStyle = '#9aa3bb'; g.fillText('km/s', c, c + 82);
  g.font = '900 56px "Barlow Condensed"'; g.fillStyle = '#ffb23d'; g.fillText(player.forward < -0.5 ? 'R' : player.gear, c, c + 158);
}
/* yukarıdaki yön oku: rotada ilerideki noktayı gösterir, sıradaki dönüşü söyler */
/* sarı rota üzerinde araçtan d metre ilerideki nokta (ilk nokta eski araç konumu, atlanır) */
function ahead(d) {
  let k = 1, t = 0, best = 1e9;
  for (let i = 1; i < gps.length - 1; i++) {
    const a = gps[i], vx = gps[i + 1].x - a.x, vz = gps[i + 1].z - a.z, u = clamp(((player.x - a.x) * vx + (player.z - a.z) * vz) / (vx * vx + vz * vz || 1), 0, 1);
    const q = Math.hypot(player.x - a.x - vx * u, player.z - a.z - vz * u);
    if (q < best) { best = q; k = i; t = u; }
  }
  let a = gps[k], left = d;
  if (k < gps.length - 1) a = { x: a.x + (gps[k + 1].x - a.x) * t, z: a.z + (gps[k + 1].z - a.z) * t };
  for (let i = k + 1; i < gps.length; i++) {
    const b = gps[i], L = Math.hypot(b.x - a.x, b.z - a.z);
    if (L >= left) return { x: a.x + (b.x - a.x) * left / L, z: a.z + (b.z - a.z) * left / L };
    left -= L; a = b;
  }
  return a;
}
function drawNav() {
  const el = $('nav'), tp = targetPoint();
  el.classList.toggle('on', !!tp && gps.length > 1);
  if (!tp || gps.length < 2) return;
  let near = 0, best = 1e9;
  gps.forEach((p, i) => { const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < best) { best = d; near = i; } });
  const path = [{ x: player.x, z: player.z }, ...gps.slice(near + 1)];
  if (path.length < 2) path.push(tp);
  let acc = 0, aim = path.at(-1);
  for (let i = 1; i < path.length; i++) { acc += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z); if (acc > 28) { aim = path[i]; break; } }
  const rel = wrap(Math.atan2(aim.x - player.x, aim.z - player.z) - player.yaw);
  $('navArrow').style.transform = `rotate(${-rel}rad)`;
  /* sıradaki belirgin dönüş */
  let dist = 0, turn = 0, at = null;
  for (let i = 1; i < path.length - 1 && !at; i++) {
    dist += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z);
    let j = i + 1; while (j < path.length - 1 && Math.hypot(path[j].x - path[i].x, path[j].z - path[i].z) < 14) j++;
    const a = wrap(Math.atan2(path[j].x - path[i].x, path[j].z - path[i].z) - Math.atan2(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z));
    if (Math.abs(a) > 0.6 && Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z) > 3) { turn = a; at = path[j]; }
  }
  const total = Math.round(Math.hypot(tp.x - player.x, tp.z - player.z));
  if (Math.abs(rel) > 2.3) { $('navDist').textContent = 'GERİ DÖN'; $('navText').textContent = ''; }
  else if (at) { const r = nearestRoad(at.x, at.z); $('navDist').textContent = `${Math.round(dist / 5) * 5} m ${turn > 0 ? 'SOL' : 'SAĞ'}`; $('navText').textContent = r.e.name || ''; }
  else { $('navDist').textContent = `${total} m`; $('navText').textContent = 'Düz devam'; }
}
let hudT = 0;
function hud(dt) {
  drawDash();
  if ((streetT -= dt) <= 0) {
    streetT = 0.5;
    const n = streetName() || street, h = hoodAt(player.x, player.z);
    if (n !== street || $('hood').textContent !== h) { street = n; $('street').textContent = n || 'Ara sokak'; $('hood').textContent = h; const el = $('place'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  }
  if ((hudT -= dt) > 0) return;
  hudT = 0.05;
  drawMap(); drawNav();
  if (lastStars !== police.level) { lastStars = police.level; $('stars').innerHTML = [1, 2, 3, 4, 5].map(i => `<i class="${i <= police.level ? 'on' : ''}">★</i>`).join(''); }
  $('stars').classList.toggle('flash', police.level > 0 && !police.seen);
  const ev = $('evade'), bu = $('bust');
  ev.classList.toggle('on', police.evade > 0.3); ev.firstElementChild.style.width = police.evadeRatio * 100 + '%';
  bu.classList.toggle('on', police.bust > 0.05); bu.firstElementChild.style.width = police.bust * 100 + '%';
  $('hpBar').style.width = player.hp + '%'; $('hpBar').style.background = player.hp > 55 ? '#39d98a' : player.hp > 25 ? '#ffb23d' : '#ff4d5e';
  const tm = $('objTimer');
  if (M.free) {
    $('objSmall').textContent = 'Serbest sürüş'; $('objText').textContent = police.level ? 'Polisten kaç!' : `Kazanç ₺${Math.round(M.earned)}`;
    tm.textContent = police.level ? `${Math.floor(M.chaseT)} sn` : ''; tm.classList.remove('low');
    if (!police.level && M.dest) $('objSmall').textContent = 'Teslimat: ' + M.dest.name;
  } else {
    const g = M.g, tp = targetPoint();
    $('objSmall').textContent = `Bölüm ${MISSIONS.indexOf(M.c) + 1} • ${M.c.title}`;
    $('objText').textContent = g.type === 'escape' ? 'İzini kaybettir' : g.type === 'collect' ? `Parçaları topla ${g.items.length - M.left.length}/${g.items.length}` : g.type === 'tail' ? `Minibüsü durdur ${M.hits}/3 • ${Math.round(Math.hypot(tp.x - player.x, tp.z - player.z))} m` : `Hedefe ulaş • ${Math.round(Math.hypot(tp.x - player.x, tp.z - player.z))} m`;
    tm.textContent = `${Math.floor(M.time / 60)}:${String(Math.floor(M.time % 60)).padStart(2, '0')}`; tm.classList.toggle('low', M.time < 15);
  }
}

/* ---------- kahraman araç, yağmur, işaret ---------- */
function makeHero() {
  hero = makeCar({ kind: 'classic', color: save.color, hero: true, mod: save.mod }); scene.add(hero.root);
  hero.lights = [-0.55, 0.55].map(x => {
    const l = new THREE.SpotLight(0xffefd0, 0, 70, 0.48, 0.6, 1.3); l.userData.i = 260;
    l.position.set(x, 0.75, 2.1); l.target.position.set(x * 1.6, 0, 16); hero.root.add(l, l.target); return l;
  });
  damage = new Damage(hero);
}
/* modifiye değişince aracı yeniden kur */
function rebuildHero() {
  damage.reset(); mirror.enable(false); scene.remove(hero.root);
  hero.body.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  mirror.rt.dispose();
  makeHero(); mirror = new Reflection(hero); mirror.enable(save.set.quality !== 'low');
  syncCar(hero, player, 1);
  for (const l of hero.lights) l.intensity = tod.night > 0.5 ? l.userData.i : 0;
  hero.head.emissiveIntensity = (tod.night > 0.5 ? 1.2 : 0.35) * (save.mod.light ? 2 : 1);
}
/* egzoz alevi: takılı boruya göre yerinden çıkar */
function backfire(n = 1) {
  const E = A.EXHAUSTS[A.tune.exhaust], xs = save.mod.exhaust === 2 ? [-0.52, 0.52] : save.mod.exhaust === 1 ? [-0.6, -0.44] : [-0.48];
  for (const x of xs) for (let i = 0; i < n * Math.ceil(E.flame * 2); i++) effects.exhaust(player, x, 0.36 - hero.ride, -2.35 - i * 0.14 * E.flame, E.flame > 0.8);
  if (E.flame > 1) for (let i = 0; i < 5; i++) effects.spark.emit(player.x - Math.sin(player.yaw) * 2.5, 0.35, player.z - Math.cos(player.yaw) * 2.5, player.vx * 0.6 + (Math.random() - 0.5) * 5, Math.random() * 2.5, player.vz * 0.6 + (Math.random() - 0.5) * 5, 0.3 + Math.random() * 0.3, 0.08, 0, 1, 14);
}
const fill = text => text.replace('{s}', streetName() || street || 'ara sokak').replace('{h}', hoodAt(player.x, player.z) || 'merkez');
const radioSay = list => say('telsiz', fill(Array.isArray(list) ? list[Math.floor(Math.random() * list.length)] : list));
function policeRadio(dt) {
  crashSayT -= dt;
  if ((radioT -= dt) > 0 || sayQ.length || sayT > 0) return;
  radioT = police.level ? 11 + Math.random() * 7 : 30 + Math.random() * 20;
  radioSay(police.level ? RADIO_CHASE : CITY.calm && Math.random() < 0.6 ? CITY.calm : RADIO_CALM);
}
function makeRain() {
  const N = 2200, p = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) { const x = (Math.random() - 0.5) * 60, y = Math.random() * 25, z = (Math.random() - 0.5) * 60; p.set([x, y, z, x + 0.05, y + 0.8, z], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaac4e6, transparent: true, opacity: 0.32, depthWrite: false }));
  rain.frustumCulled = false; rain.visible = false; scene.add(rain);
}
function makeMarker() {
  marker = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: 0xffc62e, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 46, 32, 1, true).translate(0, 23, 0), m);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5, 0.22, 8, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
  ring.position.y = 0.4; marker.add(beam, ring); marker.ring = ring; marker.visible = false; scene.add(marker);
}

/* geri sayım, sürüş yardımı ve sıkışınca kurtarma */
function drive(inp, dt) {
  if (countT > 0) {
    const was = Math.ceil(countT / 0.8); countT -= dt; const is = Math.ceil(countT / 0.8);
    if (is !== was) { toast(is > 0 ? String(is) : 'GAZLA!', is > 0 ? '#fff' : '#39d98a'); A.sfx(is > 0 ? 'ui' : 'coin'); if (is > 0) A.rev(); }
    if (countT > 0) { Object.assign(inp, { throttle: 0, brake: 0, nitro: false }); return; }
  }
  const free = 1 - Math.min(1, Math.abs(inp.steer) * 1.6);
  if (save.set.assist && save.set.diff === 'kolay' && gps.length > 1 && targetPoint() && !inp.hand && !player.drift && player.forward > 2 && free > 0) {
    /* kolay mod: direksiyona dokunmayınca sarı rotayı izler, keskin dönüşten önce yavaşlar */
    const v = player.speed, aim = ahead(6 + v * 0.3), far = ahead(20 + v * 1.3), mid = ahead(10 + v * 0.6);
    const off = wrap(Math.atan2(aim.x - player.x, aim.z - player.z) - player.yaw);
    const dir = (p, q) => Math.atan2(q.x - p.x, q.z - p.z);
    const bend = Math.max(Math.abs(off), Math.abs(wrap(dir(aim, mid) - player.yaw)), Math.abs(wrap(dir(mid, far) - player.yaw)));
    inp.steer = clamp(inp.steer - off * 3 * free, -1, 1);
    const limit = bend > 1 ? 11 : bend > 0.55 ? 15 : bend > 0.3 ? 24 : 99; /* m/sn */
    if (v > limit && !inp.nitro) { inp.throttle = 0; if (v > limit + 4) inp.brake = 0.8; }
  } else if (save.set.assist && !inp.hand && !player.drift && player.forward > 4) {
    const r = nearestRoad(player.x, player.z), p = pointOn(r.e, r.s);
    let head = Math.atan2(p.dx, p.dz), side = 1;
    if (Math.cos(head - player.yaw) < 0) { head += Math.PI; side = -1; }
    const off = wrap(head - player.yaw);
    if (Math.abs(off) < 0.6 && r.d < r.e.w / 2 + 2 && free > 0) {
      /* yolun ortasından yanal sapma (sağ +): kenara yaklaşınca içeri çeker */
      const lat = side * ((player.x - p.x) * -p.dz + (player.z - p.z) * p.dx), keep = r.e.one ? 0 : r.e.w * 0.18;
      inp.steer = clamp(inp.steer - (off * 1.9 + clamp((lat - keep) * 0.045, -0.3, 0.3)) * free, -1, 1);
    }
  }
  /* burnu duvara dayandıysa kendiliğinden geri alır */
  if (backT > 0) { backT -= dt; Object.assign(inp, { throttle: 0, brake: 1, nitro: false, steer: -inp.steer || 0.7 }); return; }
  stuckT = inp.throttle > 0 && player.speed < 1.6 && player.hp > 0 ? stuckT + dt : 0;
  if (stuckT > 1.1) { backT = 0.95; stuckT = 0; }
}

/* ---------- döngü ---------- */
const STEP = 1 / 120;
let last = performance.now(), fpsN = 0, fpsT = 0, slip = 0, wantedPrev = 0;
function frame(now) {
  const real = Math.min(0.05, (now - last) / 1000); last = now;
  slowmo = Math.max(0, slowmo - real); comboT -= real;
  const dt = real * (slowmo > 0 ? 0.42 : 1);
  if (state !== 'pause') t += dt;

  if (state === 'play') {
    const inp = read(save.set.autoGas);
    drive(inp, dt);
    const nitroWas = player.boost;
    acc += dt; let hit = 0;
    player.hitV = 0;
    if (player.hp <= 0) Object.assign(inp, { throttle: 0, nitro: false }); /* motor yandı */
    while (acc >= STEP) { hit = Math.max(hit, player.step(STEP, inp, tod.wet)); acc -= STEP; }
    if (hit > 3) events.crash(hit);
    player.hitV = 0;
    if (player.boost && !nitroWas) A.sfx('nitro');
    if (player.boost && save.up.nitro) player.nitro = clamp(player.nitro + save.up.nitro * 0.055 * dt, 0, 1);
    police.update(dt, player, t, events, tod.wet);
    if (state === 'play') {
      traffic.update(dt, player, police.units.filter(u => u.alive).map(u => u.b), events);
      mission(dt);
    }
    if (state === 'play') {
      /* drift puanı */
      if (player.slip > 5 && player.speed > 14 && !inp.brake) driftPts += player.slip * dt * 4;
      else if (driftPts > 12) { const n = Math.round(driftPts); if (M.free) { save.money += n; M.earned += n; } player.nitro = clamp(player.nitro + n / 500, 0, 1); toast(M.free ? `DRIFT +₺${n}` : 'DRIFT! +NİTRO', '#7fd8ff'); driftPts = 0; }
      else if (player.slip < 3) driftPts = 0;
      const what = A.radio.context(police.level, player.speed);
      if (what === 'chase') toast('📻 Kovalamaca: telsiz araya giriyor', '#ff6b81');
      if (police.level > wantedPrev && wantedPrev === 0 && M.free) say('deniz', CHASE_LINES[1]);
      wantedPrev = police.level;
      if ((gpsT -= dt) <= 0) { gpsT = 0.6; const tp = targetPoint(); gps = tp ? route(player.x, player.z, tp.x, tp.z) : []; }
      policeRadio(dt); dialogTick(dt); hud(dt);
      if (A.engine(player.rpm, inp.throttle, player.speed, player.slip, player.boost, police.level ? police.nearest : 999, police.level >= 4 || cam.mode === 3, t)) { backfire(); cam.shake = Math.max(cam.shake, 0.07); }
    }
    skids.update(player, inp);
    effects.car(player, inp, dt);
    if (player.gear > lastGear && inp.throttle && player.speed > 20) { backfire(); cam.shake = Math.max(cam.shake, 0.09); A.shift(); }
    else if (player.gear < lastGear && player.speed > 8) A.rev(); /* vites düşerken ara gaz */
    const broke = damage.update(dt, player, player.hp, effects);
    if (broke === 'duman') { toast('MOTOR DUMAN ATIYOR', '#ffb23d'); }
    else if (broke === 'alev') { toast('MOTOR ALEV ALIYOR!', '#ff6a3d'); A.sfx('fire'); }
    else if (broke === 'yangin') { toast('YANGIN!', '#ff3346'); A.sfx('fire'); radioSay(RADIO_FIRE); }
    lastGear = player.gear;
    syncCar(hero, player, dt);
    cam.update(dt, player, t);
  } else if (state === 'menu') {
    if (showT > 0) { /* garaj önizlemesi: gaz ver, bırak, patlasın */
      showT -= real; const e = 2.8 - showT, rpm = e < 1.1 ? 0.2 + e * 0.73 : e < 1.3 ? 1 : Math.max(0.2, 1 - (e - 1.3) * 0.55);
      if (A.engine(rpm, e < 1.3 ? 1 : 0, 0, 0, false, 999, false, t)) backfire(2);
      if (e > 0.9 && e < 1.3 && Math.random() < 0.5) backfire();
      hero.tilt.rotation.z = Math.sin(t * 60) * 0.006 * rpm;
      if (showT <= 0) { A.quiet(); hero.tilt.rotation.z = 0; }
    }
    /* ses önizlemesinde kamera egzozun olduğu arkaya döner */
    menuA += ((showT > 0 ? wrap(player.yaw + Math.PI + 0.5 - menuA) : 0.11 * real)) * (showT > 0 ? Math.min(1, real * 5) : 1);
    const a = menuA, portrait = camera.aspect < 1, r = portrait ? 8.6 : 6.6;
    camera.position.set(player.x + Math.sin(a) * r, 1.55 + Math.sin(t * 0.23) * 0.35, player.z + Math.cos(a) * r);
    camera.lookAt(player.x, 0.75, player.z);
    camera.fov = portrait ? 58 : 44;
    const w = innerWidth, h = innerHeight;
    if (portrait) camera.setViewOffset(w, h, 0, h * 0.27, w, h); else camera.setViewOffset(w, h, -Math.min(w * 0.23, 230), 0, w, h);
    camera.updateProjectionMatrix();
  }
  if (state !== 'menu' && camera.view?.enabled) camera.clearViewOffset();
  if (state !== 'pause') effects.update(dt);
  if (state === 'play' || state === 'menu') mirror.update(player.x, player.z);

  if (state !== 'pause') { people.update(dt, t, state === 'play' ? player : { x: player.x, z: player.z, speed: 0 }); W.updateSignals(t); }
  const tp = state === 'play' || state === 'pause' ? targetPoint() : null;
  marker.visible = !!tp && M.g?.type !== 'tail';
  if (marker.visible) { marker.position.set(tp.x, 0, tp.z); marker.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.1); }
  if (rain.visible) { rain.position.set(camera.position.x, -((t * 22) % 8), camera.position.z); }
  if (W.water) W.water.material.normalMap.offset.set(t * 0.006, t * 0.011);
  const fxp = state === 'play' ? player : null;
  sun.position.set(player.x, 0, player.z).addScaledVector(G.sunDir, 150); sun.target.position.set(player.x, 0, player.z);
  fx.uniforms.uSpeed.value = fxp ? clamp((player.speed - 11) / 38, 0, 1) : 0;
  fx.uniforms.uNitro.value = damp(fx.uniforms.uNitro.value, fxp?.boost ? 1 : 0, 7, dt);
  fx.uniforms.uDamage.value = fxp ? clamp(cam.shake * 0.8 + (player.hp < 25 ? 0.25 : 0), 0, 1) : 0;
  fx.uniforms.uCop.value = fxp && police.level && police.nearest < 45 ? 0.6 * (1 - police.nearest / 45) : 0;
  fx.uniforms.uTime.value = t;
  hero.tail.emissiveIntensity = state === 'play' && read().brake ? 4 : 0.35 + tod.night;
  composer.render();

  /* kare hızı düşerse çözünürlüğü kıs */
  fpsN++; fpsT += real;
  if (fpsT > 2.5) {
    const fps = fpsN / fpsT; fpsN = 0; fpsT = 0;
    if (state === 'play' && fps < 38 && G.quality.scale > 0.6) { G.quality.scale -= 0.12; G.resize(); }
    else if (fps > 57 && G.quality.scale < 1) { G.quality.scale = Math.min(1, G.quality.scale + 0.06); G.resize(); }
  }
}

/* ---------- telefonun geri tuşu: tarayıcıdan çıkmaz, oyunda bir geri gider ---------- */
function guard() { if (!history.state?.oyun) history.pushState({ oyun: 1 }, ''); }
function goBack() {
  if ($('radioSheet').classList.contains('on')) { $('radioSheet').classList.remove('on'); return; }
  if ($('sheet').classList.contains('on')) {
    const c = $('sheetCard'), b = c.querySelector('[data-act="close"], [data-act="back"]');
    if (b) b.click();
    else if (state === 'pause') c.querySelector('[data-act="menu"]')?.click();
    else toMenu(M?.free ? 'free' : 'story'); /* bölüm sonu ekranı */
    return;
  }
  if (state === 'play') { pause(); return; }
  if (state === 'menu' && tab !== 'story') switchTab('story');
}

/* ---------- açılış ---------- */
async function boot() {
  if (isTouch) document.body.classList.add('touch');
  $('game').append(renderer.domElement);
  G.loading.onProgress = p => { $('loadBar').style.width = p * 80 + '%'; };
  try {
    const mapData = fetch(`./maps/${save.city}.json`).then(r => { if (!r.ok) throw new Error('harita ' + r.status); return r.json(); }).then(initRoads);
    await Promise.all([G.loadAssets(), mapData, simplifierReady, document.fonts.load('900 40px "Barlow Condensed"', 'ŞİĞ')]);
  } catch (e) {
    console.error(e); $('loadTxt').textContent = 'Yüklenemedi. Bağlantını kontrol edip sayfayı yenile.'; return;
  }
  $('loadTxt').textContent = 'Sokaklar döşeniyor…';
  await new Promise(r => setTimeout(r, 30));
  G.applyTime('sunset');
  W.buildWorld();
  makeHero(); makeRain(); makeMarker(); effects = new Effects(); mirror = new Reflection(hero);
  traffic = new Traffic(save.set.quality === 'low' ? 10 : 18);
  police = new Police();
  parkedCars(save.set.quality === 'low' ? 30 : 60, CITY.parks.map(([a, b]) => geo(a, b)), CITY.plate);
  people = new People(save.set.quality === 'low' ? 30 : 70); skids = new Skids();
  const van = makeCar({ kind: 'van', color: 0x111216, plateText: '34 DMR 01' }); van.root.visible = false; scene.add(van.root);
  runner = { m: van };
  buildMap(); initRadio(); bindTouch(); applySettings(false); G.setQuality(save.set.quality); mirror.enable(save.set.quality !== 'low');
  addEventListener('resize', G.resize);
  Object.assign(actions, { camera: () => { if (state === 'play') { cam.mode = (cam.mode + 1) % 4; cam.reset(); toast(['Yakın takip', 'Uzak takip', 'Kaput kamerası', 'Helikopter çekimi'][cam.mode]); } },
    rev: () => { if (state === 'play') { A.rev(); setTimeout(() => backfire(), 330); } },
    heli: () => { if (state === 'play') { cam.mode = cam.mode === 3 ? 0 : 3; cam.reset(); toast(cam.mode === 3 ? 'Helikopter çekimi' : 'Yakın takip'); } },
    pause, horn: () => { if (state === 'play') A.sfx('horn'); },
    reset: () => { if (state !== 'play' || player.speed > 8) return; const r = nearestRoad(player.x, player.z), p = pointOn(r.e, r.s); let yaw = Math.atan2(p.dx, p.dz); if (Math.cos(yaw - player.yaw) < 0) yaw += Math.PI; player.place(r.x, r.z, yaw); cam.reset(); } });
  tap($('btnPause'), pause); $('map').onclick = $('place').onclick = bigMap; actions.skip = () => A.radio.tune(A.radio.i + 1); actions.map = () => { if (state === 'play') bigMap(); }; tap($('btnCam'), actions.camera); tap($('btnHeli'), actions.heli); tap($('btnRev'), actions.rev);
  $('tabs').querySelectorAll('button').forEach(b => b.onclick = () => { A.sfx('ui'); switchTab(b.dataset.tab); });
  addEventListener('pointerdown', () => { A.unlock(); A.radio.resume(); guard(); }, { capture: true });
  addEventListener('keydown', () => { A.unlock(); A.radio.resume(); guard(); }, { capture: true });
  addEventListener('popstate', () => { goBack(); guard(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
  $('loadBar').style.width = '100%';
  toMenu('story');
  renderer.setAnimationLoop(frame);
  window.__game = { effects, damage: () => damage, hero: () => hero, cam, people, effects, events, route, targetPoint, geo, camera, van: runner, player, police, save, startChapter: i => startChapter(MISSIONS[i]), startFree, toMenu, info: () => renderer.info, get state() { return state; }, get M() { return M; } };
}
boot();
