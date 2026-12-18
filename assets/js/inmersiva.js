// RAMI — capa inmersiva. Concepto: "la película de RAMI".
// La web es una película: arranca con el líder de cuenta regresiva, el logo se arma con polvo de luz
// (el haz del proyector) y se dispersa hacia la cámara al entrar; un timecode marca el minuto de la película.
// Todo es una capa encima del sitio: sin JS, sin WebGL o con "reducir movimiento", el sitio queda como estaba.
import * as THREE from 'three';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
if (!reduce && window.gsap && window.ScrollTrigger && window.Lenis) init();

function init() {
  const root = document.documentElement;
  root.classList.add('fx');
  gsap.registerPlugin(ScrollTrigger, SplitText);

  /* ---------- 1. Scroll suave + GSAP en un solo reloj ---------- */
  const lenis = new Lenis({ lerp: 0.1, autoRaf: false });
  window.lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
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

  /* ---------- 2. Portada: logo de polvo de luz ---------- */
  const particulas = logoDeLuz();

  /* ---------- 3. Líder de película (mide la carga real) ---------- */
  lider(() => intro(particulas));

  /* ---------- 4. Portada al hacer scroll: la cámara entra ---------- */
  const hero = document.querySelector('.hero');
  const hv = document.getElementById('heroVideo');
  gsap.set(hv, { '--hb': 0 });
  ScrollTrigger.create({
    trigger: hero, start: 'top top', end: 'bottom top', scrub: true,
    onUpdate: s => {
      hv.style.setProperty('--hz', (1 + s.progress * 0.16).toFixed(4));
      if (introLista) hv.style.setProperty('--hb', (1 - s.progress * 0.5).toFixed(3));
      if (particulas) particulas.u.uScatter.value = s.progress;
    }
  });

  /* ---------- 5. Títulos con máscara ---------- */
  gsap.utils.toArray('.h-display').forEach(el => {
    gsap.fromTo(el, { clipPath: 'inset(0% 0% 100% 0%)', yPercent: 35 }, {
      clipPath: 'inset(0% 0% -20% 0%)', yPercent: 0, duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 90%' }
    });
  });
  const mail = document.querySelector('.foot-mail');
  if (mail) SplitText.create(mail, {
    type: 'chars', mask: 'chars', autoSplit: true,
    onSplit: s => gsap.from(s.chars, { yPercent: 110, duration: 1, ease: 'expo.out', stagger: { each: 0.025, from: 'center' }, scrollTrigger: { trigger: mail, start: 'top 90%' } })
  });

  /* ---------- 6. Marquesina de supports: acelera con el scroll ---------- */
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

  /* ---------- 7. En cabina: carrusel en 3D ---------- */
  const track = document.getElementById('cabTrack');
  if (track) {
    const chaps = [...track.querySelectorAll('.chap')];
    let pend = false;
    const curva = () => {
      pend = false;
      const tr = track.getBoundingClientRect(), cx = tr.left + tr.width / 2;
      chaps.forEach(c => {
        const r = c.getBoundingClientRect();
        const d = Math.max(-1.6, Math.min(1.6, (r.left + r.width / 2 - cx) / r.width));
        const a = Math.min(Math.abs(d), 1);
        c.style.transform = `translateZ(${-a * 140}px) rotateY(${-d * 24}deg)`;
        c.style.opacity = (1 - a * 0.45).toFixed(3);
      });
    };
    const pedir = () => { if (!pend) { pend = true; requestAnimationFrame(curva); } };
    track.addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', pedir);
    curva();
  }

  /* ---------- 8. Fotos: tira de película que avanza con el scroll (escritorio) ---------- */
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
        f.style.transform = `translateZ(${-Math.abs(d) * 120}px) rotateY(${-d * 18}deg)`;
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

  /* ---------- 9. Sellos: se encienden uno por uno ---------- */
  const sellos = gsap.utils.toArray('.labels span');
  if (sellos.length) ScrollTrigger.create({
    trigger: '.labels', start: 'top 85%', end: 'bottom 45%', scrub: true,
    onUpdate: s => { const n = Math.round(s.progress * sellos.length); sellos.forEach((e, i) => e.classList.toggle('lit', i < n)); }
  });

  /* ---------- 10. Noticias y EPK: entran en profundidad ---------- */
  gsap.utils.toArray('.news-card').forEach((c, i) => {
    c.classList.remove('reveal');
    gsap.from(c, { y: 80, rotateX: -12, transformPerspective: 900, transformOrigin: '50% 0%', autoAlpha: 0, duration: 1.2, ease: 'expo.out', delay: i * 0.08, scrollTrigger: { trigger: c, start: 'top 92%' } });
  });

  /* ---------- 11. Timecode ---------- */
  timecode();

  /* ---------- 12. Cursor y botones magnéticos ---------- */
  if (fino) cursor();

  addEventListener('load', () => ScrollTrigger.refresh());
}

