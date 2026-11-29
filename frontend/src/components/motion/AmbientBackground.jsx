export default function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Subtle drifting accent orbs */}
      <div
        className="mw-orb mw-orb-1 hidden sm:block"
      />
      <div
        className="mw-orb mw-orb-2"
      />
      <div
        className="mw-orb mw-orb-3 hidden md:block"
      />
      {/* Faint dot-grid texture */}
      <div className="mw-grid-overlay" />
    </div>
  );
}
