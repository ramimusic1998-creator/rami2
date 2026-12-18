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
  if (tv) tl.to(tv.u.uOn, { value: 1, duration: 1.4, ease: 'power2.out' }, 0).from(tv.estado, { abrir: 0, duration: 2.6, ease: 'expo.out' }, 0);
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
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { canvas.remove(); return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x050506, 9, 22);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.25;
  const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 60);

  // --- el televisor ---
  const tvG = new THREE.Group();
  scene.add(tvG);
  const plastico = new THREE.MeshStandardMaterial({ color: 0x17171a, roughness: 0.48, metalness: 0.15 });
  const plastico2 = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.7, metalness: 0.1 });
  const cuerpo = new THREE.Mesh(new RoundedBoxGeometry(3.5, 2.75, 2.3, 8, 0.22), plastico);
  tvG.add(cuerpo);
  const atras = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.9, 1.2, 6, 0.25), plastico);
  atras.position.z = -1.5; tvG.add(atras);
  // bisel de la pantalla
  const SX = -0.38, SY = 0.08, SW = 2.5, SH = 1.875, FZ = 1.15;
  const bisel = new THREE.Mesh(new RoundedBoxGeometry(SW + 0.22, SH + 0.22, 0.12, 6, 0.06), plastico2);
  bisel.position.set(SX, SY, FZ); tvG.add(bisel);
  // pantalla curva con shader de tubo
  const vtex = new THREE.VideoTexture(hv);
  vtex.colorSpace = THREE.SRGBColorSpace;
  const u = {
    uTex: { value: vtex }, uTime: { value: 0 }, uOn: { value: 0 }, uFill: { value: 0 },
    uVid: { value: new THREE.Vector2(9, 16) }, uScr: { value: new THREE.Vector2(SW, SH) }
  };
  const pantallaMat = new THREE.ShaderMaterial({
    uniforms: u, toneMapped: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; float r = dot(p.xy / vec2(${(SW / 2).toFixed(2)}, ${(SH / 2).toFixed(2)}), p.xy / vec2(${(SW / 2).toFixed(2)}, ${(SH / 2).toFixed(2)}));
      p.z += (1. - r * .5) * .07; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `precision highp float; varying vec2 vUv; uniform sampler2D uTex; uniform float uTime, uOn, uFill; uniform vec2 uVid, uScr;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 uv = vUv * 2. - 1.;
        uv *= 1. + dot(uv, uv) * .06 * (1. - uFill);           // curvatura del tubo
        vec2 q = uv * .5 + .5;
        if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) { gl_FragColor = vec4(0.,0.,0.,1.); return; }
        float sa = uScr.x / uScr.y, va = uVid.x / uVid.y;         // recorte tipo cover
        vec2 t = q; if (va < sa) { t.y = (q.y - .5) * va / sa + .5; } else { t.x = (q.x - .5) * sa / va + .5; }
        float wob = sin(t.y * 220. + uTime * 8.) * .0007 + (h(vec2(floor(t.y * 240.), floor(uTime * 24.))) - .5) * .0016;
        float ab = .0025 + .002 * (1. - uFill);
        vec3 c;
        c.r = texture2D(uTex, t + vec2(wob + ab, 0.)).r;
        c.g = texture2D(uTex, t + vec2(wob, 0.)).g;
        c.b = texture2D(uTex, t + vec2(wob - ab, 0.)).b;
        float scan = .82 + .18 * sin(q.y * ${Math.round(SH * 220)}. * 3.1416);
        c *= mix(scan, 1., uFill * .6);
        float roll = smoothstep(.0, .06, abs(fract(q.y - uTime * .07) - .5) - .44);
        c *= .93 + .07 * roll;
        c += (h(q * 640. + uTime) - .5) * .06;
        float vig = smoothstep(1.35, .45, length(uv * vec2(.9, 1.)));
        c *= mix(vig, 1., uFill);
        c *= uOn; c += vec3(.02, .025, .03) * (1. - uOn) * h(q * 900. + uTime);
        gl_FragColor = vec4(c * 1.08, 1.);
      }`
  });
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH, 48, 36), pantallaMat);
  pantalla.position.set(SX, SY, FZ + 0.065); tvG.add(pantalla);
  // vidrio con reflejo
  const vidrio = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.05, metalness: 0, clearcoat: 1, envMapIntensity: 2 }));
  vidrio.position.set(SX, SY, FZ + 0.15); tvG.add(vidrio);
  // panel derecho: perillas, rejilla y marca
  const px = 1.32;
  const perilla = new THREE.CylinderGeometry(0.17, 0.19, 0.14, 32);
  const metal = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.3, metalness: 0.8 });
  [0.62, 0.12].forEach(y => { const k = new THREE.Mesh(perilla, metal); k.rotation.x = Math.PI / 2; k.position.set(px, y, FZ + 0.06); tvG.add(k);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.02), new THREE.MeshBasicMaterial({ color: SUN })); m.position.set(px, y + 0.08, FZ + 0.14); tvG.add(m); });
  for (let i = 0; i < 7; i++) { const g = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.03), plastico2); g.position.set(px, -0.3 - i * 0.075, FZ + 0.01); tvG.add(g); }
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 16), new THREE.MeshBasicMaterial({ color: 0xff3b2f }));
  led.position.set(px + 0.18, -0.98, FZ + 0.03); tvG.add(led);
  const marca = etiquetaTextura('RAMI', 512, 128, { bg: null, color: SUN, font: '800 78px "Monument Extended","Archivo",sans-serif', track: 6 });
  const marcaM = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.155), new THREE.MeshBasicMaterial({ map: marca, transparent: true, toneMapped: false }));
  marcaM.position.set(SX, SY - SH / 2 - 0.28, FZ + 0.012); marcaM.visible = false; tvG.add(marcaM);
  // patas
  [-1.2, 1.2].forEach(x => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 1.4), plastico2); p.position.set(x, -1.43, 0); tvG.add(p); });

  // --- cuarto: piso y luces ---
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.7, metalness: 0.05 }));
  piso.rotation.x = -Math.PI / 2; piso.position.y = -1.49; scene.add(piso);
  const brillo = new THREE.PointLight(0xd9b25a, 7, 9, 1.6); brillo.position.set(SX, SY, FZ + 1.6); tvG.add(brillo);
  const borde = new THREE.SpotLight(0xc9a13b, 70, 18, 0.5, 0.6, 1.4); borde.position.set(5, 4, -3); borde.target = cuerpo; scene.add(borde);
  const relleno = new THREE.DirectionalLight(0x8fa0c0, 0.35); relleno.position.set(-4, 3, 5); scene.add(relleno);
  // polvo flotando en la luz
  const NP = 500, pp = new Float32Array(NP * 3);
  for (let i = 0; i < NP; i++) { pp[i * 3] = (Math.random() - 0.5) * 12; pp[i * 3 + 1] = (Math.random() - 0.5) * 6; pp[i * 3 + 2] = Math.random() * 8 - 2; }
  const polvoG = new THREE.BufferGeometry(); polvoG.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const polvo = new THREE.Points(polvoG, new THREE.PointsMaterial({ color: 0xd9b25a, size: 0.018, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(polvo);

  // --- cámara: encuadre y viaje hacia la pantalla ---
  const estado = { p: 0, abrir: 1, mx: 0, my: 0 };
  const objetivo = new THREE.Vector3();
  const inicio = new THREE.Vector3(), fin = new THREE.Vector3();
  const pScreen = new THREE.Vector3(SX, SY, FZ + 0.1);
  function encuadre() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    const tanv = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const d = (2.75 / 0.5) / (2 * tanv);                         // el tv ocupa ~50% del alto
    const visW = 2 * d * tanv * cam.aspect;
    const xOff = (0.5 - 0.47) * visW;                             // centrado al 47% del ancho
    inicio.set(xOff, -0.4, d);
    const dFill = (SH / 0.98) / (2 * tanv);                       // la pantalla llena el alto
    fin.set(SX, SY, FZ + 0.1 + Math.max(dFill, (SW / 0.98) / (2 * tanv * cam.aspect)) * 0.98);
  }
  encuadre();
  addEventListener('resize', encuadre);
  hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect();
    gsap.to(estado, { mx: (e.clientX - r.left) / r.width - 0.5, my: (e.clientY - r.top) / r.height - 0.5, duration: 1.2, ease: 'power2.out' }); });

  const ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  function pose() {
    const p = ease(Math.min(1, estado.p * 1.05));
    const a = estado.abrir;
    cam.position.lerpVectors(inicio, fin, p);
    cam.position.z += (1 - a) * 3;                               // la intro arranca más lejos
    cam.position.y += (1 - a) * 0.8;
    objetivo.set(inicio.x * (1 - p) + SX * p, -0.5 * (1 - p) + SY * p, pScreen.z * p);
    cam.lookAt(objetivo);
    tvG.rotation.y = (estado.mx * 0.28 - 0.12) * (1 - p) + (1 - a) * -0.5;
    tvG.rotation.x = (estado.my * 0.08) * (1 - p);
    u.uFill.value = THREE.MathUtils.smoothstep(estado.p, 0.6, 1);
  }

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  const render = (t) => {
    u.uTime.value = t;
    polvo.rotation.y = t * 0.01;
    pose();
    renderer.clear();
    renderer.render(scene, cam);
  };
  document.documentElement.classList.add('tv-on');
  return { u, estado, renderer, render, visible: () => visible };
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
