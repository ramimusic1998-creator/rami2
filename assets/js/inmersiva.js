// RAMI — capa inmersiva. Concepto: "Rebobinado al 98".
// La web es la cinta VHS de un rave de los 90: entra con "▶ PLAY", la portada es un televisor de tubo en 3D
// donde la cámara se mete en la pantalla, la interfaz es el visor de una camcorder (REC, contador, fecha del 98)
// y el booking es un casete con su etiqueta. Todo es una capa encima del sitio: sin JS, sin WebGL o con
// "reducir movimiento", el sitio queda como estaba.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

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
  const tv = escritorio ? televisor() : null;
  const particulas = logoDeLuz(tv);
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
  if (tv) tl.to(tv.u.uOn, { value: 1, duration: 1.4, ease: 'power2.out' }, 0.4).from(tv.estado, { abrir: 0, duration: 3, ease: 'expo.out' }, 0);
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
    <div class="osd mid"><span class="cnt">0:00:00:00</span><small>RAMI · REEL 1998—2026</small></div>
    <div class="osd bl">CH 03</div><div class="osd br">${fechaCamcorder()}</div><div class="bars"></div><div class="snow"></div>`;
  document.body.appendChild(el);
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

function televisor() {
  const hero = document.querySelector('.hero');
  const hv = document.getElementById('heroVideo');
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-particles';
  canvas.setAttribute('aria-hidden', 'true');
  hero.querySelector('.hero-shade').after(canvas);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { canvas.remove(); return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.45;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.autoClear = false;
  renderer.setClearColor(0x060505, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x060505, 12, 30);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.12;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 80);

  /* ---- texturas hechas a mano (sin descargar nada) ---- */
  const ruido = texRuido(256, 0.42, 0.62);
  const madera = texMadera();
  const pared = texPared();
  const rejilla = texRejilla();
  const lcd = texLCD();

  /* ---- materiales ---- */
  const plastico = new THREE.MeshStandardMaterial({ color: 0x1b1a1a, roughness: 0.68, metalness: 0.0, roughnessMap: ruido, bumpMap: ruido, bumpScale: 0.6 });
  const plasticoOsc = new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.7, bumpMap: ruido, bumpScale: 0.4 });
  const plata = new THREE.MeshStandardMaterial({ color: 0x9a978f, roughness: 0.35, metalness: 0.9 });

  /* ---- el televisor (CRT de los 90) ---- */
  const tvG = new THREE.Group();
  scene.add(tvG);
  const TW = 3.4, TH = 2.8, FD = 0.7;
  const frente = new THREE.Mesh(new RoundedBoxGeometry(TW, TH, FD, 8, 0.14), plastico);
  tvG.add(frente);
  // tubo trasero: caja que se estrecha hacia atrás
  const tuboG = new THREE.BoxGeometry(TW * 0.9, TH * 0.86, 2.0, 1, 1, 1);
  const pos = tuboG.attributes.position;
  for (let i = 0; i < pos.count; i++) if (pos.getZ(i) < 0) { pos.setX(i, pos.getX(i) * 0.58); pos.setY(i, pos.getY(i) * 0.62 + 0.08); }
  tuboG.computeVertexNormals();
  const tubo = new THREE.Mesh(tuboG, plastico);
  tubo.position.z = -FD / 2 - 1.0 + 0.05; tvG.add(tubo);
  // rejillas de ventilación en el tubo
  for (let i = 0; i < 9; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.03, 0.02), plasticoOsc); v.position.set(0, 1.0 - 0.0, -0.9 - i * 0.13); v.rotation.x = -0.38; tvG.add(v); }
  // pantalla
  const SW = 2.6, SH = 1.95, SY = 0.28, FZ = FD / 2;
  const marco = new THREE.Mesh(new RoundedBoxGeometry(SW + 0.26, SH + 0.26, 0.08, 6, 0.08), plasticoOsc);
  marco.position.set(0, SY, FZ - 0.02); tvG.add(marco);
  const vtex = new THREE.VideoTexture(hv);
  vtex.colorSpace = THREE.SRGBColorSpace;
  vtex.generateMipmaps = false;
  const u = {
    uTex: { value: vtex }, uTime: { value: 0 }, uOn: { value: 0 }, uFill: { value: 0 },
    uVid: { value: new THREE.Vector2(9, 16) }, uScr: { value: new THREE.Vector2(SW, SH) }
  };
  hv.addEventListener('loadedmetadata', () => { if (hv.videoWidth) u.uVid.value.set(hv.videoWidth, hv.videoHeight); });
  if (hv.videoWidth) u.uVid.value.set(hv.videoWidth, hv.videoHeight);
  const pantallaMat = new THREE.ShaderMaterial({
    uniforms: u, toneMapped: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; vec2 n = p.xy / vec2(${(SW / 2).toFixed(3)}, ${(SH / 2).toFixed(3)});
      p.z += (1. - dot(n, n) * .5) * .08; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `precision highp float; varying vec2 vUv; uniform sampler2D uTex; uniform float uTime, uOn, uFill; uniform vec2 uVid, uScr;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 tap(vec2 t, float wob, float ab){ return vec3(texture2D(uTex, t + vec2(wob + ab, 0.)).r, texture2D(uTex, t + vec2(wob, 0.)).g, texture2D(uTex, t + vec2(wob - ab, 0.)).b); }
      void main(){
        vec2 uv = vUv * 2. - 1.;
        uv *= 1. + dot(uv, uv) * .05;
        vec2 q = uv * .5 + .5;
        if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) { gl_FragColor = vec4(0.,0.,0.,1.); return; }
        float sa = uScr.x / uScr.y, va = uVid.x / uVid.y;
        // video completo (contain) en el centro
        vec2 c = q; float dentro = 1.;
        if (va < sa) { float w = va / sa; c.x = (q.x - .5) / w + .5; dentro = step(0., c.x) * step(c.x, 1.); }
        else { float hh = sa / va; c.y = (q.y - .5) / hh + .5; dentro = step(0., c.y) * step(c.y, 1.); }
        // fondo: el mismo video ampliado y desenfocado
        vec2 b = q; if (va < sa) { b.y = (q.y - .5) * va / sa + .5; } else { b.x = (q.x - .5) * sa / va + .5; }
        vec3 fondo = vec3(0.);
        for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; fondo += texture2D(uTex, b + vec2(cos(a), sin(a)) * .05).rgb; fondo += texture2D(uTex, b + vec2(cos(a + .39), sin(a + .39)) * .1).rgb; }
        fondo = fondo / 16. * .6;
        float wob = sin(c.y * 220. + uTime * 8.) * .0006 + (h(vec2(floor(q.y * 240.), floor(uTime * 24.))) - .5) * .0014;
        vec3 col = mix(fondo, tap(clamp(c, 0., 1.), wob, .0022), dentro);
        float borde = smoothstep(0., .012, min(c.x, 1. - c.x)) ; col *= mix(1., .9 + .1 * borde, dentro);
        float scan = .84 + .16 * sin(q.y * ${Math.round(SH * 200)}. * 3.1416);
        col *= scan;
        float roll = smoothstep(.0, .06, abs(fract(q.y - uTime * .07) - .5) - .44);
        col *= .94 + .06 * roll;
        col += (h(q * 640. + uTime) - .5) * .05;
        col *= smoothstep(1.4, .5, length(uv * vec2(.9, 1.)));
        col *= uOn; col += vec3(.02, .025, .03) * (1. - uOn) * h(q * 900. + uTime);
        gl_FragColor = vec4(col * 1.15, 1.);
      }`
  });
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH, 48, 36), pantallaMat);
  pantalla.position.set(0, SY, FZ + 0.02); tvG.add(pantalla);
  const vidrio = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH, 24, 18), new THREE.MeshPhysicalMaterial({ color: 0x000000, transparent: true, opacity: 0.16, roughness: 0.12, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.12, envMapIntensity: 3, depthWrite: false }));
  { const p2 = vidrio.geometry.attributes.position; for (let i = 0; i < p2.count; i++) { const nx = p2.getX(i) / (SW / 2), ny = p2.getY(i) / (SH / 2); p2.setZ(i, (1 - (nx * nx + ny * ny) * 0.5) * 0.08 + 0.012); } vidrio.geometry.computeVertexNormals(); }
  vidrio.position.copy(pantalla.position); tvG.add(vidrio);
  // franja inferior: parlante, botones, perillas, LED y placa
  const parlante = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.3), new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.9, bumpMap: rejilla, bumpScale: 3 }));
  parlante.position.set(-0.55, -1.08, FZ + 0.004); tvG.add(parlante);
  for (let i = 0; i < 5; i++) { const bt = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.07, 0.05, 2, 0.015), plasticoOsc); bt.position.set(0.62 + i * 0.2, -1.08, FZ + 0.015); tvG.add(bt); }
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.025, 16), new THREE.MeshBasicMaterial({ color: 0xff3b2f, toneMapped: false }));
  led.position.set(1.52, -1.08, FZ + 0.006); tvG.add(led);
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.09), new THREE.MeshStandardMaterial({ map: etiquetaTextura('RAMI', 512, 110, { bg: null, color: '#b9b4aa', font: '800 74px "Monument Extended","Archivo",sans-serif', track: 8 }), transparent: true, metalness: 0.8, roughness: 0.35 }));
  placa.position.set(0, SY - SH / 2 - 0.17, FZ + 0.004); tvG.add(placa);
  [-1.25, 1.25].forEach(x => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.9), plasticoOsc); p.position.set(x, -TH / 2 - 0.03, -0.1); tvG.add(p); });

  /* ---- VHS debajo del televisor ---- */
  const VH = 0.42, vY = -TH / 2 - 0.06 - VH / 2;
  const vhs = new THREE.Mesh(new RoundedBoxGeometry(3.3, VH, 2.2, 4, 0.04), plastico);
  vhs.position.set(0, vY, -0.25); scene.add(vhs);
  const bandeja = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.11), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.4 }));
  bandeja.position.set(-0.55, vY + 0.04, 0.851); scene.add(bandeja);
  const pantallita = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.13), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: lcd, emissiveIntensity: 2.2 }));
  pantallita.position.set(0.75, vY + 0.03, 0.851); scene.add(pantallita);
  for (let i = 0; i < 4; i++) { const bt = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.06, 0.04, 2, 0.012), plasticoOsc); bt.position.set(1.18 + i * 0.15, vY - 0.1, 0.86); scene.add(bt); }

  /* ---- mesa de madera ---- */
  const mesaY = vY - VH / 2;
  const tablaMat = new THREE.MeshStandardMaterial({ map: madera, roughness: 0.42, metalness: 0, bumpMap: madera, bumpScale: 0.8, envMapIntensity: 1.5 });
  const tabla = new THREE.Mesh(new RoundedBoxGeometry(9, 0.16, 3.6, 4, 0.04), tablaMat);
  tabla.position.set(0, mesaY - 0.08, 0); scene.add(tabla);
  const faldon = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.32, 3.3), new THREE.MeshStandardMaterial({ map: madera, roughness: 0.6, color: 0x8a7464 }));
  faldon.position.set(0, mesaY - 0.32, 0); scene.add(faldon);
  [[-4.1, 1.5], [4.1, 1.5], [-4.1, -1.5], [4.1, -1.5]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.22), new THREE.MeshStandardMaterial({ map: madera, roughness: 0.6, color: 0x8a7464 })); l.position.set(x, mesaY - 1.95, z); scene.add(l); });

  /* ---- casetes apilados ---- */
  const etiquetas = ['RAMI · SETS 98', 'NO SENSE', 'MIX · SIDE A'];
  etiquetas.forEach((t, i) => {
    const caja = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.26, 1.05, 2, 0.02), new THREE.MeshStandardMaterial({ color: i === 1 ? 0xe9e3d6 : 0x121212, roughness: 0.5, bumpMap: ruido, bumpScale: 0.3 }));
    caja.position.set(2.9 + i * 0.03, mesaY + 0.13 + i * 0.265, 0.55 - i * 0.04); caja.rotation.y = -0.25 + i * 0.12; scene.add(caja);
    const lomo = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.16), new THREE.MeshStandardMaterial({ map: etiquetaTextura(t, 512, 56, { bg: i === 1 ? '#c9a13b' : '#efebe3', color: '#151515', font: '600 30px "VT323","Inter",monospace', track: 4 }), roughness: 0.8 }));
    lomo.position.set(0, 0, 0.527); caja.add(lomo);
  });

  /* ---- lámpara de escritorio ---- */
  const lampara = new THREE.Group(); scene.add(lampara);
  const laton = new THREE.MeshStandardMaterial({ color: 0xa8833f, roughness: 0.3, metalness: 1.0 });
  const pantallaL = new THREE.MeshStandardMaterial({ color: 0x173326, roughness: 0.35, metalness: 0.5, side: THREE.DoubleSide });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.12, 48), laton); base.position.y = mesaY + 0.06; lampara.add(base);
  const vara = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 16), laton); vara.position.y = mesaY + 1.4; lampara.add(vara);
  const cabeza = new THREE.Group(); cabeza.position.set(0.15, mesaY + 2.75, 0); cabeza.rotation.z = 1.0; cabeza.rotation.x = -0.12; lampara.add(cabeza);
  const brazo = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 16), laton); brazo.position.y = 0.38; cabeza.add(brazo);
  const pantallaLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.58, 0.72, 48, 1, true), pantallaL); pantallaLamp.position.y = -0.2; cabeza.add(pantallaLamp);
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 32), laton); tapa.position.y = 0.16; cabeza.add(tapa);
  const bombillo = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd7a0).multiplyScalar(6), toneMapped: true }));
  bombillo.position.y = -0.38; cabeza.add(bombillo);
  lampara.position.set(-3.7, 0, 0.5);
  scene.updateMatrixWorld(true);
  const pBomb = new THREE.Vector3(); bombillo.getWorldPosition(pBomb);
  const foco = new THREE.SpotLight(0xffb978, 170, 0, 0.85, 0.6, 2);
  foco.position.copy(pBomb);
  foco.target.position.set(0.4, mesaY + 0.9, 0.9); scene.add(foco.target);
  foco.castShadow = true; foco.shadow.mapSize.set(1024, 1024); foco.shadow.bias = -0.0004; foco.shadow.normalBias = 0.02; foco.shadow.radius = 6; foco.shadow.camera.near = 0.2;
  scene.add(foco);
  const halo = new THREE.PointLight(0xffb978, 6, 5, 2); halo.position.copy(pBomb); scene.add(halo);

  /* ---- cuarto ---- */
  const muro = new THREE.Mesh(new THREE.PlaneGeometry(40, 18), new THREE.MeshStandardMaterial({ map: pared, roughness: 0.95, bumpMap: pared, bumpScale: 1.2 }));
  muro.position.set(0, mesaY + 3, -3.2); scene.add(muro);
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 0.8 }));
  suelo.rotation.x = -Math.PI / 2; suelo.position.y = mesaY - 3.75; scene.add(suelo);
  // la pantalla ilumina la mesa y el frente
  const brilloTV = new THREE.PointLight(0xb9c6ff, 1.6, 9, 1.2); brilloTV.position.set(0, mesaY + 0.6, 2.6); scene.add(brilloTV);
  scene.add(new THREE.HemisphereLight(0x3a3b44, 0x1a120c, 0.7));
  // polvo en el haz de la lámpara
  const NP = 380, pp = new Float32Array(NP * 3);
  for (let i = 0; i < NP; i++) { const t = Math.random(); pp[i * 3] = pBomb.x + t * 2.6 + (Math.random() - .5) * 1.4 * t; pp[i * 3 + 1] = pBomb.y - t * 1.9 + (Math.random() - .5) * 1.2 * t; pp[i * 3 + 2] = pBomb.z + 0.3 + (Math.random() - .5) * 1.6 * t; }
  const polvoG = new THREE.BufferGeometry(); polvoG.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const polvo = new THREE.Points(polvoG, new THREE.PointsMaterial({ color: 0xffd9a8, size: 0.014, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(polvo);

  scene.traverse(o => { if (o.isMesh && o !== pantalla && o !== vidrio && o !== bombillo && o !== muro && o !== suelo) { o.castShadow = true; o.receiveShadow = true; } });
  muro.receiveShadow = true; suelo.receiveShadow = true; pantallaLamp.castShadow = true;

  /* ---- brillo de luz (bloom) ---- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.6, 0.95);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---- cámara: encuadre y viaje hacia la pantalla ---- */
  const estado = { p: 0, abrir: 1, mx: 0, my: 0 };
  const objetivo = new THREE.Vector3();
  const inicio = new THREE.Vector3(), fin = new THREE.Vector3(), mira = new THREE.Vector3();
  function encuadre() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    const tanv = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const d = (TH / 0.42) / (2 * tanv);
    const visW = 2 * d * tanv * cam.aspect;
    const xOff = (0.5 - 0.47) * visW;
    inicio.set(xOff, 0.9, d);
    mira.set(xOff, -0.45, 0);
    const dFill = Math.max(SH / 0.98 / (2 * tanv), SW / 0.98 / (2 * tanv * cam.aspect));
    fin.set(0, SY, FZ + 0.1 + dFill * 0.98);
  }
  encuadre();
  addEventListener('resize', encuadre);
  hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect();
    gsap.to(estado, { mx: (e.clientX - r.left) / r.width - 0.5, my: (e.clientY - r.top) / r.height - 0.5, duration: 1.4, ease: 'power2.out' }); });

  const ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  function pose() {
    const p = ease(Math.min(1, estado.p * 1.05));
    const a = estado.abrir;
    cam.position.lerpVectors(inicio, fin, p);
    cam.position.x += estado.mx * 0.9 * (1 - p) + (1 - a) * -1.5;
    cam.position.y += -estado.my * 0.4 * (1 - p) + (1 - a) * 0.6;
    cam.position.z += (1 - a) * 3;
    objetivo.set(mira.x * (1 - p), mira.y * (1 - p) + SY * p, FZ * p);
    cam.lookAt(objetivo);
  }

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  const render = (t) => {
    u.uTime.value = t;
    polvo.rotation.y = Math.sin(t * 0.1) * 0.02;
    pantallita.material.emissiveIntensity = Math.floor(t) % 2 ? 2.2 : 0.15;
    halo.intensity = 3 + Math.sin(t * 9) * 0.04;
    pose();
    renderer.clear();
    composer.render();
  };
  document.documentElement.classList.add('tv-on');
  return { u, estado, renderer, render, visible: () => visible };
}

function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function aTex(c, rep = 1, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function texRuido(n, a, b) {
  const [c, x] = lienzo(n, n); const d = x.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = (a + Math.random() * (b - a)) * 255; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
  x.putImageData(d, 0, 0); return aTex(c, 6, false);
}
function texMadera() {
  const [c, x] = lienzo(2048, 512);
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#4a2c1a'); g.addColorStop(.5, '#5a3520'); g.addColorStop(1, '#43271a');
  x.fillStyle = g; x.fillRect(0, 0, 2048, 512);
  for (let i = 0; i < 340; i++) {
    const y = Math.random() * 512, r = Math.random();
    x.strokeStyle = r < .75 ? `rgba(28,14,6,${.08 + Math.random() * .3})` : `rgba(140,90,52,${.06 + Math.random() * .16})`;
    x.lineWidth = .5 + Math.random() * 2.6; x.beginPath();
    const f1 = .002 + Math.random() * .003, ph = Math.random() * 9;
    for (let X = 0; X <= 2048; X += 12) { const Y = y + Math.sin(X * f1 + ph) * 9 + Math.sin(X * .02 + i) * 1.2; X ? x.lineTo(X, Y) : x.moveTo(X, Y); }
    x.stroke();
  }
  for (let i = 0; i < 5; i++) { const cx = Math.random() * 2048, cy = Math.random() * 512; const rg = x.createRadialGradient(cx, cy, 2, cx, cy, 26 + Math.random() * 20); rg.addColorStop(0, 'rgba(25,12,5,.55)'); rg.addColorStop(1, 'rgba(25,12,5,0)'); x.fillStyle = rg; x.beginPath(); x.ellipse(cx, cy, 60, 14, 0, 0, 7); x.fill(); }
  const t = aTex(c, 1); t.repeat.set(1, 1); return t;
}
function texPared() {
  const [c, x] = lienzo(1024, 1024);
  x.fillStyle = '#211c18'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 1600; i++) { const r = 4 + Math.random() * 40, v = Math.random() < .5 ? 0 : 255; x.fillStyle = `rgba(${v},${v},${v},${Math.random() * .035})`; x.beginPath(); x.arc(Math.random() * 1024, Math.random() * 1024, r, 0, 7); x.fill(); }
  const d = x.getImageData(0, 0, 1024, 1024); for (let i = 0; i < d.data.length; i += 4) { const n = (Math.random() - .5) * 14; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } x.putImageData(d, 0, 0);
  return aTex(c, 4);
}
function texRejilla() {
  const [c, x] = lienzo(512, 96); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#000';
  for (let j = 0; j < 12; j++) for (let i = 0; i < 64; i++) { x.beginPath(); x.arc(4 + i * 8 + (j % 2) * 4, 4 + j * 8, 2.2, 0, 7); x.fill(); }
  const t = aTex(c, 1, false); return t;
}
function texLCD() {
  const [c, x] = lienzo(256, 64); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 64);
  x.fillStyle = '#62ff9a'; x.font = '52px VT323, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('12:00', 128, 34);
  return aTex(c, 1);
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
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  cam.position.set(0, 0, 9);
  const g = new THREE.Group(); scene.add(g);
  const negro = new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.42, metalness: 0.1 });
  const cuerpo = new THREE.Mesh(new RoundedBoxGeometry(4.6, 2.6, 0.62, 6, 0.08), negro);
  g.add(cuerpo);
  // etiqueta
  const lc = document.createElement('canvas'); lc.width = 1024; lc.height = 300;
  const x = lc.getContext('2d');
  x.fillStyle = '#efebe3'; x.fillRect(0, 0, 1024, 300);
  x.fillStyle = SUN; x.fillRect(0, 0, 1024, 54);
  x.fillStyle = '#0a0a0b'; x.font = '600 26px Inter,sans-serif'; if ('letterSpacing' in x) x.letterSpacing = '6px';
  x.fillText('SP · T-120 · VHS', 34, 37);
  x.textAlign = 'right'; x.fillText('1998 — 2027', 990, 37); x.textAlign = 'left';
  x.font = '800 92px "Monument Extended","Archivo",sans-serif'; if ('letterSpacing' in x) x.letterSpacing = '2px';
  x.fillText('RAMI', 34, 160);
  x.font = '500 30px Inter,sans-serif'; if ('letterSpacing' in x) x.letterSpacing = '5px';
  x.fillStyle = '#5f5c56'; x.fillText('BOOKING & PRENSA · HELLO@RAMIMUSIC.CO', 36, 240);
  x.strokeStyle = 'rgba(10,10,11,.18)'; x.lineWidth = 2; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(470, 112 + i * 28); x.lineTo(990, 112 + i * 28); x.stroke(); }
  x.font = 'italic 400 40px "Cormorant SC",serif'; x.fillStyle = '#8a6d25'; if ('letterSpacing' in x) x.letterSpacing = '0px'; x.fillText('nos vemos en la pista', 480, 150);
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 4;
  const etiqueta = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 1.14), new THREE.MeshStandardMaterial({ map: lt, roughness: 0.8 }));
  etiqueta.position.set(0, 0.55, 0.312); g.add(etiqueta);
  // ventana con los carretes
  const ventana = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.78), new THREE.MeshPhysicalMaterial({ color: 0x1a1a1c, transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1 }));
  ventana.position.set(0, -0.55, 0.316); g.add(ventana);
  const hueco = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.78), new THREE.MeshBasicMaterial({ color: 0x050506 }));
  hueco.position.set(0, -0.55, 0.302); g.add(hueco);
  const carretes = [];
  [-0.72, 0.72].forEach((cx, i) => {
    const r = new THREE.Group();
    const cinta = new THREE.Mesh(new THREE.CylinderGeometry(i ? 0.26 : 0.36, i ? 0.26 : 0.36, 0.05, 48), new THREE.MeshStandardMaterial({ color: 0x2b1d12, roughness: 0.35, metalness: 0.3 }));
    cinta.rotation.x = Math.PI / 2; r.add(cinta);
    const eje = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 6), new THREE.MeshStandardMaterial({ color: 0xe9e5dc, roughness: 0.5 }));
    eje.rotation.x = Math.PI / 2; eje.position.z = 0.01; r.add(eje);
    for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.07), new THREE.MeshStandardMaterial({ color: 0x0a0a0b })); s.position.set(Math.cos(k * Math.PI / 3) * 0.08, Math.sin(k * Math.PI / 3) * 0.08, 0.02); s.rotation.z = k * Math.PI / 3; r.add(s); }
    r.position.set(cx, -0.55, 0.31); g.add(r); carretes.push(r);
  });
  [-1.95, 1.95].forEach(sx => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 20), negro); t.rotation.x = Math.PI / 2; t.position.set(sx, -1.05, 0.32); g.add(t); });
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 4, 6); scene.add(key);
  const rim = new THREE.SpotLight(0xc9a13b, 60, 20, 0.6, 0.5, 1.3); rim.position.set(-5, 2, -2); rim.target = cuerpo; scene.add(rim);

  const est = { rx: 0.5, ry: -0.9, mx: 0, my: 0, giro: 0 };
  const medir = () => { const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h;
    cam.position.z = cam.aspect < 1.4 ? 9 * 1.4 / cam.aspect : 9; cam.updateProjectionMatrix(); };
  medir(); addEventListener('resize', medir);
  gsap.to(est, { rx: -0.08, ry: 0.18, ease: 'none', scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom 40%', scrub: 1 } });
  foot.addEventListener('pointermove', e => gsap.to(est, { mx: (e.clientX / innerWidth - 0.5), my: (e.clientY / innerHeight - 0.5), duration: 1 }));
  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(wrap);
  gsap.ticker.add((t, dt) => {
    if (!visible || document.hidden) return;
    est.giro += (0.6 + Math.abs(velocidad) * 0.35) * dt / 1000 * (velocidad < 0 ? -1 : 1) * 2.2;
    carretes.forEach(r => r.rotation.z = -est.giro);
    g.rotation.x = est.rx + est.my * 0.25 + Math.sin(t * 0.8) * 0.02;
    g.rotation.y = est.ry + est.mx * 0.5;
    g.position.y = Math.sin(t * 1.1) * 0.06;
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
