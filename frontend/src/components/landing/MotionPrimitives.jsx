import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

/**
 * Scroll-triggered section reveal using IntersectionObserver (triggers once).
 * Respects prefers-reduced-motion by showing content immediately.
 */
export function ScrollReveal({ children, className = '', divider = false }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <>
      <div
        ref={ref}
        className={`mw-section-reveal ${visible ? 'is-visible' : ''} ${className}`}
      >
        {children}
      </div>
      {divider && (
        <div
          aria-hidden="true"
          className={`mw-divider-draw ${visible ? 'is-visible' : ''} absolute bottom-0 left-0 right-0 h-px bg-line`}
        />
      )}
    </>
  );
}

/**
 * Magnetic React Router Link that subtly follows the cursor within ~8px.
 */
export function MagneticLink({ to, className = '', children, ...props }) {
  const ref = useRef(null);

  const handleMove = (e) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
    const clampedX = Math.max(-8, Math.min(8, dx));
    const clampedY = Math.max(-6, Math.min(6, dy));
    el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0)`;
  };

  const handleLeave = () => {
    if (ref.current) {
      ref.current.style.transform = 'translate3d(0, 0, 0)';
    }
  };

  return (
    <Link
      ref={ref}
      to={to}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`mw-magnetic ${className}`}
      {...props}
    >
      {children}
    </Link>
  );
}

/**
 * Card wrapper with hover lift (-4px) and soft cursor-following spotlight.
 */
export function SpotlightCard({ as: Tag = 'div', className = '', children, ...props }) {
  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
  };

  return (
    <Tag
      onPointerMove={handleMove}
      className={`mw-card-spotlight ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}
