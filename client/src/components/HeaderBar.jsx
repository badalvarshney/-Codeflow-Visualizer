import React from 'react';
import { Button, Select, Tooltip, Tag } from 'antd';
import {
  BookOpen,
  Compass,
  FolderCode,
  Moon,
  Sun,
  Settings,
  Share2,
  Languages,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import {
  selectTechnology,
  setExplanationLang,
  toggleThemeMode,
  setActiveView,
} from '../store/visualizerSlice.js';
import { TECHNOLOGIES } from '../registry/technologies.js';
import { SUPPORTED_EXPLANATION_LANGUAGES } from '../i18n/explanations.js';
import TechIcon from './TechIcon.jsx';

export default function HeaderBar({
  tech,
  theme,
  onOpenExamples,
  onOpenSettings,
  onOpenShare,
}) {
  const dispatch = useDispatch();
  const { explanationLang, isDarkMode, activeView } = useSelector((s) => s.visualizer);

  return (
    <header
      className="sticky top-0 z-30 border-b px-3 sm:px-5 py-2 transition-colors"
      style={{
        backgroundColor: theme.surfaceBg,
        borderColor: theme.borderColor,
      }}
    >
      <div className="max-w-[1680px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
        {/* Logo & Brand */}
        <button
          type="button"
          onClick={() => dispatch(setActiveView('workspace'))}
          className="flex items-center gap-2.5 bg-transparent border-0 p-0 cursor-pointer text-left"
        >
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center border shrink-0"
            style={{
              backgroundColor: theme.activePanelBg,
              borderColor: theme.activePanelBorder,
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M7 8L3 12L7 16"
                stroke={theme.actionBlue}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M17 8L21 12L17 16"
                stroke={theme.actionBlue}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="12" r="2.5" fill={theme.accent} />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm sm:text-base font-extrabold tracking-tight" style={{ color: theme.textPrimary }}>
                CodeFlow Visualizer
              </span>
              <span
                className="hidden sm:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded uppercase"
                style={{ backgroundColor: theme.badgeBg, color: theme.badgeText }}
              >
                {tech.name}
              </span>
            </div>
            <p className="m-0 text-[11px] hidden sm:block" style={{ color: theme.textSecondary }}>
              See How Your Code Actually Works.
            </p>
          </div>
        </button>

        {/* Controls & Navigation */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Technology Selector */}
          <Select
            showSearch
            value={tech.id}
            onChange={(val) => dispatch(selectTechnology(val))}
            optionFilterProp="searchLabel"
            className="w-[165px] sm:w-[210px]"
            size="middle"
            options={TECHNOLOGIES.map((t) => ({
              value: t.id,
              searchLabel: `${t.name} ${t.category} ${t.shortLabel}`,
              label: (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <TechIcon tech={t} size={18} />
                    <span className="truncate text-xs font-medium">{t.name}</span>
                  </div>
                  {t.engineStatus === 'live' && (
                    <Tag color="green" className="m-0 text-[9px] leading-tight px-1">
                      LIVE
                    </Tag>
                  )}
                </div>
              ),
            }))}
          />

          {/* Explanation Language Selector */}
          <Tooltip title="Explanation Language (English / Hinglish / Español)">
            <Select
              value={explanationLang}
              onChange={(val) => dispatch(setExplanationLang(val))}
              className="w-[112px] sm:w-[126px]"
              size="middle"
              suffixIcon={<Languages size={13} />}
              options={SUPPORTED_EXPLANATION_LANGUAGES.map((l) => ({
                value: l.id,
                label: <span className="text-xs font-medium">{l.label}</span>,
              }))}
            />
          </Tooltip>

          {/* Explorer */}
          <Button
            type={activeView === 'explorer' ? 'primary' : 'default'}
            icon={<Compass size={14} />}
            onClick={() => dispatch(setActiveView(activeView === 'explorer' ? 'workspace' : 'explorer'))}
          >
            <span className="hidden lg:inline">Explorer</span>
          </Button>

          {/* Examples */}
          <Button icon={<FolderCode size={14} />} onClick={onOpenExamples}>
            <span className="hidden sm:inline">Examples</span>
          </Button>

          {/* Learn / Documentation */}
          <Button
            type={activeView === 'learn' ? 'primary' : 'default'}
            icon={<BookOpen size={14} />}
            onClick={() => dispatch(setActiveView(activeView === 'learn' ? 'workspace' : 'learn'))}
          >
            <span className="hidden sm:inline">Learn</span>
          </Button>

          {/* Theme Toggle */}
          <Tooltip title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
            <Button
              icon={isDarkMode ? <Sun size={14} /> : <Moon size={14} />}
              onClick={() => dispatch(toggleThemeMode())}
              aria-label="Toggle theme"
            />
          </Tooltip>

          {/* Settings */}
          <Tooltip title="Settings, History & Shortcuts">
            <Button
              icon={<Settings size={14} />}
              onClick={onOpenSettings}
              aria-label="Open settings"
            />
          </Tooltip>

          {/* Share */}
          <Button
            type="primary"
            icon={<Share2 size={14} />}
            onClick={onOpenShare}
          >
            <span className="hidden sm:inline">Share</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
