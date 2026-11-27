import React from 'react';
import { Button, Tag } from 'antd';
import { Compass, Sparkles, BookOpen } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { selectTechnology, setActiveView } from '../../store/visualizerSlice.js';
import PanelCard from './PanelCard.jsx';
import TechIcon from '../TechIcon.jsx';

/**
 * Honest Planned / Coming Soon adapter for technologies whose live execution tracer
 * is scheduled for a future phase — never fakes execution results.
 */
export default function PlannedVisualizer({ tech, theme }) {
  const dispatch = useDispatch();

  const liveQuickSwitch = [
    { id: 'javascript', label: 'JavaScript' },
    { id: 'react', label: 'React.js' },
    { id: 'python', label: 'Python' },
    { id: 'nodejs', label: 'Node.js' },
    { id: 'php', label: 'PHP' },
    { id: 'sql', label: 'SQL' },
    { id: 'java', label: 'Java' },
    { id: 'cpp', label: 'C++' },
  ];

  return (
    <div className="space-y-3">
      <PanelCard
        title={`${tech.name} Visualizer — Planned Engine`}
        subtitle="Transparent Runtime Support"
        badge="Planned"
        icon={<Sparkles size={15} />}
        theme={theme}
        tinted
      >
        <div className="p-2 sm:p-4 space-y-4">
          <div className="flex items-start gap-3">
            <TechIcon tech={tech} size={42} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="m-0 text-base font-bold" style={{ color: theme.textPrimary }}>
                  {tech.name} Step-by-Step Engine is Planned
                </h4>
                <Tag color="blue">No Fake Execution</Tag>
              </div>
              <p className="mt-1 mb-0 text-xs sm:text-sm" style={{ color: theme.textSecondary }}>
                CodeFlow Visualizer never simulates fake runtime steps. You can edit and format {tech.name} code in Monaco Editor right now, and inspect the planned internal visualization topics below.
              </p>
            </div>
          </div>

          <div>
            <div className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: theme.textSecondary }}>
              Planned Visualization Panels for {tech.name}
            </div>
            <div className="flex flex-wrap gap-2">
              {(tech.topics || []).map((topic) => (
                <span
                  key={topic}
                  className="px-2.5 py-1 rounded-lg border text-xs font-medium"
                  style={{
                    backgroundColor: theme.isDark ? '#141922' : '#FFFFFF',
                    borderColor: theme.activePanelBorder,
                    color: theme.textPrimary,
                  }}
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-3" style={{ borderColor: theme.borderColor }}>
            <div className="space-y-1.5">
              <div className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
                Try a Live Step-by-Step Engine right now:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {liveQuickSwitch.map((item) => (
                  <Button
                    key={item.id}
                    size="small"
                    onClick={() => dispatch(selectTechnology(item.id))}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <Button icon={<Compass size={14} />} onClick={() => dispatch(setActiveView('explorer'))}>
                Technology Explorer
              </Button>
              <Button type="primary" icon={<BookOpen size={14} />} onClick={() => dispatch(setActiveView('learn'))}>
                Learning Mode
              </Button>
            </div>
          </div>
        </div>
      </PanelCard>
    </div>
  );
}
