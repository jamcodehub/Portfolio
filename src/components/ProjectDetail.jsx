import { animate, createScope, stagger } from 'animejs';
import { useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { projects } from '../data/projects';
import DesignGallery from './DesignGallery';
import Animation from './Animation';

export default function ProjectDetail() {
  const { cat, idx } = useParams();
  const navigate = useNavigate();
  const root = useRef(null);
  const scope = useRef(null);
  const project = projects[cat]?.[parseInt(idx)];

  useEffect(() => {
    scope.current = createScope({ root }).add(() => {
      animate('.project-detail-header, .project-content, .demo-section', {
        translateY: [16, 0], opacity: [0, 1],
        delay: stagger(80), duration: 500, ease: 'outQuad',
      });
    });
    window.scrollTo(0, 0);
    return () => scope.current.revert();
  }, [cat, idx]);

  if (!project) return (
    <div className="project-detail" ref={root}>
      <div className="container">
        <button className="back-button" onClick={() => navigate('/')}>← Back to Portfolio</button>
        <h1>Project not found</h1>
      </div>
    </div>
  );

  // Animation page — just the demo, no content
  if (project.hasDemo === 'animation') return (
    <div ref={root} style={{ position: 'relative' }}>
      <button className="back-button" onClick={() => navigate('/')} style={{
        position: 'fixed', top: 20, left: 20, zIndex: 100,
      }}>← Back</button>
      <Animation />
    </div>
  );

  return (
    <div className="project-detail" ref={root}>
      <div className="container">
        <button className="back-button" onClick={() => navigate('/')}>← Back to Portfolio</button>
        <div className="project-detail-header">
          <h1>{project.name}</h1>
          <span className="category-tag">{project.category}</span>
        </div>

        {project.hasDemo === 'gallery' && project.designs && (
          <div className="demo-section"><DesignGallery items={project.designs} variant="portrait" /></div>
        )}

        {(project.video || project.gallery) && (
          <div className="demo-section">
            {project.video && (
              <video
                className="project-video"
                src={project.video}
                poster={project.videoPoster}
                controls
                playsInline
                preload="none"
              />
            )}
            {project.gallery && <DesignGallery items={project.gallery} variant="wide" />}
          </div>
        )}

        {project.link && (
          <div className="project-link-section">
            <a className="contact-button" href={project.link.href} target="_blank" rel="noopener noreferrer">
              {project.link.label} ↗
            </a>
          </div>
        )}

        <div className="project-content">
          {(project.description || project.program) && (
            <>
              <h2>Overview</h2>
              {project.program && <p><strong>Program:</strong> {project.program}</p>}
              {project.description && <p>{project.description}</p>}
            </>
          )}

          {project.features && (
            <>
              <h2>{project.skills ? 'Programs Used' : 'Key Features'}</h2>
              <ul>{project.features.map(f => <li key={f}>{f}</li>)}</ul>
            </>
          )}

          {project.skills && (
            <>
              <h2>Design Skills</h2>
              <ul>{project.skills.map(s => <li key={s}>{s}</li>)}</ul>
            </>
          )}

          {project.techStack && (
            <>
              <h2>Technologies Used</h2>
              <ul>{project.techStack.map(t => <li key={t}>{t}</li>)}</ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
