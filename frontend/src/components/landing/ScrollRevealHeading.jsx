import { useEffect, useRef, useState } from 'react';

/**
 * Per-word mask reveal heading using IntersectionObserver + CSS transitions.
 * The accent phrase animates in after the primary phrase.
 */
export default function ScrollRevealHeading({
  primary,
  accent,
  as: Tag = 'h2',
  className = '',
}) {
  const ref = useRef(null);
  const [revealed, setRevealed] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || revealed) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [revealed]);

  const primaryWords = primary.trim().split(/\s+/);
  const accentWords = accent ? accent.trim().split(/\s+/) : [];

  return (
    <Tag
      ref={ref}
      className={`font-sans font-medium tracking-tight leading-[1.08] ${
        revealed ? 'is-revealed' : ''
      } ${className}`}
    >
      {primaryWords.map((word, idx) => (
        <span key={`p-${idx}`} className="mw-word-mask mr-[0.26em]">
          <span style={{ '--word-delay': `${idx * 55}ms` }}>{word}</span>
        </span>
      ))}
      {accentWords.length > 0 && (
        <span className="text-[var(--mw-accent-hover)]">
          {accentWords.map((word, idx) => (
            <span key={`a-${idx}`} className="mw-word-mask mr-[0.26em]">
              <span
                style={{
                  '--word-delay': `${(primaryWords.length + idx) * 55 + 90}ms`,
                }}
              >
                {word}
              </span>
            </span>
          ))}
        </span>
      )}
    </Tag>
  );
}
