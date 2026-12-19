// RAMI — capa inmersiva. Concepto: "Rebobinado al 98".
// La web es la cinta VHS de un rave de los 90: entra con "▶ PLAY", la portada es un televisor de tubo en 3D
// donde la cámara se mete en la pantalla, la interfaz es el visor de una camcorder (REC, contador, fecha del 98)
// y el booking es un casete con su etiqueta. Todo es una capa encima del sitio: sin JS, sin WebGL o con
// "reducir movimiento", el sitio queda como estaba.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
const escritorio = matchMedia('(min-width: 901px)').matches;
const SUN = '#c9a13b', TEXT = '#efebe3';

let introLista = false;
let velocidad = 0;

function init() {
  const root = document.documentElement;
  root.classList.add('fx');
  gsap.registerPlugin(ScrollTrigger, SplitText);

  /* ---------- Scroll suave + GSAP en un solo reloj ---------- */
  const lenis = new Lenis({ lerp: 0.1, autoRaf: false });
  window.lenis = lenis;
  lenis.on('scroll', e => { velocidad = e.velocity; ScrollTrigger.update(); });
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const el = id === '#top' ? 0 : document.querySelector(id);
    if (el === null) return;
    e.preventDefault();
    lenis.scrollTo(el, { offset: -70, duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
  }));
  const lb = document.getElementById('lightbox');
  if (lb) new MutationObserver(() => lb.classList.contains('open') ? lenis.stop() : lenis.start()).observe(lb, { attributes: true, attributeFilter: ['class'] });

  /* ---------- Portada ---------- */
  const tv = televisor();
  const particulas = null;                    // el logo de la portada queda como el original (sin partículas)
  if (tv) {
    const hero = document.querySelector('.hero'); let vis = true;
    // mientras se ve la portada, el grano y las líneas los pinta el shader y las capas CSS se apagan
    const hvid = document.getElementById('heroVideo');
    new IntersectionObserver(([e]) => {
      vis = e.isIntersecting; root.classList.toggle('en-portada', vis);
      if (hvid) { if (vis) hvid.play?.().catch(() => {}); else hvid.pause(); }   // el video de la portada no se decodifica fuera de pantalla
    }).observe(hero);
    gsap.ticker.add(t => { if (vis && !document.hidden) tv.render(t); });
  }
  portadaScroll(tv, particulas);

  /* ---------- Entrada: ▶ PLAY ---------- */
  play(() => intro(particulas, tv));

  /* ---------- Visor de camcorder + tracking ---------- */
  visor();
  tracking();

  /* ---------- Títulos: entran con desfase RGB de cinta ---------- */
  gsap.utils.toArray('.h-display').forEach(el => {
    gsap.fromTo(el,
      { clipPath: 'inset(0% 0% 100% 0%)', yPercent: 35, textShadow: '10px 0 rgba(255,40,70,.75), -10px 0 rgba(40,220,255,.75)' },
      { clipPath: 'inset(0% 0% -20% 0%)', yPercent: 0, textShadow: '0px 0 rgba(255,40,70,0), 0px 0 rgba(40,220,255,0)', duration: 1.3, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 90%' } });
  });
  const mail = document.querySelector('.foot-mail');
  if (mail) SplitText.create(mail, {
    type: 'chars', mask: 'chars', autoSplit: true,
    onSplit: s => gsap.from(s.chars, { yPercent: 110, duration: 1, ease: 'expo.out', stagger: { each: 0.025, from: 'center' }, scrollTrigger: { trigger: mail, start: 'top 92%' } })
  });

  /* ---------- Supports: la cinta acelera con el scroll ---------- */
  const mt = document.querySelector('.marquee-track');
  if (mt) {
    const loop = gsap.to(mt, { xPercent: -50, ease: 'none', duration: 40, repeat: -1 });
    let pausa = false;
    lenis.on('scroll', ({ velocity }) => {
      if (pausa) return;
      gsap.to(loop, { timeScale: (1 + Math.min(Math.abs(velocity) * 0.25, 6)) * (velocity < 0 ? -1 : 1), duration: 0.4, overwrite: true });
    });
    const m = document.querySelector('.marquee');
    m.addEventListener('mouseenter', () => { pausa = true; gsap.to(loop, { timeScale: 0, duration: 0.6, overwrite: true }); });
    m.addEventListener('mouseleave', () => { pausa = false; gsap.to(loop, { timeScale: 1, duration: 0.6, overwrite: true }); });
  }

  /* ---------- Sobre: la foto flota en 3D con el scroll ---------- */
  const ap = document.querySelector('.about-photo');
  if (ap) gsap.fromTo(ap, { rotateX: 14, rotateY: -10, transformPerspective: 1200, z: -120 }, { rotateX: -6, rotateY: 6, z: 0, ease: 'none',
    scrollTrigger: { trigger: '#about', start: 'top bottom', end: 'bottom top', scrub: 1 } });

  /* ---------- En cabina: carrusel en 3D con líneas de tubo ---------- */
  const track = document.getElementById('cabTrack');
  if (track) {
    const chaps = [...track.querySelectorAll('.chap')];
    chaps.forEach(c => { const s = document.createElement('span'); s.className = 'scan'; s.setAttribute('aria-hidden', 'true'); c.appendChild(s); });
    let pend = false;
    const curva = () => {
      pend = false;
      const tr = track.getBoundingClientRect(), cx = tr.left + tr.width / 2;
      chaps.forEach(c => {
        const r = c.getBoundingClientRect();
        const d = Math.max(-1.6, Math.min(1.6, (r.left + r.width / 2 - cx) / r.width));
        const a = Math.min(Math.abs(d), 1);
        c.style.transform = `translateZ(${-a * 160}px) rotateY(${-d * 26}deg)`;
        c.style.opacity = (1 - a * 0.45).toFixed(3);
      });
    };
    const pedir = () => { if (!pend) { pend = true; requestAnimationFrame(curva); } };
    track.addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', pedir);
    curva();
    gsap.from(track, { rotateX: 18, transformPerspective: 1400, transformOrigin: '50% 100%', yPercent: 8, autoAlpha: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: track, start: 'top 88%' } });
  }

  /* ---------- Noticias: caen en perspectiva ---------- */
  gsap.utils.toArray('.news-card').forEach((c, i) => {
    c.classList.remove('reveal');
    gsap.from(c, { y: 90, rotateX: -16, transformPerspective: 900, transformOrigin: '50% 0%', autoAlpha: 0, duration: 1.2, ease: 'expo.out', delay: i * 0.08, scrollTrigger: { trigger: c, start: 'top 92%' } });
  });

  /* ---------- Sets: la pantalla se inclina como un monitor ---------- */
  const st = document.getElementById('setStage');
  if (st) gsap.fromTo(st, { rotateX: 22, transformPerspective: 1600, transformOrigin: '50% 100%', scale: 0.92 }, { rotateX: 0, scale: 1, ease: 'none',
    scrollTrigger: { trigger: st, start: 'top bottom', end: 'center 60%', scrub: 1 } });

  /* ---------- Fotos: tira de película en 3D (escritorio) ---------- */
  const strip = document.getElementById('strip');
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px) and (hover: hover)', () => {
    if (!strip) return;
    const figs = [...strip.querySelectorAll('figure')];
    strip.classList.add('pinned');
    document.querySelector('.strip-ctl')?.classList.add('hidden');
    const dist = () => strip.scrollWidth - strip.clientWidth;
    const curva = () => {
      const cx = innerWidth / 2;
      figs.forEach(f => {
        const r = f.getBoundingClientRect();
        const d = Math.max(-1.5, Math.min(1.5, (r.left + r.width / 2 - cx) / (innerWidth / 2)));
        f.style.transform = `translateZ(${-Math.abs(d) * 160}px) rotateY(${-d * 24}deg)`;
      });
    };
    const tw = gsap.to(strip, {
      scrollLeft: dist, ease: 'none',
      scrollTrigger: { trigger: '#gallery', start: 'top 72px', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
      onUpdate: curva
    });
    curva();
    return () => {
      tw.scrollTrigger?.kill(); tw.kill();
      strip.classList.remove('pinned');
      document.querySelector('.strip-ctl')?.classList.remove('hidden');
      figs.forEach(f => f.style.transform = '');
    };
  });

  /* ---------- Sellos: se encienden uno por uno ---------- */
  const sellos = gsap.utils.toArray('.labels span');
  if (sellos.length) ScrollTrigger.create({
    trigger: '.labels', start: 'top 85%', end: 'bottom 45%', scrub: true,
    onUpdate: s => { const n = Math.round(s.progress * sellos.length); sellos.forEach((e, i) => e.classList.toggle('lit', i < n)); }
  });

  /* ---------- EPK: la caja se abre en 3D ---------- */
  const epk = document.querySelector('.epk-box');
  if (epk) { epk.classList.remove('reveal'); gsap.from(epk, { rotateY: -18, rotateX: 8, transformPerspective: 1400, z: -200, autoAlpha: 0, duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: epk, start: 'top 85%' } }); }

  /* ---------- Booking: casete VHS en 3D ---------- */
  casete();

  if (fino) cursor();
  addEventListener('load', () => ScrollTrigger.refresh());
}

/* ================= Entrada ================= */

