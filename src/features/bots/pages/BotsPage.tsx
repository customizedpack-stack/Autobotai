import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Columns2, Search } from 'lucide-react';
import { Badge } from '../../../components/common/Badge';
import { Button } from '../../../components/common/Button';
import { EmptyState } from '../../../components/common/EmptyState';
import { RobotThumbnail } from '../../../components/dashboard/RobotThumbnail';
import { DifficultyBadge } from '../../learning/components/LibraryParts';
import { BOT_DEFINITIONS, BOT_TYPE_LABEL, botProjects, botTemplate, type BotType } from '../catalog';
import { DEFAULT_BOT_FILTER, filterBots, type BotFilter } from '../filter';

export default function BotsPage() {
  const [filter, setFilter] = useState<BotFilter>(DEFAULT_BOT_FILTER);
  const shown = useMemo(() => filterBots(BOT_DEFINITIONS, filter), [filter]);
  const field = 'h-8 rounded-md border border-line bg-panel px-2 text-xs outline-none focus:border-accent';

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Bots</h1>
          <p className="mt-1 max-w-2xl text-[13px] text-muted">Every robot you can build in AutoBotAI. Open one to see what it is for, what it can and cannot do yet, what you can add to it, and its tutorials.</p>
        </div>
        <Link to="/bots/compare" className="inline-flex h-8 items-center gap-1.5 self-start rounded-md border border-line bg-raised px-3 text-xs font-medium hover:bg-[#2c333e] sm:self-auto" data-testid="bots-compare-link">
          <Columns2 size={14} aria-hidden /> Compare bots
        </Link>
      </div>

      <div className="mt-5 flex flex-wrap items-end gap-2" role="search">
        <div className="relative min-w-[200px] flex-1">
          <label htmlFor="bots-search" className="sr-only">
            Search bots
          </label>
          <Search size={13} className="pointer-events-none absolute top-2.5 left-2.5 text-faint" aria-hidden />
          <input id="bots-search" value={filter.text} onChange={(e) => setFilter({ ...filter, text: e.target.value })} placeholder="Search: drive, arm, camera…" className="h-8 w-full rounded-md border border-line bg-panel pr-2 pl-8 text-xs outline-none focus:border-accent" data-testid="bots-search" />
        </div>
        <label className="flex flex-col gap-0.5 text-[10.5px] text-faint uppercase">
          Type
          <select value={filter.type} onChange={(e) => setFilter({ ...filter, type: e.target.value as BotType | 'all' })} className={field} data-testid="bots-type">
            <option value="all">All types</option>
            {(Object.keys(BOT_TYPE_LABEL) as BotType[]).map((t) => (
              <option key={t} value={t}>
                {BOT_TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex h-8 items-center gap-2 text-xs text-muted">
          <input type="checkbox" checked={filter.hardware} onChange={(e) => setFilter({ ...filter, hardware: e.target.checked })} data-testid="bots-hardware" />
          Works on real hardware
        </label>
      </div>

      {shown.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon={<Search size={18} />} title="No bot matches" description="Try another word or clear the filters." action={<Button size="sm" onClick={() => setFilter(DEFAULT_BOT_FILTER)}>Clear filters</Button>} />
        </div>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="bots-grid">
          {shown.map((b) => {
            const t = botTemplate(b);
            const tutorials = botProjects(b).length;
            return (
              <li key={b.slug} className="overflow-hidden rounded-lg border border-line bg-panel transition-colors hover:border-[#3d4553]" data-testid="bot-card" data-bot={b.slug}>
                <Link to={`/bots/${b.slug}`} className="block" aria-label={`${t.name}: view details`}>
                  <div className="aspect-[16/7] border-b border-line-soft">
                    <RobotThumbnail category={t.category} templateId={t.id} />
                  </div>
                  <div className="space-y-2 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-[13px] font-semibold">{t.name}</h2>
                      <DifficultyBadge difficulty={b.difficulty} />
                    </div>
                    <p className="line-clamp-2 text-xs text-muted">{b.purpose}</p>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone={b.badge.tone}>{b.badge.label}</Badge>
                      <Badge>{BOT_TYPE_LABEL[b.type]}</Badge>
                      <Badge>{tutorials === 1 ? '1 tutorial' : `${tutorials} tutorials`}</Badge>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
