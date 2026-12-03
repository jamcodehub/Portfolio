import { createTimeline, onScroll, animate } from 'animejs';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// ─────────────────────────────────────────────────────────────
// Scroll hero: a d20 behind the jamcodehub title rolls to 20 as you scroll,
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

  // Orientation that shows the 20 face straight on to the camera, upright.
  const f20 = faces[nums.indexOf(20)];
  const N = f20.normal.clone();
  const Up = f20.a.clone().sub(f20.centroid).normalize();
  const R = Up.clone().cross(N).normalize();
  const qFace = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, Up, N)).invert();
  const e = new THREE.Euler().setFromQuaternion(qFace, 'XYZ');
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

// The die sits dead centre behind the title; size follows the visible width.
function layout(mobile, aspect) {
  const halfW = Math.tan(THREE.MathUtils.degToRad(17.5)) * 7 * aspect;
  const s = mobile
    ? THREE.MathUtils.clamp(halfW * 0.8, 0.8, 1.3)
    : THREE.MathUtils.clamp(halfW * 0.42, 1.1, 1.7);
  return { start: [0, 0, s], land: [0, 0, s * 1.08] };
}

export default function D20Hero() {
  const trackRef = useRef(null);
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const leaveRef = useRef(null);
  const [disabled] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [failed, setFailed] = useState(false);
  // 'run' -> the roll is playing. When it ends (screen fully white) the scroll
  // track is removed and the page jumps to the top underneath the white, then
  // the white fades out ('leaving'). 'gone' = hero removed for good (refresh to
  // roll again). Coming back from a project page also skips straight to 'gone'.
  const [phase, setPhase] = useState(() => {
    const s = sessionStorage.getItem('skipHero') === '1';
    sessionStorage.removeItem('skipHero');
    return s ? 'gone' : 'run';
  });
  const skipped = useRef(phase === 'gone');

  useLayoutEffect(() => {
    if (phase === 'gone') window.scrollTo(0, 0);
    if (phase !== 'leaving') return;
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event('hero-reveal'));
    const a = animate(leaveRef.current, {
      opacity: [1, 0], duration: 1100, ease: 'inOutQuad',
      onComplete: () => setPhase('gone'),
    });
    return () => a.pause();
  }, [phase]);

  useEffect(() => {
    if (disabled || skipped.current) return;
    let renderer, finished = false, tl, raf = 0, disposed = false;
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
        camZ: 7, emissive: 0, spin: 0, intro: 0,
      };

      const resize = () => {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();

      const mobileQuery = matchMedia('(max-width: 768px)');

      function build() {
        const L = layout(mobileQuery.matches, camera.aspect);
        [S.x, S.y, S.scale] = L.start;
        const spins = Math.PI * 2;
        const t = createTimeline({
          defaults: { ease: 'linear' },
          autoplay: onScroll({
            target: trackRef.current,
            enter: 'top top',
            leave: 'top bottom',
            sync: 0.35,
          }),
        });

        // Roll, landing exactly on the 20 (whole extra turns keep the end orientation).
        t.add(S, {
          rx: [S.rx, final.x + spins * 3],
          ry: [S.ry, final.y + spins * 4],
          rz: [S.rz, final.z + spins * 2],
          duration: 760, ease: 'inOut(2)',
        }, 0);
        t.add(S, { camZ: [7, 6.4], duration: 760 }, 0);
        t.add(S, { spin: [0, 1], duration: 1000 }, 0);

        // Title steps aside so you can see it land
        t.add('.d20-title', { opacity: [1, 0], translateY: [0, -30], duration: 120 }, 560);

        // Land: the 20 glows
        const [lx, ly, ls] = L.land;
        t.add(S, { x: lx, y: ly, scale: ls, duration: 80, ease: 'inOutSine' }, 700);
        t.add(S, { emissive: [0, 0.18], duration: 60 }, 760);

        // White fade, then the portfolio page underneath
        t.add('.d20-wash', { opacity: [0, 1], duration: 120 }, 840);
        t.add('.d20-scroll-cue', { opacity: [1, 0], duration: 30 }, 0);
        t.add({ duration: 1 }, 1000);
        return t;
      }
      tl = build();

      const rebuild = () => { if (finished) return; tl.revert(); resize(); tl = build(); };
      let lastW = innerWidth, rT;
      const onResize = () => {
        if (finished || innerWidth === lastW) return;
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

      // Intro: die pops in, title rises up
      animate(S, { intro: [0, 1], duration: 1400, delay: 200, ease: 'outElastic(1, .6)' });
      animate('.d20-title h1', { opacity: [0, 1], translateY: [30, 0], duration: 900, delay: 400, ease: 'outQuart' });

      const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
      const onMove = (e) => { mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1; };
      addEventListener('pointermove', onMove, { passive: true });
      cleanups.push(() => removeEventListener('pointermove', onMove));

      const clock = new THREE.Timer();
      const loop = (now) => {
        raf = requestAnimationFrame(loop);
        const overlay = overlayRef.current;
        if (!overlay) return;
        if (finished) return;
        // Fully white = the roll is over. Swap to the top of the page under the white.
        if (parseFloat(getComputedStyle(overlay.querySelector('.d20-wash')).opacity) >= 0.99) {
          finished = true;
          tl.pause();
          setPhase('leaving');
          return;
        }

        clock.update(now);
        const t = clock.getElapsed();
        const calm = 1 - THREE.MathUtils.smoothstep(tl.progress, 0.68, 0.76); // settle fully flat on the 20
        mouse.x += (mouse.tx - mouse.x) * 0.06;
        mouse.y += (mouse.ty - mouse.y) * 0.06;

        float.rotation.x = (mouse.y * 0.28 + Math.sin(t * 0.6) * 0.1) * calm;
        float.rotation.y = (mouse.x * 0.4 + Math.sin(t * 0.45) * 0.16) * calm;
        float.position.y = Math.sin(t * 1.1) * 0.08 * calm;
        float.scale.setScalar(S.intro);

        die.rotation.set(S.rx, S.ry, S.rz);
        holder.position.set(S.x, S.y, 0);
        holder.scale.setScalar(S.scale);
        camera.position.z = S.camZ;
        mat.emissiveIntensity = S.emissive;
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

  if (disabled || failed || phase === 'gone') return null;

  // While leaving, the hero (die, title) is gone and only a plain white sheet
  // fades out, so nothing from the hero can flash back during the reveal.
  if (phase === 'leaving') return <div className="d20-leave" ref={leaveRef} aria-hidden="true" />;

  return (
    <>
      <section className="d20-track" ref={trackRef} />
      <div className="d20-overlay" ref={overlayRef} aria-hidden="true">
        <canvas ref={canvasRef} className="d20-canvas" />

        <div className="d20-title"><h1>jamcodehub</h1></div>
        <div className="d20-wash" />

        <div className="d20-scroll-cue">Scroll</div>
      </div>
    </>
  );
}