function intro(p, tv) {
  const hv = document.getElementById('heroVideo');
  const tl = gsap.timeline({ onComplete: () => { introLista = true; } });
  if (tv) tl.to(tv.estado, { abrir: 1, duration: 2.2, ease: 'expo.out' }, 0).to(tv.u.uOn, { value: 1, duration: 0.7, ease: 'power3.out', onStart: () => tv.encender(tv.u.uTime.value) }, 1.0);
  else tl.fromTo(hv, { '--hb': 0 }, { '--hb': 1, duration: 2.2, ease: 'power2.inOut' }, 0);
  if (p) tl.to(p.u.uIntro, { value: 1, duration: 3.2, ease: 'power2.out' }, 0.3);
  else tl.from('.hero-logo', { autoAlpha: 0, y: 30, duration: 1.2, ease: 'expo.out' }, 0.3);
  tl.from('.hero-id .kicker, .hero-id p', { autoAlpha: 0, y: 16, duration: 1, ease: 'expo.out', stagger: 0.12 }, 0.7)
    .from('.hero-dates h2, .hero-dates .hd-row, .hero-dates .hd-tours', { autoAlpha: 0, x: 40, duration: 1.1, ease: 'expo.out', stagger: 0.08 }, 0.9)
    .from('nav', { autoAlpha: 0, y: -20, duration: 1, ease: 'expo.out' }, 1.1);
}

