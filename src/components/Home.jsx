import { animate, createScope, stagger } from 'animejs';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { categories, projects, programDevelopment } from '../data/projects';
import ContactModal from './ContactModal';
import D20Hero from './D20Hero';

export default function Home() {
  const [showContact, setShowContact] = useState(false);
  const navigate = useNavigate();
  const root = useRef(null);
  const scope = useRef(null);
  const h1Ref = useRef(null);
  const pRef = useRef(null);

  useEffect(() => {
    scope.current = createScope({ root }).add(() => {
      animate('.header-content', {
        translateY: [-10, 0], opacity: [0, 1],
        duration: 600, ease: 'outQuad', frameRate: 100,
      });
      animate('.category-card', {
        translateY: [20, 0], opacity: [0, 1],
        delay: stagger(80), duration: 500, ease: 'outQuad', frameRate: 100,
      });
    });
    return () => scope.current.revert();
  }, []);

  function handleMouseMove(e, ref) {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    const l = Math.max(0, pct - 15);
    const r = Math.min(100, pct + 15);
    ref.current.style.setProperty('--underline-gradient',
      `linear-gradient(90deg,transparent 0%,transparent ${l}%,rgba(139,92,246,.6) ${pct}%,transparent ${r}%,transparent 100%)`);
  }

  return (
    <>
      <div ref={root} className="home-view">
        <D20Hero />
        <div className="container">
          <header className="header">
            <div className="header-content">
              <div className="profile-circle">
                <img src="/assets/imgs/james.png" alt="Profile" className="profile-image" />
              </div>
              <div className="header-text">
                <h1 ref={h1Ref} onMouseMove={e => handleMouseMove(e, h1Ref)}>James</h1>
                <p ref={pRef} onMouseMove={e => handleMouseMove(e, pRef)}>
                  Digital Creator &amp; Tech Enthusiast
                </p>
              </div>
            </div>
          </header>

          <section className="categories">
            <div className="category-grid">
              {categories.map(cat => (
                <div className="category-card" key={cat.key}>
                  <h2>{cat.label}</h2>
                  <ul className="project-list">
                    {projects[cat.key].map((proj, i) => (
                      <li key={proj.name}>
                        <button onClick={() => { sessionStorage.setItem('skipHero', '1'); navigate(`/project/${cat.key}/${i}`); }}>
                          {proj.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section className="about-section" id="about">
            <div className="category-card about-card">
              <h2>About Me</h2>
              <h3 className="about-heading">Program Development</h3>
              <div className="about-groups">
                {programDevelopment.map(g => (
                  <div key={g.group}>
                    <h4 className="about-subheading">{g.group}</h4>
                    <ul className="about-list">
                      {g.items.map(item => <li key={item}>{item}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <footer className="footer">
            <div className="footer-content">
              <div className="social-links">
                <a href="https://www.linkedin.com/in/james-boardman-30b10016a/" target="_blank" rel="noopener noreferrer" className="social-icon">in</a>
                <a href="https://github.com/jamcodehub" target="_blank" rel="noopener noreferrer" className="social-icon">gh</a>
              </div>
              <button className="contact-button" onClick={() => setShowContact(true)}>Contact Me</button>
            </div>
          </footer>
        </div>
      </div>
      {showContact && <ContactModal onClose={() => setShowContact(false)} />}
    </>
  );
}
