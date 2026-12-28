import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { CapabilityBadge, DifficultyBadge } from '../../learning/components/LibraryParts';
import { ADDONS } from '../addons';
import { BOT_DEFINITIONS, BOT_TYPE_LABEL, botProjects, botSpecs, botTemplate, findBot, type BotDefinition } from '../catalog';

function Cell({ bot, render }: { bot: BotDefinition | undefined; render: (b: BotDefinition) => ReactNode }) {
  return <td className="border-t border-line-soft p-2 align-top text-[12.5px] text-muted">{bot ? render(bot) : '—'}</td>;
}

export default function BotComparePage() {
  const [params, setParams] = useSearchParams();
  const a = findBot(params.get('a') ?? '') ?? BOT_DEFINITIONS[0]!;
  const b = findBot(params.get('b') ?? '') ?? BOT_DEFINITIONS.find((x) => x.slug !== a.slug)!;
  const set = (key: 'a' | 'b', slug: string) => {
    const next = new URLSearchParams(params);
    next.set(key, slug);
    setParams(next, { replace: true });
  };
  const rows: [string, (bot: BotDefinition) => ReactNode][] = [
    ['Type', (x) => BOT_TYPE_LABEL[x.type]],
    ['Difficulty', (x) => <DifficultyBadge difficulty={x.difficulty} />],
    ['Purpose', (x) => x.purpose],
    ['Parts / moving joints / motors', (x) => { const s = botSpecs(x); return `${s.parts} / ${s.movingJoints} / ${s.motors}`; }],
    ['Approx. size (cm)', (x) => { const s = botSpecs(x).size; return `${s.length} × ${s.width} × ${s.height}`; }],
    ['Can do now', (x) => (
      <ul className="space-y-1">
        {x.canDo.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-1">
            {c.label} <CapabilityBadge status={c.status} />
          </li>
        ))}
      </ul>
    )],
    ['Cannot do yet', (x) => x.cannotDo.map((c) => c.label).join(', ')],
    ['Real hardware', (x) => <CapabilityBadge status={x.hardware.status} />],
    ['Add-ons', (x) => x.addons.map((id) => ADDONS.find((d) => d.id === id)?.name).join(', ')],
    ['Guided tutorials', (x) => String(botProjects(x).length)],
  ];
  const select = (key: 'a' | 'b', value: BotDefinition, label: string) => (
    <label className="flex flex-col gap-1 text-[11px] text-faint uppercase">
      {label}
      <select value={value.slug} onChange={(e) => set(key, e.target.value)} className="h-8 rounded-md border border-line bg-panel px-2 text-xs text-ink normal-case" data-testid={`compare-${key}`}>
        {BOT_DEFINITIONS.map((d) => (
          <option key={d.slug} value={d.slug}>
            {botTemplate(d).name}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <Link to="/bots" className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink">
        <ArrowLeft size={13} aria-hidden /> Bots
      </Link>
      <h1 className="text-xl font-semibold tracking-tight">Compare bots</h1>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:max-w-md">
        {select('a', a, 'First bot')}
        {select('b', b, 'Second bot')}
      </div>
      <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-panel">
        <table className="w-full min-w-[560px] table-fixed border-collapse" data-testid="compare-table">
          <thead>
            <tr>
              <th scope="col" className="w-40 p-2 text-left text-[11px] font-semibold text-faint uppercase">
                <span className="sr-only">Attribute</span>
              </th>
              <th scope="col" className="p-2 text-left text-[13px] font-semibold">
                <Link to={`/bots/${a.slug}`} className="hover:underline">{botTemplate(a).name}</Link>
              </th>
              <th scope="col" className="p-2 text-left text-[13px] font-semibold">
                <Link to={`/bots/${b.slug}`} className="hover:underline">{botTemplate(b).name}</Link>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, render]) => (
              <tr key={label}>
                <th scope="row" className="border-t border-line-soft p-2 text-left align-top text-[12px] font-medium text-faint">
                  {label}
                </th>
                <Cell bot={a} render={render} />
                <Cell bot={b} render={render} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