function play(listo) {
  const el = document.createElement('div');
  el.className = 'vhs-play';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="osd tl">▶ PLAY</div><div class="osd tr">SP</div>
    <div class="osd mid"><span class="cnt">0:00:00:00</span><small>RAMI · REEL 01</small></div>
    <div class="osd bl">CH 03</div><div class="osd br">${fechaCamcorder()}</div><div class="bars"></div><div class="snow"></div>`;
  document.body.appendChild(el);
  document.documentElement.classList.remove('arranque');
  window.lenis?.stop();
  const cnt = el.querySelector('.cnt');
  const hv = document.getElementById('heroVideo');
  const tareas = [
    document.fonts.ready,
    new Promise(r => (hv.readyState >= 3 ? r() : (hv.addEventListener('canplay', r, { once: true }), hv.addEventListener('error', r, { once: true })))),
    new Promise(r => { const i = document.querySelector('.hero-logo'); i.complete ? r() : (i.onload = i.onerror = r); })
  ];
  let hechas = 0;
  const e = { carga: 0, reloj: 0 };
  tareas.forEach(t => t.then(() => { hechas++; gsap.to(e, { carga: hechas / tareas.length, duration: 0.4 }); }));
  gsap.to(e, { reloj: 1, duration: 1.6, ease: 'none' });
  let fuera = false;
  const tick = () => {
    const f = Math.min(e.carga, e.reloj);
    const fr = Math.floor(f * 72);
    cnt.textContent = `0:00:${String(Math.floor(fr / 24)).padStart(2, '0')}:${String(fr % 24).padStart(2, '0')}`;
    if (f >= 1 && !fuera) fin();
  };
  gsap.ticker.add(tick);
  const fin = () => {
    fuera = true;
    gsap.ticker.remove(tick);
    gsap.timeline({ onComplete: () => el.remove() })
      .to(el.querySelector('.snow'), { opacity: 0.9, duration: 0.12 })
      .add(() => { window.lenis?.start(); listo(); })
      .to(el, { scaleY: 0.004, duration: 0.28, ease: 'power3.in' }, '+=.05')
      .to(el, { scaleX: 0, opacity: 0, duration: 0.22, ease: 'power3.in' });
  };
  setTimeout(() => { e.carga = 1; e.reloj = 1; }, 4000);
}

function fechaCamcorder() {
  const m = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  const d = new Date();
  return `${m[d.getMonth()]}.${String(d.getDate()).padStart(2, '0')} 1998`;
}

/* ================= Visor de camcorder ================= */

function visor() {
  const v = document.createElement('div');
  v.className = 'camcorder';
  v.setAttribute('aria-hidden', 'true');
  v.innerHTML = `<div class="cc-l"><i></i>REC <span class="sp">SP</span> <span class="t">0:00:00</span></div>
    <div class="cc-r"><span class="s">RAMI</span> <span class="d">${fechaCamcorder()}</span></div>`;
  document.body.appendChild(v);
  const t = v.querySelector('.t'), s = v.querySelector('.s');
  const LARGO = 8 * 60 * 24;
  const pad = n => String(n).padStart(2, '0');
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: st => {
    const f = Math.round(st.progress * LARGO);
    t.textContent = `${Math.floor(f / 1440)}:${pad(Math.floor(f / 24) % 60)}:${pad(f % 24)}`;
  } });
  ['about', 'cabina', 'news', 'sets', 'music', 'gallery', 'labels', 'epk', 'booking'].forEach(id => {
    const el = document.getElementById(id); if (!el) return;
    ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: st => {
      if (!st.isActive) return;
      const a = document.querySelector(`.nav-links a[href="#${id}"]`);
      s.textContent = (a ? a.textContent : id).trim();
    } });
  });
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom 55%', onToggle: st => { if (st.isActive) s.textContent = 'RAMI'; } });
}

function tracking() {
  const b = document.createElement('div');
  b.className = 'vhs-track';
  b.setAttribute('aria-hidden', 'true');
  document.body.appendChild(b);
  let ult = 0;
  gsap.ticker.add(() => {
    const now = performance.now();
    if (Math.abs(velocidad) > 22 && now - ult > 1400) {
      ult = now;
      gsap.fromTo(b, { yPercent: velocidad > 0 ? -120 : 900, opacity: 0.55 }, { yPercent: velocidad > 0 ? 900 : -120, opacity: 0.15, duration: 0.55, ease: 'none', onComplete: () => gsap.set(b, { opacity: 0 }) });
    }
  });
}

/* ================= Portada: televisor de tubo en 3D ================= */

// Portada: un televisor de tubo real (foto recortada, gris carbón, con el logo de RAMI) en un estudio
// minimalista oscuro. La pantalla tiene dos canales: CH 03 (el video) y CH 04 (las próximas fechas, como
// un menú de televisión de los 90). Cambian solos o con un clic. El scroll lleva la cámara hasta la pantalla.
const TV_A = 1477 / 1094;
const TV_Q = [[0.1659, 0.1371], [0.8429, 0.1371], [0.8429, 0.8229], [0.1659, 0.8229]]; // TL, TR, BR, BL de la pantalla

function homografia(q) {               // cuadrado unidad -> cuadrilátero (Heckbert)
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den, h = (dx1 * dy3 - dx3 * dy1) / den;
  return new THREE.Matrix3().set(x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1);
}

function televisor() {
  const hero = document.querySelector('.hero');
  const hv = document.getElementById('heroVideo');
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-particles';
  canvas.setAttribute('aria-hidden', 'true');
  hero.querySelector('.hero-shade').after(canvas);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
  catch (e) { canvas.remove(); return null; }
  // Resolución adaptable: arranca en 1.25× como máximo y baja sola si el equipo no alcanza 60 cuadros
  const prMax = Math.min(devicePixelRatio, 1.25), prMin = 0.6;
  let pr = prMax;
  renderer.setPixelRatio(pr);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.autoClear = false;

  const tvTex = new THREE.TextureLoader().load('assets/tv-rami.png');
  tvTex.colorSpace = THREE.NoColorSpace; tvTex.anisotropy = 8;

  /* ---- lo que muestra la pantalla: un canvas 2D que se dibuja cada cuadro ---- */
  const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 768;
  const px = pc.getContext('2d');
  const mini = document.createElement('canvas'); mini.width = 18; mini.height = 24;
  const mx = mini.getContext('2d');
  const scrTex = new THREE.CanvasTexture(pc);
  scrTex.colorSpace = THREE.NoColorSpace; scrTex.minFilter = THREE.LinearMipmapLinearFilter; scrTex.generateMipmaps = true;

  const canal = { n: 4, cambio: -10, ultimo: 0, osd: 0 };   // arranca con las fechas, luego el video
  const datos = { titulo: '', filas: [], tours: [], mail: '' };
  const leer = () => {
    const a = document.querySelector('.hero-dates');
    if (!a) return;
    datos.titulo = (a.querySelector('h2 span')?.textContent || 'Próximas fechas').trim();
    datos.filas = [...a.querySelectorAll('.hd-row')].map(r => ({
      fecha: r.querySelector('.hd-d')?.childNodes[0]?.textContent.trim() || '',
      anio: r.querySelector('.hd-d small')?.textContent.trim() || '',
      lugar: r.querySelector('.hd-i b')?.childNodes[0]?.textContent.trim() || '',
      nota: r.querySelector('.hd-i b em')?.textContent.trim() || '',
      ciudad: r.querySelector('.hd-i > span')?.textContent.trim() || '',
      pasada: r.classList.contains('hd-past')
    }));
    datos.tours = [...a.querySelectorAll('.hd-tour')].map(t => [...t.children].map(c => c.textContent.trim()));
    datos.mail = a.querySelector('.hd-mail')?.textContent.trim() || '';
  };
  leer();
  const ah = document.querySelector('.hero-dates');
  if (ah) new MutationObserver(leer).observe(ah, { subtree: true, characterData: true, childList: true });

  const VT = '"VT323", monospace';
  function dibujarVideo(t) {
    const W = pc.width, H = pc.height;
    px.fillStyle = '#000'; px.fillRect(0, 0, W, H);
    if (hv.readyState >= 2 && hv.videoWidth) {
      mx.drawImage(hv, 0, 0, mini.width, mini.height);
      px.imageSmoothingEnabled = true; px.globalAlpha = 0.5; px.drawImage(mini, -40, -40, W + 80, H + 80); px.globalAlpha = 1;
      const va = hv.videoWidth / hv.videoHeight, h = H, w = h * va;
      px.drawImage(hv, (W - w) / 2, 0, w, h);
    }
    osd(t, 'CH 03', '▶ PLAY');
  }
  function dibujarFechas(t) {
    const W = pc.width, H = pc.height, M = 74;
    const g = px.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a1030'); g.addColorStop(1, '#03051a');
    px.fillStyle = g; px.fillRect(0, 0, W, H);
    const dt = t - canal.cambio;                         // los renglones aparecen uno por uno
    const ver = k => dt > 0.25 + k * 0.18;
    px.textBaseline = 'alphabetic';
    px.fillStyle = '#c9a13b'; px.font = `44px ${VT}`;
    px.fillText('▶ ' + datos.titulo.toUpperCase(), M, M + 30);
    px.textAlign = 'right'; px.fillStyle = 'rgba(239,235,227,.6)'; px.fillText('2026 — 27', W - M, M + 30); px.textAlign = 'left';
    px.fillStyle = 'rgba(239,235,227,.35)'; px.fillRect(M, M + 50, W - 2 * M, 3);
    let y = M + 130;
    datos.filas.forEach((f, k) => {
      if (!ver(k)) return;
      const a = f.pasada ? 0.42 : 1;
      px.globalAlpha = a;
      px.fillStyle = '#c9a13b'; px.font = `64px ${VT}`; px.fillText(f.fecha.toUpperCase(), M, y);
      px.fillStyle = 'rgba(239,235,227,.55)'; px.font = `34px ${VT}`; px.fillText(f.anio, M, y + 34);
      px.fillStyle = '#efebe3'; px.font = `58px ${VT}`; px.fillText(f.lugar.toUpperCase(), M + 250, y);
      px.fillStyle = 'rgba(239,235,227,.6)'; px.font = `34px ${VT}`;
      px.fillText((f.ciudad + (f.nota ? '  ·  ' + f.nota : '')).toUpperCase(), M + 250, y + 34);
      px.globalAlpha = 1;
      y += 112;
    });
    if (ver(3)) {
      px.fillStyle = 'rgba(239,235,227,.35)'; px.fillRect(M, y - 50, W - 2 * M, 2);
      px.font = `40px ${VT}`;
      datos.tours.forEach((tt, k) => {
        px.fillStyle = '#efebe3'; px.fillText((tt[0] || '').toUpperCase(), M, y + k * 48);
        px.fillStyle = 'rgba(239,235,227,.6)'; px.fillText((tt[1] || '').toUpperCase(), M + 300, y + k * 48);
        px.textAlign = 'right'; px.fillStyle = '#c9a13b'; px.fillText((tt[2] || '').toUpperCase(), W - M, y + k * 48); px.textAlign = 'left';
      });
    }
    if (ver(4)) {
      px.fillStyle = '#efebe3'; px.font = `38px ${VT}`;
      const m = datos.mail.toUpperCase() + (Math.floor(t * 2) % 2 ? ' █' : '');
      px.fillText(m, M, H - M + 6);
    }
    osd(t, 'CH 04', '');
  }
  function osd(t, ch, extra) {
    if (t - canal.cambio > 2.6) return;
    px.font = `56px ${VT}`; px.fillStyle = '#5dff7a'; px.textAlign = 'right';
    px.fillText(ch, pc.width - 60, 92); px.textAlign = 'left';
    if (extra) { px.font = `44px ${VT}`; px.fillText(extra, 60, 88); }
  }
  function estatica() {
    const d = px.createImageData(256, 192);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    px.putImageData(d, 0, 0); px.drawImage(pc, 0, 0, 256, 192, 0, 0, pc.width, pc.height);
  }
  function cambiar(t) { canal.n = canal.n === 3 ? 4 : 3; canal.cambio = t; canal.vueltas = 0; canal.tv = 0;
    if (canal.n === 3) { try { hv.currentTime = 0; } catch (e) {} } document.documentElement.classList.toggle('canal-fechas', canal.n === 4); }

  const u = {
    uTV: { value: tvTex }, uScr: { value: scrTex }, uH: { value: homografia(TV_Q).invert() },
    uTime: { value: 0 }, uOn: { value: 0 }, uAbrir: { value: 0 }, uP: { value: 0 }, uPR: { value: pr },
    uM: { value: new THREE.Vector2() }, uA: { value: 1 }, uZ: { value: 1 }, uF: { value: new THREE.Vector2() },
    uC: { value: new THREE.Vector2() }, uS: { value: new THREE.Vector2(1, 1) }, uStat: { value: 0 }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `precision highp float; varying vec2 vUv;
      uniform sampler2D uTV, uScr; uniform mat3 uH; uniform float uTime, uOn, uAbrir, uP, uA, uZ, uStat, uPR;
      uniform vec2 uM, uF, uC, uS;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * vn(p); p *= 2.03; a *= .5; } return v; }
      // luz del foco sobre un punto de la mesa (x, z): z se mide desde el borde frontal hacia la pared
      vec2 luzMesa(vec2 P, vec3 Lp, vec3 d, float Htv, float cx, float hwT, float z0, float z1){
        vec3 v = vec3(P.x, 0., P.y) - Lp; float rr = length(v); vec3 vn = v / rr;
        float cono = smoothstep(cos(.72), cos(.42), dot(vn, d));
        float E = cono * pow(Lp.y / rr, 3.);                      // coseno de incidencia y caída con la distancia
        vec3 Q = Lp + v * ((Lp.y - Htv) / Lp.y);                  // dónde cruza el rayo la altura del televisor
        float pen = .012 + .03 * (Htv / Lp.y);
        float e = max(abs(Q.x - cx) - hwT, max(z0 - Q.z, Q.z - z1));
        float sombra = smoothstep(pen, -pen, e);
        return vec2(E * (1. - sombra), sombra);
      }
      vec4 tv(vec2 w, vec2 c){ vec2 t = (w - (c - uS * .5)) / uS; t.y = 1. - t.y;
        if (t.x < 0. || t.x > 1. || t.y < 0. || t.y > 1.) return vec4(0.); return texture2D(uTV, vec2(t.x, 1. - t.y)); }
      vec2 tvuv(vec2 w, vec2 c){ vec2 t = (w - (c - uS * .5)) / uS; return vec2(t.x, 1. - t.y); }
      void main(){
        vec2 p = (vUv - .5) * vec2(uA, 1.);
        float z = uZ * (1. + (1. - uAbrir) * .1);
        vec2 w = uF + p / z;
        vec2 c = uC + uM * vec2(.010, .006) * (1. - uP);
        vec2 wb = w - uM * vec2(.004, .002) * (1. - uP);
        // ----- estudio oscuro: haz de luz cenital con bruma -----
        float by = c.y - uS.y * .5 + uS.y * .003;             // línea donde apoyan las patas del televisor
        float fy = by - .11, byk = by + .03, eg = .034;        // borde frontal, borde trasero y grosor de la mesa
        float hwF = uS.x * .86, hwB = uS.x * .68;
        vec3 col = vec3(.014, .014, .017);
        // foco colgante que se balancea como un péndulo; el haz sigue su ángulo
        float aL = .075 * sin(uTime * 1.15) + .012 * sin(uTime * 2.3 + 1.);
        vec2 dirL = vec2(sin(aL), -cos(aL));
        float kL = clamp(uS.y / .6, .45, 1.);                   // la lámpara guarda proporción con el televisor
        vec2 piv = vec2(c.x, c.y + uS.y * .5 + .62 * kL);
        vec2 L = piv + dirL * .54 * kL;                              // boca de la lámpara
        vec2 nL = vec2(-dirL.y, dirL.x);
        float xMesa = L.x + dirL.x * ((by - L.y) / dirL.y);     // donde el eje del haz toca la mesa
        vec2 pw = (wb - vec2(xMesa, c.y)) * vec2(.75, 1.);
        col += vec3(.15, .14, .13) * exp(-dot(pw, pw) / .06);
        vec2 Lb = L - dirL * .135 * kL;                               // ápice virtual: el cono tiene el ancho de la boca
        vec2 dB = w - Lb;
        float aB = dot(dB, dirL), pB = abs(dot(dB, nL)) / max(aB, .001);
        float beam = smoothstep(.75, .5, pB) * smoothstep(.13 * kL, .16 * kL, aB) * smoothstep(1.6, .2, aB);
        float haze = fbm(wb * vec2(2.2, 3.2) + vec2(uTime * .025, -uTime * .04));
        col += vec3(1., .9, .74) * beam * (.05 + .12 * haze);
        // la mesa proyecta sombra sobre la pared de atrás
        col *= 1. - .55 * exp(-pow((wb.y - (fy - .07)) / .1, 2.)) * smoothstep(hwF + .18, hwF - .1, abs(wb.x - c.x));
        float luz = exp(-pow((w.x - xMesa) / (uS.x * .8), 2.));
        float Dz = .55, tTv = (byk - by) / (byk - fy);
        float zT0 = (1. - tTv) * Dz, zT1 = zT0 + .4;              // huella del televisor sobre la mesa
        vec3 Lp3 = vec3(L.x, L.y - by, zT0 - .14);               // el foco cuelga un poco delante del televisor
        vec3 d3 = normalize(vec3(dirL.x, dirL.y, 0.));
        float HtvM = uS.y * .96, hwTv = uS.x * .47;
        // patas: se pierden en la oscuridad
        for (int k = 0; k < 2; k++) {
          float lx = c.x + (k == 0 ? -1. : 1.) * hwF * .86;
          float yy = (fy - eg - w.y);
          float lw = mix(.016, .009, clamp(yy / .6, 0., 1.));
          if (yy > 0. && abs(w.x - lx) < lw) col = vec3(.03, .021, .015) * (1. + .6 * smoothstep(lw, 0., abs(w.x - lx + lw * .4))) * smoothstep(.7, 0., yy);
        }
        // canto frontal de la mesa
        if (w.y <= fy && w.y > fy - eg && abs(w.x - c.x) < hwF) {
          float vc = .7 + .45 * fbm(vec2((w.x - c.x) * 30., (w.y - fy) * 400.)) + .15 * sin((w.x - c.x) * 260. + fbm(vec2((w.x - c.x) * 6., 0.)) * 8.);
          float Ef = luzMesa(vec2(w.x, 0.), Lp3, d3, HtvM, c.x, hwTv, zT0, zT1).x;
          col = vec3(.05, .032, .02) * vc * (.25 + 1.6 * Ef) + vec3(.35, .28, .2) * smoothstep(fy - .004, fy, w.y) * Ef;
        }
        // superficie de madera oscura
        if (w.y < byk && w.y >= fy) {
          float t = (byk - w.y) / (byk - fy);
          float hw = mix(hwB, hwF, t);
          if (abs(w.x - c.x) < hw) {
            // madera: tablones a lo largo, vetas onduladas, poros, nudos y uniones
            float xx = (w.x - c.x) / hw;                         // -1..1 a lo ancho de la mesa
            float tab = floor(t * 5.);
            float tl = fract(t * 5.);
            float off = h(vec2(tab, 3.)) * 9.;
            float ond = fbm(vec2(xx * 1.6 + off, tab * 1.7)) * 2.2;
            float vet = sin((t * 5. + ond * .35) * 22. + fbm(vec2(xx * 5. + off, t * 3.)) * 6.);
            float veta = smoothstep(-.2, .9, vet) * .55 + fbm(vec2(xx * 3. + off, t * 40.)) * .45;
            float poro = vn(vec2(xx * 420. + off * 50., t * 260.));
            vec2 nd = vec2((xx - (h(vec2(tab, 7.)) * 1.6 - .8)) * 6., (tl - .5) * 2.);
            float nudo = exp(-dot(nd, nd) * 1.4) * step(.55, h(vec2(tab, 11.)));
            vec3 m = mix(vec3(.07, .04, .022), vec3(.2, .125, .07), veta);
            m *= .85 + .3 * h(vec2(tab, 5.));                     // cada tablón con su tono
            m *= .88 + .2 * poro;
            m = mix(m, vec3(.03, .017, .01), nudo * .8);
            m *= mix(.35, 1., smoothstep(0., .06, tl) * smoothstep(1., .94, tl));   // juntas entre tablones
            m += vec3(.04, .03, .02) * smoothstep(.5, 1., fbm(vec2(xx * 8., t * 90.))) * .5;   // rayones y desgaste
            vec2 P2 = vec2(w.x, (1. - t) * Dz);
            vec2 LM = luzMesa(P2, Lp3, d3, HtvM, c.x, hwTv, zT0, zT1);
            float E = LM.x * (.96 + .04 * sin(uTime * 1.15 * 2.));
            vec3 albedo = m;
            m = albedo * (.18 + 2.6 * E * vec3(1., .9, .76));
            // barniz: reflejo suave del foco en la madera, roto por la veta
            vec3 vw = normalize(vec3(0., .55, -1.));                // hacia la cámara
            vec3 lw = normalize(Lp3 - vec3(P2.x, 0., P2.y));
            float spec = pow(max(dot(normalize(lw + vw), vec3(0., 1., 0.)), 0.), 60.) * (1. - LM.y);
            m += vec3(1., .88, .7) * spec * .5 * (.5 + .7 * veta) * (.7 + .3 * poro);
            // oclusión de contacto junto a la base del televisor
            // el televisor apoyado: sombra de contacto y oclusión justo delante de su base
            float dx = abs(w.x - c.x) - hwTv * .97;
            float fuera = max(zT0 - P2.y, 0.);                      // distancia hacia el frente desde la base
            float dentro = smoothstep(.02, -.02, dx);
            // la sombra de contacto sigue la silueta real de la base del televisor
            float sil = 0.;
            for (int k = 1; k <= 6; k++) { float o = float(k) * .006; sil += tv(w + vec2(0., o), c).a * (1.15 - float(k) * .15); }
            float contacto = max(clamp(sil / 3., 0., 1.), dentro * exp(-fuera / .018) * .6);
            float suave = smoothstep(.09, -.03, dx) * exp(-fuera / .085);
            float lados = smoothstep(.04, 0., abs(dx)) * exp(-fuera / .05) * .5;
            m *= (1. - .92 * contacto) * (1. - .55 * suave) * (1. - lados);
            m += texture2D(uScr, vec2(.5), 7.).rgb * uOn * .16 * smoothstep(.3, 1., t) * exp(-pow((w.x - c.x) / (uS.x * .45), 2.));
            col = m;
          }
        }
        col += (h(wb * 900. + fract(uTime * 7.)) - .5) * .01;
        // ----- el televisor -----
        vec4 T = tv(w, c);
        vec2 dT = w - Lb; float aT = dot(dT, dirL), pT = abs(dot(dT, nL)) / max(aT, .001);
        float spotT = smoothstep(.85, .3, pT) * step(.13 * kL, aT);
        vec3 tvc = T.rgb * (.13 + 1.3 * spotT * mix(.55, 1.15, smoothstep(c.y - uS.y * .5, c.y + uS.y * .5, w.y)));
        tvc += vec3(1., .88, .7) * .22 * spotT * smoothstep(c.y + uS.y * .36, c.y + uS.y * .5, w.y) * T.a;   // brillo en el lomo
        // pantalla
        vec2 ti = tvuv(w, c);
        vec3 sh = uH * vec3(ti, 1.); vec2 s = sh.xy / sh.z;
        vec2 sb = s - .5; sb *= 1. + dot(sb, sb) * .1; vec2 sc = sb + .5;
        vec2 qq = abs(sc - .5) * 2.;
        float r = .08, dd = length(max(qq - (1. - r), 0.)) / r;
        float mask = (1. - smoothstep(.8, 1., dd)) * step(qq.x, 1.) * step(qq.y, 1.) * step(.5, T.a);
        float onLine = smoothstep(.0, .02, uOn * .52 - abs(sc.y - .5)) ;
        float pres = mask;
        if (mask > 0.) {
          float wob = (h(vec2(floor(sc.y * 240.), floor(uTime * 24.))) - .5) * .0016;
          vec2 sv = vec2(sc.x + wob, 1. - sc.y);
          vec3 v = vec3(texture2D(uScr, sv + vec2(.0018, 0.)).r, texture2D(uScr, sv).g, texture2D(uScr, sv - vec2(.0018, 0.)).b);
          v *= .84 + .16 * sin(sc.y * 768. * 3.1416 / (1. + uP * 3.));
          v *= .94 + .06 * smoothstep(0., .06, abs(fract(sc.y - uTime * .07) - .5) - .44);
          v += (h(sc * 800. + uTime) - .5) * .05;
          v = mix(v, vec3(h(floor(sc * vec2(320., 240.)) + floor(uTime * 30.))), uStat);
          v *= smoothstep(1.45, .5, length(sb * 2.));
          float lineGlow = (1. - smoothstep(.0, .5, uOn)) * exp(-abs(sc.y - .5) * 120.) * step(.02, uOn);
          v = v * onLine * 1.25 + vec3(.9, .95, 1.) * lineGlow;
          vec3 vidrio = vec3(.02, .021, .024) + smoothstep(.08, .22, dot(T.rgb, vec3(.33))) * .08;
          tvc = mix(tvc, v + vidrio * (1. - uP * .8), mask);
        }
        col = mix(col, tvc, T.a);
        // bombillito de encendido del televisor
        vec2 ledD = (ti - vec2(.731, .9717)) * vec2(uS.x, uS.y);
        float ledR = dot(ledD, ledD);
        float led = uOn * (.85 + .15 * sin(uTime * 2.2));
        col = mix(col, vec3(1., .2, .12) * 1.4, smoothstep(.0000045, .0000015, ledR) * led * T.a);
        col += vec3(1., .15, .08) * (exp(-ledR / .000012) * .9 + exp(-ledR / .00012) * .18) * led;
        col += vec3(1., .9, .74) * beam * .035 * haze;          // bruma delante del televisor
        // ----- la lámpara: cable, pantalla metálica y bombillo (bordes suavizados) -----
        float px = max(fwidth(w.x), 1e-5) * 1.2 / kL;
        vec2 dl = (w - L) / kL; float la = dot(dl, dirL), ls = dot(dl, nL);
        vec2 dc = (w - piv) / kL; float ca = dot(dc, dirL), cs = dot(dc, nL);
        float Hs = .095;                                          // alto de la pantalla
        // cable trenzado con un brillo
        float cab = (1. - smoothstep(.0011, .0011 + px, abs(cs))) * step(0., ca) * smoothstep(.54 - Hs - .022 + px, .54 - Hs - .022, ca);
        vec3 cabC = vec3(.012) + vec3(.12, .11, .1) * exp(-pow((cs + .0004) / .0005, 2.)) * (.5 + .5 * sin(ca * 900.));
        col = mix(col, cabC, cab);
        // casquillo
        float cq = (1. - smoothstep(.0055, .0055 + px, abs(ls))) * smoothstep(-Hs - .024, -Hs - .024 + px, la) * (1. - smoothstep(-Hs + .004 - px, -Hs + .004, la));
        col = mix(col, vec3(.06, .055, .05) + vec3(.35, .3, .25) * exp(-pow((ls + .002) / .0015, 2.)), cq);
        // pantalla en forma de campana
        float tS = clamp((la + Hs) / Hs, 0., 1.);
        float hwS = mix(.016, .078, pow(tS, 1.15));
        float dentro = (1. - smoothstep(hwS - px, hwS, abs(ls))) * smoothstep(-Hs, -Hs + px, la) * (1. - smoothstep(-px, 0., la));
        float g = ls / hwS;
        vec3 metal = vec3(.045, .046, .05) * (.55 + .6 * (1. - g * g));
        metal += vec3(.75, .72, .68) * exp(-pow((g + .5) / .1, 2.)) * .45 * (.6 + .4 * tS);   // reflejo vertical
        metal += vec3(.25, .24, .23) * exp(-pow((g - .62) / .06, 2.)) * .15;
        metal += vec3(1., .78, .5) * .3 * pow(tS, 6.);                                          // la luz rebota en el borde
        col = mix(col, metal, dentro);
        // boca de la lámpara vista un poco desde abajo: una elipse con el interior encendido
        float ex = .078, ey = .017;
        float eo = length(vec2(ls / ex, la / ey));
        float bocaIn = 1. - smoothstep(1. - px / ey * .6, 1., eo);
        float abajo = smoothstep(-px, px, la);                     // solo la mitad de la elipse que asoma por debajo
        vec3 interior = mix(vec3(.55, .38, .2), vec3(1., .88, .66), smoothstep(1., .15, eo));
        col = mix(col, interior, bocaIn * abajo);
        // bombillo dentro, asomando
        vec2 bq = vec2(ls / .024, (la + .004) / .012);
        float bul = (1. - smoothstep(.8, 1., length(bq))) * step(-.0005, la) * bocaIn;
        col = mix(col, vec3(1., .99, .95), bul);
        // aro metálico del borde
        float aro = smoothstep(.9, .97, eo) * (1. - smoothstep(1.03, 1.1, eo));
        col = mix(col, vec3(.7, .6, .48) * (.5 + .5 * abajo), aro * .9);
        // brillo suave solo hacia abajo, saliendo de la boca
        float dd2 = dot(dl - dirL * .02, dl - dirL * .02);
        col += vec3(1., .86, .62) * (exp(-dd2 / .0016) * .35 + exp(-dd2 / .014) * .12) * smoothstep(-.005, .02, la);
        // la pantalla ilumina el bisel y el piso
        vec3 med = texture2D(uScr, vec2(.5), 7.).rgb * uOn;
        vec2 sw = (w - (c + vec2(-.005, .03) * uS)) / (uS * vec2(.46, .4));
        col += med * .22 * exp(-max(dot(sw, sw) - 1., 0.) * 2.5) * (1. - pres) * (1. - uP);
        col *= mix(1., smoothstep(1.2, .2, length(p * vec2(.85, 1.1))), .75 * (1. - uP));
        col *= smoothstep(0., 1., uAbrir);
        // grano y líneas de tubo dentro del shader (las capas CSS encima del canvas hacen que todo vaya lento)
        vec2 fc = gl_FragCoord.xy / uPR;
        col *= 1. - .056 * step(2., mod(fc.y, 3.));
        col += (h(floor(fc) + floor(uTime * 3.3) * 17.) - .5) * .045;
        gl_FragColor = vec4(col, 1.);
      }`
  });
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false; scene.add(quad);

  const estado = { p: 0, abrir: 0, mx: 0, my: 0 };
  let zFin = 1, scrC = new THREE.Vector2();
  function encuadre() {
    const w = hero.clientWidth, hh = hero.clientHeight;
    renderer.setSize(w, hh, false);
    const A = w / hh; u.uA.value = A;
    let th = A > 1 ? Math.min(0.6, (A * 0.42) / TV_A) : Math.min(0.28, (A * 0.82) / TV_A);
    let tw = th * TV_A;
    u.uS.value.set(tw, th);
    u.uC.value.set(0, A > 1 ? -0.035 : 0.1 + th / 2);
    // centro y tamaño de la pantalla en el mundo
    const cx = TV_Q.reduce((s, q) => s + q[0], 0) / 4, cy = TV_Q.reduce((s, q) => s + q[1], 0) / 4;
    scrC.set(u.uC.value.x - tw / 2 + cx * tw, u.uC.value.y + th / 2 - cy * th);
    const sw = (TV_Q[1][0] - TV_Q[0][0] + TV_Q[2][0] - TV_Q[3][0]) / 2 * tw, sh = (TV_Q[3][1] - TV_Q[0][1] + TV_Q[2][1] - TV_Q[1][1]) / 2 * th;
    zFin = Math.min(A / sw, 1 / sh) * 0.98;          // la pantalla llena el alto (o el ancho) y se ve el borde del televisor
  }
  encuadre(); new ResizeObserver(encuadre).observe(hero);
  hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect();
    gsap.to(estado, { mx: ((e.clientX - r.left) / r.width - 0.5) * 2, my: -((e.clientY - r.top) / r.height - 0.5) * 2, duration: 1.6, ease: 'power2.out' }); });
  hero.addEventListener('pointerleave', () => gsap.to(estado, { mx: 0, my: 0, duration: 2 }));
  // clic sobre el televisor: cambia de canal
  hero.addEventListener('click', e => {
    if (e.target.closest('a, button')) return;
    const r = hero.getBoundingClientRect(), A = u.uA.value;
    const wx = u.uF.value.x + ((e.clientX - r.left) / r.width - 0.5) * A / u.uZ.value;
    const wy = u.uF.value.y + (0.5 - (e.clientY - r.top) / r.height) / u.uZ.value;
    const c = u.uC.value, S = u.uS.value;
    if (Math.abs(wx - c.x) < S.x / 2 && Math.abs(wy - c.y) < S.y / 2) cambiar(u.uTime.value);
  });
  hero.style.cursor = 'default';

  const ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const render = (t) => {
    const p = ease(Math.min(1, estado.p * 1.05));
    u.uTime.value = t; u.uP.value = p; u.uAbrir.value = estado.abrir;
    u.uM.value.set(estado.mx + Math.sin(t * 0.21) * 0.1, estado.my + Math.sin(t * 0.17) * 0.06);
    u.uZ.value = Math.exp(Math.log(zFin) * p);
    u.uF.value.set(scrC.x * Math.min(1, p * 1.3), scrC.y * Math.min(1, p * 1.3));
    // primero las fechas unos segundos, luego el video pasa dos veces completo, y vuelve a las fechas
    if (u.uOn.value > 0.5) {
      if (canal.n === 3) {
        const ct = hv.currentTime || 0;
        if (ct + 0.5 < (canal.tv || 0)) canal.vueltas = (canal.vueltas || 0) + 1;
        canal.tv = ct;
        const dur = hv.duration || 0;
        if ((canal.vueltas || 0) >= 2 || (!dur && t - canal.cambio > 30)) cambiar(t);
      } else if (t - canal.cambio > 10) cambiar(t);
    }
    const dt = t - canal.cambio;
    u.uStat.value = dt < 0.32 ? 1 - dt / 0.32 * 0.4 : 0;
    if (t - canal.ultimo >= 1 / 30) {                  // el video es de 30 cuadros: subirlo a 60 solo gasta GPU
      canal.ultimo = t;
      if (dt < 0.2) estatica(); else (canal.n === 3 ? dibujarVideo : dibujarFechas)(t);
      scrTex.needsUpdate = true;
    }
    ajustar(t);
    renderer.clear();
    renderer.render(scene, cam);
  };
  // mide el tiempo entre cuadros y baja la resolución si va lento (o la sube de nuevo si sobra)
  let tPrev = 0, suma = 0, n = 0, espera = 0;
  function ajustar(t) {
    const d = t - tPrev; tPrev = t;
    if (d <= 0 || d > 0.25) return;                    // pestaña dormida o salto: no cuenta
    suma += d; n++;
    if (n < 40) return;
    const media = suma / n; suma = 0; n = 0;
    if (t < espera) return;
    let nuevo = pr;
    if (media > 0.021 && pr > prMin) nuevo = Math.max(prMin, pr * 0.82);
    else if (media < 0.0145 && pr < prMax) nuevo = Math.min(prMax, pr * 1.1);
    if (nuevo !== pr) { pr = nuevo; renderer.setPixelRatio(pr); u.uPR.value = pr; encuadre(); espera = t + 1.2; }
  }
  canal.cambio = -10;
  document.documentElement.classList.add('tv-on', 'tv-estudio', 'canal-fechas');
  return { u, estado, renderer, render, visible: () => true, encender: t => { canal.n = 4; canal.cambio = t; canal.vueltas = 0; canal.tv = 0; document.documentElement.classList.add('canal-fechas'); try { hv.currentTime = 0; } catch (e) {} } };
}

function etiquetaTextura(texto, w, h, o) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, w, h); }
  x.fillStyle = o.color; x.font = o.font; x.textAlign = 'center'; x.textBaseline = 'middle';
  if ('letterSpacing' in x) x.letterSpacing = (o.track || 0) + 'px';
  x.fillText(texto, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/* ================= Logo de polvo de luz ================= */

function logoDeLuz(tv) {
  const hero = document.querySelector('.hero');
  const logo = document.querySelector('.hero-logo');
  if (!hero || !logo) return null;
  let renderer, canvas;
  if (tv) renderer = tv.renderer;
  else {
    canvas = document.createElement('canvas');
    canvas.className = 'hero-particles';
    canvas.setAttribute('aria-hidden', 'true');
    hero.querySelector('.hero-shade').after(canvas);
    try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false }); }
    catch (e) { canvas.remove(); return null; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.autoClear = false;
  }
  const dpr = renderer.getPixelRatio();
  const scene = new THREE.Scene();
  const fov = 35;
  const cam = new THREE.PerspectiveCamera(fov, 1, 1, 6000);
  const u = {
    uTime: { value: 0 }, uIntro: { value: 0 }, uScatter: { value: 0 },
    uBox: { value: new THREE.Vector4() }, uMouse: { value: new THREE.Vector2(-9999, -9999) }, uMouseOn: { value: 0 },
    uPix: { value: 1.7 * dpr }, uDist: { value: 1000 },
    uA: { value: new THREE.Color(TEXT) }, uB: { value: new THREE.Color(SUN) }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `
      uniform float uTime, uIntro, uScatter, uPix, uDist, uMouseOn; uniform vec4 uBox; uniform vec2 uMouse;
      attribute vec2 aUv; attribute vec4 aRnd; varying float vA; varying float vC;
      void main(){
        vec3 target = vec3(uBox.x + aUv.x * uBox.z, uBox.y - aUv.y * uBox.w, 0.);
        vec3 start = vec3((aRnd.x - .5) * uBox.z * 3.5, (aRnd.y - .5) * uBox.w * 9., -1400. * aRnd.z - 300.);
        float t = clamp(uIntro * 1.7 - aRnd.w * .7, 0., 1.); t = 1. - pow(1. - t, 3.);
        vec3 p = mix(start, target, t);
        p.x += sin(uTime * 1.3 + aRnd.x * 40.) * 1.1;
        p.y += cos(uTime * 1.1 + aRnd.y * 40.) * 1.1;
        vec2 d = p.xy - uMouse; float dl = length(d); float r = 110.;
        float f = max(0., r - dl) / r;
        p.xy += normalize(d + .0001) * f * f * 70. * uMouseOn;
        p.z += f * 120. * uMouseOn;
        vec3 dir = normalize(vec3(aRnd.x - .5, aRnd.y - .5, aRnd.z * .9 + .35));
        p += dir * uScatter * (700. + aRnd.w * 1100.);
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uPix * (.8 + aRnd.z * 1.4) * (uDist / -mv.z);
        vA = t * (1. - smoothstep(.0, .45, uScatter));
        vC = step(.86, fract(aRnd.y * 7.31 + aRnd.x * 3.7));
      }`,
    fragmentShader: `
      uniform vec3 uA, uB; varying float vA; varying float vC;
      void main(){
        float d = length(gl_PointCoord - .5);
        float a = smoothstep(.5, .0, d);
        gl_FragColor = vec4(mix(uA, uB, vC) * a, a * vA);
      }`
  });
  const geo = new THREE.BufferGeometry();
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);

  const img = new Image();
  img.src = 'assets/logo-hd.png';
  let listo = false;
  img.decode().then(() => {
    const W = 420, H = Math.round(W * img.height / img.width);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data;
    const uv = [], rnd = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (d[(j * W + i) * 4 + 3] > 120 && Math.random() < 0.55) {
        uv.push((i + Math.random()) / W, (j + Math.random()) / H);
        rnd.push(Math.random(), Math.random(), Math.random(), Math.random());
      }
    }
    geo.setAttribute('aUv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('aRnd', new THREE.Float32BufferAttribute(rnd, 4));
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(uv.length / 2 * 3), 3));
    medir();
    listo = true;
    document.documentElement.classList.add('gl-logo');
  }).catch(() => {});

  function medir() {
    const w = hero.clientWidth, h = hero.clientHeight;
    if (!tv) renderer.setSize(w, h, false);
    cam.aspect = w / h;
    const dist = (h / 2) / Math.tan(THREE.MathUtils.degToRad(fov / 2));
    cam.position.set(0, 0, dist); cam.updateProjectionMatrix();
    u.uDist.value = dist;
    const hr = hero.getBoundingClientRect(), lr = logo.getBoundingClientRect();
    u.uBox.value.set(lr.left - hr.left - w / 2, h / 2 - (lr.top - hr.top), lr.width, lr.height);
  }
  addEventListener('resize', () => { if (listo) medir(); });
  ScrollTrigger.addEventListener('refresh', () => { if (listo) medir(); });

  hero.addEventListener('pointermove', e => {
    const hr = hero.getBoundingClientRect();
    gsap.to(u.uMouse.value, { x: e.clientX - hr.left - hr.width / 2, y: hr.height / 2 - (e.clientY - hr.top), duration: 0.35, ease: 'power2.out' });
    gsap.to(u.uMouseOn, { value: 1, duration: 0.4 });
  });
  hero.addEventListener('pointerleave', () => gsap.to(u.uMouseOn, { value: 0, duration: 0.8 }));

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  gsap.ticker.add(t => {
    if (!visible || document.hidden) return;
    if (tv) tv.render(t);
    else renderer.clear();
    if (listo && u.uScatter.value < 0.5) {
      u.uTime.value = t;
      if (tv) renderer.clearDepth();
      renderer.render(scene, cam);
    }
  });
  return { u };
}

function portadaScroll(tv, p) {
  const hero = document.querySelector('.hero');
  const hv = document.getElementById('heroVideo');
  if (tv) {
    // la portada se queda fija mientras la cámara entra al televisor
    const tl = gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: '+=130%', pin: true, scrub: true, anticipatePin: 1,
      onUpdate: s => { tv.estado.p = s.progress; if (p) p.u.uScatter.value = Math.min(1, s.progress * 1.6); } } });
    tl.to('.hero-dates', { autoAlpha: 0, x: 60, ease: 'none', duration: 0.35 }, 0.05)
      .to('.hero-id', { autoAlpha: 0, y: -30, ease: 'none', duration: 0.3 }, 0.05)
      .to('.hero-shade', { autoAlpha: 0, ease: 'none', duration: 0.4 }, 0.2)
      .to({}, { duration: 0.65 });
  } else {
    gsap.set(hv, { '--hb': 0 });
    ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom top', scrub: true, onUpdate: s => {
      hv.style.setProperty('--hz', (1 + s.progress * 0.16).toFixed(4));
      if (introLista) hv.style.setProperty('--hb', (1 - s.progress * 0.5).toFixed(3));
      if (p) p.u.uScatter.value = s.progress;
    } });
  }
}

/* ================= Booking: casete VHS ================= */

function caraCasete(logoImg) {
  // Cara frontal de un casete de audio, dibujada a escala (100 × 63,8 mm)
  const W = 2048, H = Math.round(2048 * 63.8 / 100), k = W / 100;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const mm = v => v * k;
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect(mm(X), mm(Y), mm(w), mm(h), mm(r)); };
  // cuerpo negro con textura moleteada
  rr(0, 0, 100, 63.8, 1.8); x.fillStyle = '#0e0e10'; x.fill();
  x.save(); rr(0, 0, 100, 63.8, 1.8); x.clip();
  x.strokeStyle = 'rgba(255,255,255,.035)'; x.lineWidth = 2;
  for (let i = -H; i < W; i += 9) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.stroke(); x.beginPath(); x.moveTo(i + H, 0); x.lineTo(i, H); x.stroke(); }
  const ruido = x.getImageData(0, 0, W, H), d = ruido.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 10; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(ruido, 0, 0);
  x.restore();
  // marco interior en relieve
  rr(2.6, 2.6, 94.8, 46, 1.2); x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 3; x.stroke();
  rr(2.9, 2.9, 94.2, 45.4, 1.1); x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 2; x.stroke();
  // etiqueta
  rr(7.5, 6.2, 85, 38.5, 1.4); x.fillStyle = '#ebe4d3'; x.fill();
  const gl = x.createLinearGradient(0, mm(6), 0, mm(45)); gl.addColorStop(0, 'rgba(255,255,255,.18)'); gl.addColorStop(1, 'rgba(0,0,0,.08)');
  x.fillStyle = gl; x.fill();
  // casilla de cara A
  rr(10, 8.6, 6, 6.4, .5); x.fillStyle = '#1a1a1c'; x.fill();
  x.fillStyle = '#ebe4d3'; x.font = `700 ${mm(5.2)}px Inter,Arial,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('A', mm(13), mm(12)); x.textAlign = 'left';
  // renglones y texto escrito a mano
  x.strokeStyle = '#2a2a2c'; x.lineWidth = 2.2;
  [11.6, 15.6, 19.6].forEach(y => { x.beginPath(); x.moveTo(mm(19), mm(y)); x.lineTo(mm(89.5), mm(y)); x.stroke(); });
  x.fillStyle = '#23315e'; x.textBaseline = 'alphabetic';
  x.font = `italic 500 ${mm(3.6)}px "Cormorant SC","Cormorant Garamond",Georgia,serif`;
  x.save(); x.translate(mm(21), mm(11.1)); x.rotate(-0.012); x.fillText('Nos vemos en la pista', 0, 0); x.restore();
  x.save(); x.translate(mm(21), mm(15.1)); x.rotate(0.006); x.fillText('Booking · hello@ramimusic.co', 0, 0); x.restore();
  x.save(); x.translate(mm(21), mm(19.1)); x.rotate(-0.006); x.fillText('Manizales · Colombia', 0, 0); x.restore();
  // franja naranja y roja
  x.fillStyle = '#e8834a'; x.fillRect(mm(7.5), mm(22.4), mm(85), mm(2.1));
  x.fillStyle = '#c2412f'; x.fillRect(mm(7.5), mm(24.5), mm(85), mm(.7));
  // textos técnicos
  x.fillStyle = '#2a2a2c'; x.font = `500 ${mm(1.9)}px Inter,Arial,sans-serif`;
  x.fillText('Normal Bias', mm(10), mm(30)); x.fillText('EQ·120µs', mm(10), mm(32.6));
  x.fillText('Noise', mm(78.5), mm(28.6)); x.fillText('Reduction', mm(78.5), mm(31));
  x.lineWidth = 2; x.strokeStyle = '#2a2a2c';
  x.strokeRect(mm(78.5), mm(32), mm(1.8), mm(1.8)); x.fillText('IN', mm(81), mm(33.7));
  x.strokeRect(mm(78.5), mm(34.6), mm(1.8), mm(1.8)); x.fillText('OUT', mm(81), mm(36.3));
  // ventana de los carretes
  rr(25, 26.6, 50, 11.4, 1.6); x.fillStyle = '#0c0c0e'; x.fill();
  rr(25, 26.6, 50, 11.4, 1.6); x.strokeStyle = '#3a3a3e'; x.lineWidth = 3; x.stroke();
  [33.8, 66.2].forEach(cx => {
    x.beginPath(); x.arc(mm(cx), mm(32.3), mm(4.7), 0, Math.PI * 2); x.fillStyle = '#050506'; x.fill();
    x.strokeStyle = '#2b2b2e'; x.lineWidth = 3; x.stroke();
  });
  // visor central con la cinta
  rr(42, 28.2, 16, 8.2, .6); x.fillStyle = '#1b130c'; x.fill();
  const gc = x.createLinearGradient(mm(42), 0, mm(58), 0); gc.addColorStop(0, '#3b2414'); gc.addColorStop(.55, '#5a3820'); gc.addColorStop(.56, '#d8d2c4'); gc.addColorStop(1, '#ece6d8');
  rr(43, 29, 14, 6.6, .4); x.fillStyle = gc; x.fill();
  rr(42, 28.2, 16, 8.2, .6); x.fillStyle = 'rgba(255,255,255,.07)'; x.fill();
  // logo de RAMI como título, en negro
  if (logoImg && logoImg.naturalWidth) {
    const lh = mm(4.6), lw = lh * logoImg.naturalWidth / logoImg.naturalHeight;
    const t = document.createElement('canvas'); t.width = Math.ceil(lw); t.height = Math.ceil(lh);
    const tx = t.getContext('2d'); tx.drawImage(logoImg, 0, 0, lw, lh); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = '#1a1a1c'; tx.fillRect(0, 0, lw, lh);
    x.drawImage(t, (W - lw) / 2, mm(39.2));
  }
  // zona inferior trapezoidal con los agujeros
  x.beginPath(); x.moveTo(mm(17), mm(63.8)); x.lineTo(mm(21.5), mm(49.2)); x.lineTo(mm(78.5), mm(49.2)); x.lineTo(mm(83), mm(63.8)); x.closePath();
  x.fillStyle = '#141417'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 3; x.stroke();
  x.fillStyle = '#060607';
  [[27.5, 57.2, 3.2, 3.2, .4], [67.3, 57.2, 3.2, 3.2, .4]].forEach(([X, Y, w, h, r]) => { rr(X, Y, w, h, r); x.fill(); });
  [37.5, 62.5].forEach(cx => { x.beginPath(); x.arc(mm(cx), mm(58.8), mm(1.7), 0, Math.PI * 2); x.fill(); });
  rr(45.2, 58.6, 9.6, 3.6, .5); x.fill();
  // tornillos
  const tornillo = (X, Y) => {
    const g = x.createRadialGradient(mm(X - .4), mm(Y - .4), 1, mm(X), mm(Y), mm(1.5));
    g.addColorStop(0, '#d8d8d8'); g.addColorStop(.6, '#8a8a8e'); g.addColorStop(1, '#3a3a3e');
    x.beginPath(); x.arc(mm(X), mm(Y), mm(1.45), 0, Math.PI * 2); x.fillStyle = g; x.fill();
    x.strokeStyle = '#2a2a2e'; x.lineWidth = 3; x.beginPath(); x.moveTo(mm(X - .9), mm(Y)); x.lineTo(mm(X + .9), mm(Y)); x.moveTo(mm(X), mm(Y - .9)); x.lineTo(mm(X), mm(Y + .9)); x.stroke();
  };
  [[3.6, 3.6], [96.4, 3.6], [3.6, 60.2], [96.4, 60.2], [50, 53.2]].forEach(p => tornillo(...p));
  return c;
}