let introLista = false;

function intro(p) {
  const hv = document.getElementById('heroVideo');
  const tl = gsap.timeline({ onComplete: () => { introLista = true; } });
  tl.to(hv, { '--hb': 1, duration: 2.2, ease: 'power2.inOut' }, 0);
  if (p) tl.to(p.u.uIntro, { value: 1, duration: 3.2, ease: 'power2.out' }, 0.2);
  else tl.from('.hero-logo', { autoAlpha: 0, y: 30, duration: 1.2, ease: 'expo.out' }, 0.3);
  tl.from('.hero-id .kicker, .hero-id p', { autoAlpha: 0, y: 16, duration: 1, ease: 'expo.out', stagger: 0.12 }, 0.6)
    .from('.hero-dates h2, .hero-dates .hd-row, .hero-dates .hd-tours', { autoAlpha: 0, x: 40, duration: 1.1, ease: 'expo.out', stagger: 0.08 }, 0.8)
    .from('nav', { autoAlpha: 0, y: -20, duration: 1, ease: 'expo.out' }, 1);
}

function lider(listo) {
  const el = document.createElement('div');
  el.className = 'leader';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="-110 -110 220 220">
      <line class="cross" x1="-110" y1="0" x2="110" y2="0"/><line class="cross" x1="0" y1="-110" x2="0" y2="110"/>
      <path class="sweep" d=""/><circle class="ring" r="100"/><circle class="ring" r="84"/>
      <text class="num" x="0" y="2">3</text></svg><div class="cap">RAMI · Reel 2026</div>`;
  document.body.appendChild(el);
  lenisStop(true);
  const sweep = el.querySelector('.sweep'), num = el.querySelector('.num');
  const arco = f => { const a = f * Math.PI * 2 - Math.PI / 2; const x = Math.cos(a) * 100, y = Math.sin(a) * 100;
    return f >= 0.999 ? 'M0,0 m-100,0 a100,100 0 1,0 200,0 a100,100 0 1,0 -200,0' : `M0,0 L0,-100 A100,100 0 ${f > 0.5 ? 1 : 0},1 ${x.toFixed(2)},${y.toFixed(2)} Z`; };
  // recursos que importan para la primera pantalla
  const hv = document.getElementById('heroVideo');
  const tareas = [
    document.fonts.ready,
    new Promise(r => (hv.readyState >= 3 ? r() : (hv.addEventListener('canplay', r, { once: true }), hv.addEventListener('error', r, { once: true })))),
    new Promise(r => { const i = document.querySelector('.hero-logo'); i.complete ? r() : (i.onload = i.onerror = r); })
  ];
  let hechas = 0;
  const estado = { carga: 0, reloj: 0 };
  tareas.forEach(t => t.then(() => { hechas++; gsap.to(estado, { carga: hechas / tareas.length, duration: 0.4 }); }));
  gsap.to(estado, { reloj: 1, duration: 1.5, ease: 'none' }); // la cuenta dura al menos 1,5 s
  let salir = false;
  const tick = () => {
    const f = Math.min(estado.carga, estado.reloj);
    const seg = Math.min(2, Math.floor(f * 3)); // 3, 2, 1
    num.textContent = String(3 - seg);
    sweep.setAttribute('d', arco((f * 3) % 1 || (f >= 1 ? 1 : 0)));
    if (f >= 1 && !salir) fin();
  };
  gsap.ticker.add(tick);
  const fin = () => {
    if (salir) return;
    salir = true;
    gsap.ticker.remove(tick);
    gsap.timeline({ onComplete: () => el.remove() })
      .to(el.querySelector('svg'), { scale: 0.85, autoAlpha: 0, duration: 0.5, ease: 'power2.in' })
      .add(() => { lenisStop(false); listo(); }, '-=.15')
      .to(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1, ease: 'expo.inOut' }, '-=.2');
  };
  setTimeout(() => { estado.carga = 1; estado.reloj = 1; }, 7000); // nadie espera más de 7 s
}

function lenisStop(on) { if (!window.lenis) return; on ? window.lenis.stop() : window.lenis.start(); }

function logoDeLuz() {
  const hero = document.querySelector('.hero');
  const logo = document.querySelector('.hero-logo');
  if (!hero || !logo) return null;
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-particles';
  canvas.setAttribute('aria-hidden', 'true');
  hero.querySelector('.hero-shade').after(canvas);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' }); }
  catch (e) { canvas.remove(); return null; }
  const dpr = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(dpr);
  const scene = new THREE.Scene();
  const fov = 35;
  const cam = new THREE.PerspectiveCamera(fov, 1, 1, 6000);
  const u = {
    uTime: { value: 0 }, uIntro: { value: 0 }, uScatter: { value: 0 },
    uBox: { value: new THREE.Vector4() }, uMouse: { value: new THREE.Vector2(-9999, -9999) }, uMouseOn: { value: 0 },
    uPix: { value: 1.7 * dpr }, uDist: { value: 1000 },
    uA: { value: new THREE.Color('#efebe3') }, uB: { value: new THREE.Color('#c9a13b') }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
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
  scene.add(pts);

  // muestrear el logo
  const img = new Image();
  img.src = 'assets/logo-hd.png';
  let listo = false;
  img.decode().then(() => {
    const W = 420, H = Math.round(W * img.height / img.width);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data;
    const uv = [], rnd = [];
    for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
      if (d[(j * W + i) * 4 + 3] > 120 && Math.random() < 0.55) {
        uv.push((i + Math.random()) / W, (j + Math.random()) / H);
        rnd.push(Math.random(), Math.random(), Math.random(), Math.random());
      }
    }
    geo.setAttribute('aUv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('aRnd', new THREE.Float32BufferAttribute(rnd, 4));
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(uv.length / 2 * 3), 3));
    pts.frustumCulled = false;
    medir();
    renderer.render(scene, cam);
    listo = true;
    document.documentElement.classList.add('gl-logo');
  }).catch(() => canvas.remove());

  function medir() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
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
    const mx = e.clientX - hr.left - hr.width / 2, my = hr.height / 2 - (e.clientY - hr.top);
    gsap.to(u.uMouse.value, { x: mx, y: my, duration: 0.35, ease: 'power2.out' });
    gsap.to(u.uMouseOn, { value: 1, duration: 0.4 });
  });
  hero.addEventListener('pointerleave', () => gsap.to(u.uMouseOn, { value: 0, duration: 0.8 }));

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  gsap.ticker.add(t => {
    if (!listo || !visible || document.hidden || u.uScatter.value >= 0.5) return;
    u.uTime.value = t;
    renderer.render(scene, cam);
  });
  return { u };
}

function timecode() {
  const tc = document.createElement('div');
  tc.className = 'timecode';
  tc.setAttribute('aria-hidden', 'true');
  tc.innerHTML = '<i></i><span class="t">00:00:00:00</span><b class="s">RAMI</b>';
  document.body.appendChild(tc);
  const t = tc.querySelector('.t'), s = tc.querySelector('.s');
  const LARGO = 8 * 60 * 24; // la página dura "8 minutos" de película, a 24 cuadros
  const pad = n => String(n).padStart(2, '0');
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: st => {
      const f = Math.round(st.progress * LARGO);
      t.textContent = `00:${pad(Math.floor(f / 1440))}:${pad(Math.floor(f / 24) % 60)}:${pad(f % 24)}`;
    }
  });
  const ids = ['about', 'cabina', 'news', 'sets', 'music', 'gallery', 'labels', 'epk', 'booking'];
  ids.forEach(id => {
    const el = document.getElementById(id); if (!el) return;
    ScrollTrigger.create({
      trigger: el, start: 'top 55%', end: 'bottom 55%',
      onToggle: st => {
        if (!st.isActive) return;
        const a = document.querySelector(`.nav-links a[href="#${id}"]`);
        s.textContent = (a ? a.textContent : id).trim();
      }
    });
  });
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom 55%', onToggle: st => { if (st.isActive) s.textContent = 'RAMI'; } });
}

function cursor() {
  const c = document.createElement('div');
  c.className = 'cursor';
  c.innerHTML = '<span>PLAY</span>';
  document.body.appendChild(c);
  const xTo = gsap.quickTo(c, 'x', { duration: 0.35, ease: 'power3' }), yTo = gsap.quickTo(c, 'y', { duration: 0.35, ease: 'power3' });
  addEventListener('pointermove', e => { c.classList.add('on'); xTo(e.clientX); yTo(e.clientY); });
  document.addEventListener('pointerleave', () => c.classList.remove('on'));
  const playSel = '.chap, .set-stage';
  const bigSel = 'a, button, .tile, .strip figure';
  document.addEventListener('pointerover', e => {
    const play = e.target.closest(playSel);
    const big = play || e.target.closest(bigSel);
    c.classList.toggle('big', !!big);
    c.classList.toggle('play', !!play && !(e.target.closest('a,button')));
  });
  document.querySelectorAll('.socials a, .epk-b, .hd-mail').forEach(b => {
    const bx = gsap.quickTo(b, 'x', { duration: 0.6, ease: 'elastic.out(1,.45)' }), by = gsap.quickTo(b, 'y', { duration: 0.6, ease: 'elastic.out(1,.45)' });
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); bx((e.clientX - r.left - r.width / 2) * 0.3); by((e.clientY - r.top - r.height / 2) * 0.3); });
    b.addEventListener('pointerleave', () => { bx(0); by(0); });
  });
}
