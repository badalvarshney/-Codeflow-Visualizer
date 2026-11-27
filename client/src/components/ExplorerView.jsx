import React, { useMemo, useState } from 'react';
import { Input, Tag, Button } from 'antd';
import { Search, ArrowRight } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { selectTechnology, setActiveView } from '../store/visualizerSlice.js';
import { TECH_CATEGORIES, TECHNOLOGIES } from '../registry/technologies.js';
import TechIcon from './TechIcon.jsx';

export default function ExplorerView({ theme }) {
  const dispatch = useDispatch();
  const currentTechId = useSelector((s) => s.visualizer.techId);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TECHNOLOGIES.filter((t) => {
      const catMatch = category === 'all' || t.category === category;
      const textMatch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q) ||
        t.topics.some((tp) => tp.toLowerCase().includes(q));
      return catMatch && textMatch;
    });
  }, [query, category]);

  return (
    <div className="space-y-4">
      <div
        className="rounded-xl border p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
        style={{ backgroundColor: theme.surfaceBg, borderColor: theme.borderColor }}
      >
        <div>
          <h1 className="m-0 text-lg sm:text-xl font-extrabold" style={{ color: theme.textPrimary }}>
            Technology Explorer ({TECHNOLOGIES.length} Technologies)
          </h1>
          <p className="m-0 mt-1 text-xs sm:text-sm" style={{ color: theme.textSecondary }}>
            Every technology below has an active, real step-by-step execution or parsing visualizer. Search by name or topic and launch directly.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-[340px]">
          <Input
            allowClear
            prefix={<Search size={15} className="text-slate-400" />}
            placeholder="Search JavaScript, React, Python, SQL..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Button onClick={() => dispatch(setActiveView('workspace'))}>Back</Button>
        </div>
      </div>

      {/* Category Filters */}
      <div className="flex flex-wrap gap-1.5">
        {TECH_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <Button
              key={cat.id}
              size="small"
              type={active ? 'primary' : 'default'}
              onClick={() => setCategory(cat.id)}
            >
              {cat.label}
            </Button>
          );
        })}
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {filtered.map((t) => {
          const isSelected = t.id === currentTechId;
          const isLive = t.engineStatus === 'live';
          return (
            <div
              key={t.id}
              onClick={() => dispatch(selectTechnology(t.id))}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && dispatch(selectTechnology(t.id))}
              className="rounded-xl border p-3.5 cursor-pointer transition-all hover:-translate-y-0.5 flex flex-col justify-between gap-3"
              style={{
                backgroundColor: isSelected ? theme.activePanelBg : theme.surfaceBg,
                borderColor: isSelected ? theme.actionBlue : theme.borderColor,
              }}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TechIcon tech={t} size={34} />
                    <div className="min-w-0">
                      <h3 className="m-0 text-sm font-bold truncate" style={{ color: theme.textPrimary }}>
                        {t.name}
                      </h3>
                      <span className="text-[11px] capitalize" style={{ color: theme.textSecondary }}>
                        {TECH_CATEGORIES.find((c) => c.id === t.category)?.label}
                      </span>
                    </div>
                  </div>
                  <Tag color={isLive ? 'green' : 'default'} className="m-0 text-[10px]">
                    {isLive ? 'LIVE ENGINE' : 'PLANNED'}
                  </Tag>
                </div>

                <p className="mt-2.5 mb-2 text-xs leading-relaxed" style={{ color: theme.textSecondary }}>
                  {t.tagline}
                </p>

                <div className="flex flex-wrap gap-1">
                  {t.topics.slice(0, 4).map((tp) => (
                    <span
                      key={tp}
                      className="text-[10px] px-1.5 py-0.5 rounded border"
                      style={{
                        backgroundColor: theme.surfaceSubtle,
                        borderColor: theme.borderColor,
                        color: theme.textPrimary,
                      }}
                    >
                      {tp}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t text-xs font-semibold" style={{ borderColor: theme.borderColor, color: theme.actionBlue }}>
                <span>{isLive ? 'Open Visualizer' : 'Inspect Planned View'}</span>
                <ArrowRight size={14} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