function rueda() {
  // carrete blanco con dientes, como en los casetes de verdad
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), m = S / 2;
  const g = x.createRadialGradient(m - 20, m - 20, 10, m, m, m);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#cfcbc2');
  x.beginPath(); x.arc(m, m, m - 4, 0, Math.PI * 2); x.fillStyle = g; x.fill();
  x.globalCompositeOperation = 'destination-out';
  x.beginPath(); x.arc(m, m, m * .56, 0, Math.PI * 2); x.fill();
  x.globalCompositeOperation = 'source-over';
  x.fillStyle = '#e9e5dc';
  for (let i = 0; i < 6; i++) { x.save(); x.translate(m, m); x.rotate(i * Math.PI / 3); x.fillRect(-11, -m * .58, 22, 34); x.restore(); }
  x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 3; x.beginPath(); x.arc(m, m, m - 5, 0, Math.PI * 2); x.stroke();
  return c;
}

function mapasCasete(cara) {
  // relieve y rugosidad de la cara del casete (mismas medidas que la textura de color)
  const W = cara.width, H = cara.height, k = W / 100, mm = v => v * k;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
  const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(mm(X), mm(Y), mm(w), mm(h), mm(r)); };
  // relieve
  const [b, x] = mk();
  x.fillStyle = '#808080'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#9a9a9a'; x.lineWidth = 3;
  for (let i = -H; i < W; i += 10) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.stroke(); x.beginPath(); x.moveTo(i + H, 0); x.lineTo(i, H); x.stroke(); }
  x.lineWidth = 6; x.strokeStyle = '#c8c8c8'; rr(x, 2.6, 2.6, 94.8, 46, 1.2); x.stroke();
  x.beginPath(); x.moveTo(mm(17), mm(63.8)); x.lineTo(mm(21.5), mm(49.2)); x.lineTo(mm(78.5), mm(49.2)); x.lineTo(mm(83), mm(63.8)); x.closePath();
  x.fillStyle = '#a4a4a4'; x.fill();
  // la etiqueta es papel: plana, con fibra fina y un borde que sobresale
  rr(x, 7.5, 6.2, 85, 38.5, 1.4); x.fillStyle = '#b4b4b4'; x.fill();
  const img = x.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 16; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(img, 0, 0);
  [[3.6, 3.6], [96.4, 3.6], [3.6, 60.2], [96.4, 60.2], [50, 53.2]].forEach(([X, Y]) => {
    const g = x.createRadialGradient(mm(X), mm(Y), 0, mm(X), mm(Y), mm(1.5)); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#909090');
    x.beginPath(); x.arc(mm(X), mm(Y), mm(1.45), 0, 7); x.fillStyle = g; x.fill();
    x.strokeStyle = '#404040'; x.lineWidth = 5; x.beginPath(); x.moveTo(mm(X - .9), mm(Y)); x.lineTo(mm(X + .9), mm(Y)); x.moveTo(mm(X), mm(Y - .9)); x.lineTo(mm(X), mm(Y + .9)); x.stroke();
  });
  // rugosidad: plástico satinado, papel mate, tornillos brillantes
  const [r, y] = mk();
  y.fillStyle = '#6a6a6a'; y.fillRect(0, 0, W, H);
  y.beginPath(); y.moveTo(mm(17), mm(63.8)); y.lineTo(mm(21.5), mm(49.2)); y.lineTo(mm(78.5), mm(49.2)); y.lineTo(mm(83), mm(63.8)); y.closePath(); y.fillStyle = '#585858'; y.fill();
  rr(y, 7.5, 6.2, 85, 38.5, 1.4); y.fillStyle = '#e2e2e2'; y.fill();
  [[3.6, 3.6], [96.4, 3.6], [3.6, 60.2], [96.4, 60.2], [50, 53.2]].forEach(([X, Y]) => { y.beginPath(); y.arc(mm(X), mm(Y), mm(1.45), 0, 7); y.fillStyle = '#303030'; y.fill(); });
  const ri = y.getImageData(0, 0, W, H), rd = ri.data;
  for (let i = 0; i < rd.length; i += 4) { const n = (Math.random() - .5) * 22; rd[i] += n; rd[i + 1] += n; rd[i + 2] += n; }
  y.putImageData(ri, 0, 0);
  // metalicidad: solo los tornillos
  const [m, z] = mk();
  z.fillStyle = '#000'; z.fillRect(0, 0, W, H);
  [[3.6, 3.6], [96.4, 3.6], [3.6, 60.2], [96.4, 60.2], [50, 53.2]].forEach(([X, Y]) => { z.beginPath(); z.arc(mm(X), mm(Y), mm(1.45), 0, 7); z.fillStyle = '#fff'; z.fill(); });
  return { bump: b, rough: r, metal: m };
}

