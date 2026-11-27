import React from 'react';

/**
 * Theme-aware Visualization Panel Card.
 * Renders the signature bright yellow panels for JavaScript (and dynamically adapts
 * for React, Python, Node.js, PHP, Java, SQL, etc.) with crisp separation and clean typography.
 */
export default function PanelCard({
  title,
  subtitle,
  badge,
  icon,
  theme,
  tinted = true,
  className = '',
  headerRight = null,
  children,
}) {
  const bg = tinted ? theme.activePanelBg : theme.surfaceBg;
  const border = tinted ? theme.activePanelBorder : theme.borderColor;

  return (
    <section
      className={`rounded-xl border transition-colors duration-200 flex flex-col overflow-hidden ${className}`}
      style={{
        backgroundColor: bg,
        borderColor: border,
      }}
    >
      <header
        className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b"
        style={{
          borderColor: tinted ? `${border}55` : theme.borderColor,
          backgroundColor: tinted ? `${theme.activePanelBgAlt}88` : theme.surfaceSubtle,
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {icon && (
            <span className="shrink-0" style={{ color: theme.activeAccentText }}>
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <h3
              className="m-0 text-xs sm:text-[13px] font-bold uppercase tracking-wide truncate"
              style={{ color: theme.textPrimary }}
            >
              {title}
            </h3>
            {subtitle && (
              <p className="m-0 text-[11px] truncate" style={{ color: theme.textSecondary }}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {badge !== undefined && badge !== null && (
            <span
              className="px-2 py-0.5 rounded-full text-[11px] font-semibold font-mono"
              style={{
                backgroundColor: theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(17,24,39,0.08)',
                color: theme.textPrimary,
              }}
            >
              {badge}
            </span>
          )}
          {headerRight}
        </div>
      </header>
      <div className="p-3 flex-1 overflow-auto">{children}</div>
    </section>
  );
}
