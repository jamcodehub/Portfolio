import { useRef, useEffect, useState } from 'react';

// Auto-panning gallery.
// items:   [{ src?, label }]. Items without a src show the dashed placeholder.
// variant: 'portrait' (designs) or 'wide' (screenshots).
export default function DesignGallery({ items, variant = 'portrait' }) {
  const [idx, setIdx] = useState(0);
  const idxRef = useRef(0);
  const trackRef = useRef(null);
  const timerRef = useRef(null);
  const resumeRef = useRef(null);
  const total = items.length;

  function step() {
    const first = trackRef.current?.firstElementChild;
    return first ? first.offsetWidth + 30 : 0;
  }

  function place(i, instant = false) {
    const track = trackRef.current;
    if (!track) return;
    if (instant) {
      track.style.transition = 'none';
      track.style.transform = `translateX(${-(i * step())}px)`;
      track.offsetHeight; // reflow
      track.style.transition = 'transform 0.6s cubic-bezier(0.34,1.56,0.64,1)';
    } else {
      track.style.transform = `translateX(${-(i * step())}px)`;
    }
    idxRef.current = i;
    setIdx(i);
  }

  function goTo(i) {
    place(i);
    if (i >= total) setTimeout(() => place(0, true), 600);
    else if (i < 0) setTimeout(() => place(total - 1, true), 600);
  }

  function stopAuto() { clearInterval(timerRef.current); }
  function startAuto() {
    stopAuto();
    timerRef.current = setInterval(() => goTo(idxRef.current + 1), 3500);
  }

  useEffect(() => {
    place(0, true);
    startAuto();
    const onResize = () => place(((idxRef.current % total) + total) % total, true);
    window.addEventListener('resize', onResize);
    return () => {
      stopAuto();
      clearTimeout(resumeRef.current);
      window.removeEventListener('resize', onResize);
    };
  }, [items]);

  function navigate(dir) {
    stopAuto();
    clearTimeout(resumeRef.current);
    goTo(idxRef.current + dir);
    resumeRef.current = setTimeout(startAuto, 3000);
  }

  const current = ((idx % total) + total) % total;

  return (
    <div className="design-gallery-container">
      <button className="gallery-nav gallery-nav-left" onClick={() => navigate(-1)}>←</button>
      <button className="gallery-nav gallery-nav-right" onClick={() => navigate(1)}>→</button>
      <div className="gallery-track-wrapper">
        <div className="gallery-track" ref={trackRef}>
          {[...items, ...items].map((item, i) => (
            <div className={`gallery-item ${variant}`} key={i}>
              {item.src
                ? <img src={item.src} alt={item.label} loading="lazy" />
                : <div className="gallery-placeholder"><span>{item.label}</span></div>}
            </div>
          ))}
        </div>
      </div>
      <p className="demo-label">
        {items[current]?.label} • {current + 1} / {total} • Use arrows to navigate
      </p>
    </div>
  );
}