function fondoVentana() {
  // el interior hundido detrás de la ventana: plástico oscuro, agujeros de los carretes y la cinta
  const W = 1024, H = Math.round(1024 * 11.4 / 50), k = W / 50, mm = v => v * k;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#060607'); g.addColorStop(1, '#141416');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // cinta enrollada vista a través del plástico
  [8.8, 41.2].forEach((cx, i) => {
    const rad = i ? 4.4 : 6.2;
    const t = x.createRadialGradient(mm(cx), mm(5.7), mm(2), mm(cx), mm(5.7), mm(rad));
    t.addColorStop(0, '#2a1a0f'); t.addColorStop(.85, '#4a2d18'); t.addColorStop(1, '#2a1a0f');
    x.beginPath(); x.arc(mm(cx), mm(5.7), mm(rad), 0, 7); x.fillStyle = t; x.fill();
    x.strokeStyle = 'rgba(255,220,180,.06)'; x.lineWidth = 1;
    for (let q = 2.5; q < rad; q += .18) { x.beginPath(); x.arc(mm(cx), mm(5.7), mm(q), 0, 7); x.stroke(); }
  });
  // visor central
  x.fillStyle = 'rgba(236,230,216,.9)'; x.beginPath(); x.roundRect(mm(26), mm(2.6), mm(6), mm(6.2), mm(.3)); x.fill();
  return c;
}

