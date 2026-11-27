import React from 'react';

/**
 * Theme-aware Visualization Panel Card.
 * Features a crisp top accent bar, vibrant header tint, and clean high-contrast body
 * so both Light and Dark modes feel sharp, structured, and easy to scan.
 */
export default function PanelCard({
  title,
  subtitle,
  badge,
  icon,
  theme,
  tinted = true,
  isActive = false,
  className = '',
  headerRight = null,
  children,
}) {
  const bg = tinted ? theme.activePanelBg : theme.surfaceBg;
  const border = isActive ? theme.actionBlue : tinted ? theme.activePanelBorder : theme.borderColor;
  const headerBg = tinted ? theme.activePanelBgAlt : theme.surfaceSubtle;

  return (
    <section
      className={`rounded-xl border transition-all duration-200 flex flex-col overflow-hidden ${className}`}
      style={{
        backgroundColor: bg,
        borderColor: border,
        borderTopWidth: '3px',
        borderTopColor: isActive ? theme.actionBlue : tinted ? theme.accent : theme.borderColor,
        boxShadow: isActive ? `0 0 0 2px ${theme.actionBlue}33` : 'none',
      }}
    >
      <header
        className="px-3 py-2 flex items-center justify-between gap-2 border-b"
        style={{
          borderColor: tinted ? `${border}55` : theme.borderColor,
          backgroundColor: headerBg,
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {icon && (
            <span className="shrink-0 flex items-center" style={{ color: theme.activeAccentText }}>
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <h3
              className="m-0 text-xs font-bold tracking-tight leading-tight truncate"
              style={{ color: theme.textPrimary }}
              title={title}
            >
              {title}
            </h3>
            {subtitle && (
              <p className="m-0 text-[10.5px] leading-tight truncate mt-0.5" style={{ color: theme.textSecondary }}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {badge !== undefined && badge !== null && (
            <span
              className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold font-mono"
              style={{
                backgroundColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)',
                color: theme.textPrimary,
              }}
            >
              {badge}
            </span>
          )}
          {headerRight}
        </div>
      </header>
      <div className="p-2.5 flex-1 overflow-auto">{children}</div>
    </section>
  );
}
