/**
 * Calm Apple Studio ambience backdrop driven automatically by the active
 * user-chosen Theme Accent Color (`--accent-rgb`) for seamless cohesion.
 */
export function LiquidBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none bg-[var(--bg-grouped)]"
    >
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background:
            'radial-gradient(920px circle at 88% -10%, rgba(var(--accent-rgb), 0.08), transparent 62%)',
        }}
      />
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background:
            'radial-gradient(960px circle at 86% -10%, rgba(var(--accent-rgb), 0.17), transparent 62%)',
        }}
      />
    </div>
  );
}