function casete() {
  const foot = document.getElementById('booking');
  if (!foot) return;
  const wrap = document.createElement('div');
  wrap.className = 'tape';
  wrap.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  wrap.appendChild(canvas);
  foot.querySelector('.wrap').prepend(wrap);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); }
  catch (e) { wrap.remove(); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  const cam = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
  const g = new THREE.Group(); scene.add(g);
  const CW = 4.6, CH = 4.6 * 63.8 / 100, CD = 0.5, u = CW / 100, FD = 0.06;
  const mmX = v => -CW / 2 + v * u, mmY = v => CH / 2 - v * u;
  const plastico = new THREE.MeshPhysicalMaterial({ color: 0x101013, roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  // cuerpo detrás de la cara
  const cuerpo = new THREE.Mesh(new RoundedBoxGeometry(CW, CH, CD - FD, 6, 0.07), plastico);
  cuerpo.position.z = -FD / 2; cuerpo.castShadow = true; g.add(cuerpo);
  // cara frontal con la ventana recortada (geometría con hueco real)
  const rect = (s, X, Y, w, h, r) => { s.moveTo(X + r, Y); s.lineTo(X + w - r, Y); s.quadraticCurveTo(X + w, Y, X + w, Y + r); s.lineTo(X + w, Y + h - r); s.quadraticCurveTo(X + w, Y + h, X + w - r, Y + h); s.lineTo(X + r, Y + h); s.quadraticCurveTo(X, Y + h, X, Y + h - r); s.lineTo(X, Y + r); s.quadraticCurveTo(X, Y, X + r, Y); };
  const cara = new THREE.Shape(); rect(cara, -CW / 2, -CH / 2, CW, CH, 0.07);
  const hueco = new THREE.Path(); rect(hueco, mmX(25), mmY(38), 50 * u, 11.4 * u, 1.6 * u); cara.holes.push(hueco);
  const geo = new THREE.ExtrudeGeometry(cara, { depth: FD - 0.012, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 3, curveSegments: 24 });
  const caraMat = new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 1, clearcoat: 0.25, clearcoatRoughness: 0.4, bumpScale: 1.2 });
  const frente = new THREE.Mesh(geo, [caraMat, plastico]);
  frente.position.z = CD / 2 - FD; frente.castShadow = true; g.add(frente);
  const ajustar = t => { t.repeat.set(1 / CW, 1 / CH); t.offset.set(0.5, 0.5); t.anisotropy = 8; return t; };
  const pintar = img => {
    const col = caraCasete(img), mp = mapasCasete(col);
    const t = ajustar(new THREE.CanvasTexture(col)); t.colorSpace = THREE.SRGBColorSpace;
    caraMat.map = t;
    caraMat.bumpMap = ajustar(new THREE.CanvasTexture(mp.bump));
    caraMat.roughnessMap = ajustar(new THREE.CanvasTexture(mp.rough));
    caraMat.metalnessMap = ajustar(new THREE.CanvasTexture(mp.metal));
    caraMat.needsUpdate = true;
  };
  const logo = new Image(); logo.onload = () => pintar(logo); logo.onerror = () => pintar(null); logo.src = 'assets/logo-hd.png';
  pintar(null);
  // interior hundido de la ventana
  const ft = new THREE.CanvasTexture(fondoVentana()); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(50 * u, 11.4 * u), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.55 }));
  fondo.position.set(0, mmY(32.3), CD / 2 - FD + 0.002); g.add(fondo);
  // carretes que giran, un poco por delante del fondo
  const rt = new THREE.CanvasTexture(rueda()); rt.colorSpace = THREE.SRGBColorSpace; rt.anisotropy = 8;
  const carretes = [33.8, 66.2].map(cx => {
    const r = new THREE.Mesh(new THREE.CircleGeometry(4.1 * u, 48), new THREE.MeshStandardMaterial({ map: rt, transparent: true, roughness: 0.55 }));
    r.position.set(mmX(cx), mmY(32.3), CD / 2 - FD + 0.012); g.add(r); return r;
  });
  // vidrio de la ventana a ras de la cara, con reflejo
  const vidrio = new THREE.Mesh(new THREE.PlaneGeometry(50 * u, 11.4 * u), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false }));
  vidrio.position.set(0, mmY(32.3), CD / 2 - 0.004); vidrio.renderOrder = 2; g.add(vidrio);
  // sombra suave sobre una superficie invisible
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.45 }));
  piso.rotation.x = -Math.PI / 2; piso.position.y = -CH / 2 - 0.55; piso.receiveShadow = true; scene.add(piso);
  // luces: principal cálida, relleno frío, contraluz dorado y un brillo que barre el plástico
  const key = new THREE.SpotLight(0xffe9cf, 90, 30, 0.55, 0.6, 1.6); key.position.set(3.2, 5.5, 5.5); key.target = g;
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 8; key.shadow.bias = -0.0005; scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfd3ff, 0.35); fill.position.set(-5, 0.5, 4); scene.add(fill);
  const rim = new THREE.SpotLight(0xc9a13b, 70, 20, 0.6, 0.5, 1.3); rim.position.set(-4.5, 2.5, -3); rim.target = g; scene.add(rim);
  const barrido = new THREE.PointLight(0xffffff, 6, 8, 2); scene.add(barrido);

  const est = { rx: 0.62, ry: -1.0, mx: 0, my: 0, giro: 0 };
  const medir = () => { const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h;
    const z = cam.aspect < 1.4 ? 7 * 1.4 / cam.aspect : 7; cam.position.set(0, 0.9, z); cam.lookAt(0, -0.1, 0); cam.updateProjectionMatrix(); };
  medir(); addEventListener('resize', medir);
  gsap.to(est, { rx: -0.22, ry: 0.36, ease: 'none', scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom 40%', scrub: 1 } });
  foot.addEventListener('pointermove', e => gsap.to(est, { mx: (e.clientX / innerWidth - 0.5), my: (e.clientY / innerHeight - 0.5), duration: 1 }));
  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(wrap);
  gsap.ticker.add((t, dt) => {
    if (!visible || document.hidden) return;
    est.giro += (0.6 + Math.abs(velocidad) * 0.35) * dt / 1000 * (velocidad < 0 ? -1 : 1) * 2.2;
    carretes.forEach(r => r.rotation.z = -est.giro);
    g.rotation.x = est.rx + est.my * 0.25 + Math.sin(t * 0.8) * 0.02;
    g.rotation.y = est.ry + est.mx * 0.5;
    g.position.y = Math.sin(t * 1.1) * 0.05;
    barrido.position.set(Math.sin(t * 0.45) * 3.5, 1.4, 2.6);
    renderer.render(scene, cam);
  });
  wrap.style.cursor = 'pointer';
  wrap.addEventListener('click', () => { location.href = 'mailto:hello@ramimusic.co'; });
}

/* ================= Cursor ================= */

function cursor() {
  const c = document.createElement('div');
  c.className = 'cursor';
  c.innerHTML = '<span>PLAY</span>';
  document.body.appendChild(c);
  const xTo = gsap.quickTo(c, 'x', { duration: 0.35, ease: 'power3' }), yTo = gsap.quickTo(c, 'y', { duration: 0.35, ease: 'power3' });
  addEventListener('pointermove', e => { c.classList.add('on'); xTo(e.clientX); yTo(e.clientY); });
  document.addEventListener('pointerleave', () => c.classList.remove('on'));
  document.addEventListener('pointerover', e => {
    const play = e.target.closest('.chap, .set-stage');
    const big = play || e.target.closest('a, button, .tile, .strip figure, .tape');
    c.classList.toggle('big', !!big);
    c.classList.toggle('play', !!play && !(e.target.closest('a,button')));
  });
  document.querySelectorAll('.socials a, .epk-b, .hd-mail').forEach(b => {
    const bx = gsap.quickTo(b, 'x', { duration: 0.6, ease: 'elastic.out(1,.45)' }), by = gsap.quickTo(b, 'y', { duration: 0.6, ease: 'elastic.out(1,.45)' });
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); bx((e.clientX - r.left - r.width / 2) * 0.3); by((e.clientY - r.top - r.height / 2) * 0.3); });
    b.addEventListener('pointerleave', () => { bx(0); by(0); });
  });
}

// arranca al final, cuando todo el módulo ya está definido
if (!reduce && window.gsap && window.ScrollTrigger && window.Lenis) init();
