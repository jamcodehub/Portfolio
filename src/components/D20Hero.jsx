import { createTimeline, onScroll, animate, stagger } from 'animejs';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { categories, projects } from '../data/projects';

// ─────────────────────────────────────────────────────────────
// Scroll hero: a d20 rolls through your categories as you scroll,
// lands on a 20, then the whole hero fades away to reveal the
// portfolio page underneath.
//
// anime.js drives a plain state object (synced to scroll with
// onScroll); the three.js render loop copies that state onto the die.
// ─────────────────────────────────────────────────────────────

const PURPLE = '#8B5CF6';
const PURPLE_LIGHT = '#A78BFA';
const PURPLE_DARK = '#7C3AED';

// ── Number atlas: 20 faces in a 5 x 4 grid ───────────────────
const COLS = 5, ROWS = 4, CELL = 256;
function buildAtlas() {
  const c = document.createElement('canvas');
  c.width = COLS * CELL;
  c.height = ROWS * CELL;
  const g = c.getContext('2d');
  for (let i = 0; i < 20; i++) {
    const n = i + 1;
    const x = (i % COLS) * CELL, y = Math.floor(i / COLS) * CELL;
    const grd = g.createLinearGradient(x, y, x + CELL, y + CELL);
    grd.addColorStop(0, n === 20 ? PURPLE_LIGHT : PURPLE);
    grd.addColorStop(1, n === 20 ? PURPLE : PURPLE_DARK);
    g.fillStyle = grd;
    g.fillRect(x, y, CELL, CELL);

    const cx = x + CELL / 2, cy = y + CELL * 0.58;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 ${n >= 10 ? 74 : 86}px "Space Mono", ui-monospace, monospace`;
    g.shadowColor = n === 20 ? 'rgba(255,255,255,.9)' : 'rgba(46,16,101,.35)';
    g.shadowBlur = n === 20 ? 22 : 6;
    g.fillStyle = '#ffffff';
    g.fillText(String(n), cx, cy);
    if (n === 6 || n === 9) { g.shadowBlur = 0; g.fillRect(cx - 20, cy + 40, 40, 6); }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ── d20 geometry: per-face UVs, opposite faces sum to 21 ─────
function buildD20() {
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const pos = geo.attributes.position;
  const faces = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let f = 0; f < 20; f++) {
    a.fromBufferAttribute(pos, f * 3);
    b.fromBufferAttribute(pos, f * 3 + 1);
    c.fromBufferAttribute(pos, f * 3 + 2);
    const centroid = a.clone().add(b).add(c).divideScalar(3);
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if (normal.dot(centroid) < 0) normal.negate();
    faces.push({ a: a.clone(), centroid, normal });
  }
  const nums = new Array(20).fill(0);
  let next = 1;
  for (let f = 0; f < 20; f++) {
    if (nums[f]) continue;
    let opp = -1, best = 1;
    for (let g = 0; g < 20; g++) {
      const d = faces[f].normal.dot(faces[g].normal);
      if (d < best) { best = d; opp = g; }
    }
    nums[f] = next;
    nums[opp] = 21 - next;
    next++;
  }
  const tri = [[0.5, 0.94], [0.06, 0.18], [0.94, 0.18]];
  const uv = new Float32Array(120);
  for (let f = 0; f < 20; f++) {
    const i = nums[f] - 1, col = i % COLS, row = Math.floor(i / COLS);
    for (let v = 0; v < 3; v++) {
      uv[(f * 3 + v) * 2] = (col + tri[v][0]) / COLS;
      uv[(f * 3 + v) * 2 + 1] = (ROWS - row - 1 + tri[v][1]) / ROWS;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));

  // Orientation that shows the 20 face to the camera, upright, slightly tilted.
  const f20 = faces[nums.indexOf(20)];
  const N = f20.normal.clone();
  const Up = f20.a.clone().sub(f20.centroid).normalize();
  const R = Up.clone().cross(N).normalize();
  const qFace = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, Up, N)).invert();
  const qTilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.16, 0.24, 0));
  const e = new THREE.Euler().setFromQuaternion(qTilt.multiply(qFace), 'XYZ');
  return { geo, final: { x: e.x, y: e.y, z: e.z } };
}

function softDot(color) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, color);
  grd.addColorStop(1, 'rgba(139,92,246,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// Die positions per chapter, worked out from what the camera can see
// so the die never sits on top of the text.
function layout(mobile, aspect, chapters) {
  const halfW = Math.tan(THREE.MathUtils.degToRad(17.5)) * 7 * aspect;
  if (mobile) {
    const m = THREE.MathUtils.clamp(halfW * 0.6, 0.5, 0.85);
    return { stops: Array(chapters).fill([0, 0.95, m]), land: [0, 0.4, m * 1.15] };
  }
  const x = THREE.MathUtils.clamp(halfW * 0.55, 1.5, 3.0);
  const s = THREE.MathUtils.clamp(halfW * 0.36, 0.8, 1.15);
  // chapter 0 die on the right, then alternate
  const stops = Array.from({ length: chapters }, (_, i) => [i % 2 === 0 ? x : -x, 0, s]);
  return { stops, land: [0, 0, s * 1.2] };
}

export default function D20Hero() {
  const trackRef = useRef(null);
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const [disabled] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [failed, setFailed] = useState(false);
  // Coming back from a project page: jump past the hero to the portfolio.
  const [skip] = useState(() => {
    const s = sessionStorage.getItem('skipHero') === '1';
    sessionStorage.removeItem('skipHero');
    return s;
  });

  useLayoutEffect(() => {
    if (skip && trackRef.current) window.scrollTo(0, trackRef.current.offsetHeight);
  }, [skip]);

  // Your content: name, tagline, then one chapter per category.
  const chapters = categories.map(c => ({
    label: c.label,
    items: projects[c.key].map(p => p.name),
  }));

  useEffect(() => {
    if (disabled) return;
    let renderer, tl, raf = 0, disposed = false;
    const cleanups = [];

    (async () => {
      await Promise.race([
        document.fonts.load('700 80px "Space Mono"'),
        new Promise(r => setTimeout(r, 1500)),
      ]);
      if (disposed) return;

      const canvas = canvasRef.current;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      } catch {
        setFailed(true);
        return;
      }
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.6;

      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      camera.position.z = 7;

      const key = new THREE.DirectionalLight('#ffffff', 2.2);
      key.position.set(-3, 4, 5);
      const rim = new THREE.DirectionalLight(PURPLE_LIGHT, 1.4);
      rim.position.set(4, -2, -3);
      scene.add(key, rim, new THREE.AmbientLight('#ffffff', 0.5));

      const float = new THREE.Group();   // idle wobble + mouse tilt
      const holder = new THREE.Group();  // position / scale from the timeline
      scene.add(float);
      float.add(holder);

      const { geo, final } = buildD20();
      const atlas = buildAtlas();
      const mat = new THREE.MeshPhysicalMaterial({
        map: atlas, roughness: 0.3, metalness: 0.05,
        clearcoat: 1, clearcoatRoughness: 0.12, flatShading: true,
        emissive: new THREE.Color('#ffffff'), emissiveMap: atlas, emissiveIntensity: 0,
      });
      const die = new THREE.Mesh(geo, mat);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 }),
      );
      edges.scale.setScalar(1.002);
      die.add(edges);
      holder.add(die);

      // Soft purple shadow-glow behind the die
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: softDot('rgba(139,92,246,.35)'), transparent: true, depthWrite: false,
      }));
      glow.scale.setScalar(5);
      glow.position.z = -1.2;
      holder.add(glow);

      // Rings that appear when it lands on 20
      const ringMat = () => new THREE.MeshBasicMaterial({ color: PURPLE, transparent: true, opacity: 0, depthWrite: false });
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.008, 8, 200), ringMat());
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.005, 8, 200), ringMat());
      ringA.rotation.x = 1.32;
      ringB.rotation.set(1.18, 0.3, 0);
      holder.add(ringA, ringB);

      // Floating purple specks
      const COUNT = 500;
      const p = new Float32Array(COUNT * 3);
      for (let i = 0; i < COUNT; i++) {
        const r = 3 + Math.random() * 8, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
        p.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th) * 0.7, r * Math.cos(ph) - 4], i * 3);
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(p, 3));
      const specks = new THREE.Points(pGeo, new THREE.PointsMaterial({
        size: 0.05, map: softDot('rgba(139,92,246,1)'), transparent: true, opacity: 0.45, depthWrite: false,
      }));
      scene.add(specks);

      // ── State that anime.js animates ──
      const S = {
        rx: 0.3, ry: -0.55, rz: 0.2,
        x: 0, y: 0, scale: 1,
        camZ: 7, emissive: 0, rings: 0, ringScale: 0.6, spin: 0, intro: 0,
      };

      const resize = () => {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();

      const mobileQuery = matchMedia('(max-width: 768px)');
      const total = chapters.length + 1; // name chapter + categories

      function build() {
        const L = layout(mobileQuery.matches, camera.aspect, total);
        [S.x, S.y, S.scale] = L.stops[0];
        const spins = Math.PI * 2;
        const t = createTimeline({
          defaults: { ease: 'linear' },
          autoplay: onScroll({
            target: trackRef.current,
            enter: 'top top',
            leave: 'top bottom', // viewport top meets track bottom = your header reaches the top
            sync: 0.35,
          }),
        });

        // Tumble, landing exactly on the 20 (whole extra turns keep the end orientation).
        t.add(S, {
          rx: [S.rx, final.x + spins * 3],
          ry: [S.ry, final.y + spins * 4],
          rz: [S.rz, final.z + spins * 2],
          duration: 860, ease: 'inOut(2)',
        }, 0);
        t.add(S, { camZ: [7, 6.4], duration: 860 }, 0);
        t.add(S, { spin: [0, 1], duration: 1000 }, 0);

        // Chapter 0 (your name) out
        t.add('.d20-chapter[data-ch="0"]', { opacity: [1, 0], translateY: [0, -50], duration: 40 }, 130);

        // One chapter per category
        for (let i = 1; i < total; i++) {
          const start = 170 + (i - 1) * 160;
          const [x, y, s] = L.stops[i];
          t.add(S, { x, y, scale: s, duration: 60, ease: 'inOutSine' }, start);
          t.add(`.d20-chapter[data-ch="${i}"]`, { opacity: [0, 1], translateY: [50, 0], duration: 40 }, start + 30);
          t.add(`.d20-chapter[data-ch="${i}"]`, { opacity: [1, 0], translateY: [0, -50], duration: 30 }, start + 130);
        }

        // Land on 20 in the centre
        const [lx, ly, ls] = L.land;
        t.add(S, { x: lx, y: ly, scale: ls, duration: 60, ease: 'inOutSine' }, 800);
        t.add(S, { emissive: [0, 0.18], rings: [0, 0.7], ringScale: [0.6, 1], duration: 40 }, 840);

        // Fade the whole hero away to reveal the portfolio page
        t.add(overlayRef.current, { opacity: [1, 0], duration: 120 }, 880);
        t.add('.d20-scroll-cue', { opacity: [1, 0], duration: 30 }, 0);
        t.add({ duration: 1 }, 1000);
        return t;
      }
      tl = build();

      const rebuild = () => { tl.revert(); resize(); tl = build(); };
      let lastW = innerWidth, rT;
      const onResize = () => {
        if (innerWidth === lastW) return;
        lastW = innerWidth;
        clearTimeout(rT);
        rT = setTimeout(rebuild, 200);
      };
      addEventListener('resize', onResize);
      mobileQuery.addEventListener('change', rebuild);
      cleanups.push(() => {
        removeEventListener('resize', onResize);
        mobileQuery.removeEventListener('change', rebuild);
        clearTimeout(rT);
      });

      // Intro: die pops in, name and tagline rise up
      animate(S, { intro: [0, 1], duration: 1400, delay: 200, ease: 'outElastic(1, .6)' });
      animate('.d20-chapter[data-ch="0"] > *', {
        opacity: [0, 1], translateY: [30, 0], duration: 800, delay: stagger(120, { start: 300 }), ease: 'outQuart',
      });

      const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
      const onMove = (e) => { mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1; };
      addEventListener('pointermove', onMove, { passive: true });
      cleanups.push(() => removeEventListener('pointermove', onMove));

      const clock = new THREE.Timer();
      const loop = (now) => {
        raf = requestAnimationFrame(loop);
        const overlay = overlayRef.current;
        if (!overlay) return;
        const faded = parseFloat(getComputedStyle(overlay).opacity) < 0.01;
        overlay.style.visibility = faded ? 'hidden' : 'visible';
        if (faded) return; // nothing to draw once the page is showing

        clock.update(now);
        const t = clock.getElapsed();
        const calm = 1 - 0.85 * THREE.MathUtils.smoothstep(tl.progress, 0.78, 0.86);
        mouse.x += (mouse.tx - mouse.x) * 0.06;
        mouse.y += (mouse.ty - mouse.y) * 0.06;

        float.rotation.x = (mouse.y * 0.28 + Math.sin(t * 0.6) * 0.1) * calm;
        float.rotation.y = (mouse.x * 0.4 + Math.sin(t * 0.45) * 0.16) * calm;
        float.position.y = Math.sin(t * 1.1) * 0.08;
        float.scale.setScalar(S.intro);

        die.rotation.set(S.rx, S.ry, S.rz);
        holder.position.set(S.x, S.y, 0);
        holder.scale.setScalar(S.scale);
        camera.position.z = S.camZ;
        mat.emissiveIntensity = S.emissive;
        ringA.material.opacity = S.rings;
        ringB.material.opacity = S.rings * 0.6;
        ringA.scale.setScalar(S.ringScale);
        ringB.scale.setScalar(S.ringScale);
        ringA.rotation.z = t * 0.35;
        ringB.rotation.z = -t * 0.22;
        specks.rotation.y = S.spin * 1.2;
        specks.position.y = Math.sin(t * 0.2) * 0.15;

        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(loop);

      cleanups.push(() => {
        pmrem.dispose();
        geo.dispose();
        atlas.dispose();
        mat.dispose();
      });
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (tl) tl.revert();
      cleanups.forEach(fn => fn());
      if (renderer) renderer.dispose();
    };
  }, [disabled]);

  if (disabled || failed) return null;

  return (
    <section className="d20-track" ref={trackRef}>
    <div className="d20-overlay" ref={overlayRef} aria-hidden="true" style={skip ? { opacity: 0, visibility: 'hidden' } : undefined}>
      <canvas ref={canvasRef} className="d20-canvas" />

      <div className="d20-chapter d20-intro side-left" data-ch="0">
        <h1>James</h1>
        <p>Digital Creator &amp; Tech Enthusiast</p>
      </div>

      {chapters.map((ch, i) => (
        <div key={ch.label} className={`d20-chapter ${i % 2 === 0 ? 'side-right' : 'side-left'}`} data-ch={i + 1}>
          <h2>{ch.label}</h2>
          <ul>{ch.items.map(name => <li key={name}>{name}</li>)}</ul>
        </div>
      ))}

      <div className="d20-scroll-cue">Scroll</div>
    </div>
    </section>
  );
}
