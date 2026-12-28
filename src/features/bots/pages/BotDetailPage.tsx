import { Suspense, lazy, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Columns2, GraduationCap, Plus, PlusCircle, ScanSearch } from 'lucide-react';
import { Badge } from '../../../components/common/Badge';
import { Button } from '../../../components/common/Button';
import { NotFoundPage } from '../../../app/routes/NotFoundPage';
import { useProjectStore } from '../../../stores/projectStore';
import { CapabilityList, DifficultyBadge } from '../../learning/components/LibraryParts';
import { LibraryDialogs } from '../../learning/components/LibraryDialogs';
import { useLibraryActions } from '../../learning/components/useLibraryActions';
import { tutorialHref, useProgressEntries } from '../../learning/components/progressEntries';
import { findTutorial } from '../../learning/catalog/tutorials';
import { ADDONS, MANUAL_ADDONS, manualAddonName, type AddonDefinition } from '../addons';
import { BOT_TYPE_LABEL, botProjects, botSpecs, botTemplate, findBot } from '../catalog';
import { AddonDialog } from '../components/AddonDialog';

const BotPreview3D = lazy(() => import('../components/BotPreview3D'));

function Section({ title, children, id }: { title: string; children: ReactNode; id: string }) {
  return (
    <section className="rounded-lg border border-line bg-panel p-4" aria-labelledby={`${id}-h`} data-testid={`bot-section-${id}`}>
      <h2 id={`${id}-h`} className="text-sm font-semibold">
        {title}
      </h2>
      <div className="mt-2 text-[13px] text-muted">{children}</div>
    </section>
  );
}

export default function BotDetailPage() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const bot = findBot(slug);
  const actions = useLibraryActions();
  const progress = useProgressEntries();
  const allProjects = useProjectStore((s) => s.projects);
  const [addon, setAddon] = useState<AddonDefinition | null>(null);
  const specs = useMemo(() => (bot ? botSpecs(bot) : null), [bot]);
  if (!bot || !specs) return <NotFoundPage message="This bot does not exist." />;
  const template = botTemplate(bot);
  const projects = botProjects(bot);
  const mine = Object.values(allProjects)
    .filter((p) => p.templateId === bot.templateId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const create = () => {
    const p = useProjectStore.getState().createProject({ name: template.name, category: template.category, templateId: template.id });
    navigate(`/workspace/${p.id}`);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8" data-testid="bot-detail" data-bot={bot.slug}>
      <Link to="/bots" className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink">
        <ArrowLeft size={13} aria-hidden /> Bots
      </Link>
      <div className="grid gap-5 md:grid-cols-[1fr_320px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight">{template.name}</h1>
            <DifficultyBadge difficulty={bot.difficulty} />
            <Badge>{BOT_TYPE_LABEL[bot.type]}</Badge>
            <Badge tone={bot.badge.tone}>{bot.badge.label}</Badge>
          </div>
          <p className="mt-1.5 text-[13px] text-ink">{bot.purpose}</p>
          <p className="mt-1.5 text-[13px] text-muted">{bot.overview}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="primary" icon={<Plus size={14} />} onClick={create} data-testid="bot-create">
              Create this robot
            </Button>
            {projects[0] && (
              <Button icon={<GraduationCap size={14} />} onClick={() => actions.startTutorial(projects[0]!)} data-testid="bot-start-tutorial">
                Start a tutorial
              </Button>
            )}
            {projects[0] && (
              <Button icon={<ScanSearch size={14} />} onClick={() => void actions.exploreExample(projects[0]!)} data-testid="bot-inspect" title="Open a finished example read-only in Reverse Engineering">
                Inspect a finished example
              </Button>
            )}
            <Link to={`/bots/compare?a=${bot.slug}`} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-raised px-3 text-xs font-medium hover:bg-[#2c333e]">
              <Columns2 size={14} aria-hidden /> Compare
            </Link>
          </div>
        </div>
        <div className="aspect-[4/3] overflow-hidden rounded-lg border border-line bg-[#14171d]" data-testid="bot-preview" aria-label={`Rotating 3D preview of the ${template.name}. Drag to turn it.`} role="img">
          <Suspense fallback={<div className="p-4 text-xs text-muted">Loading 3D preview…</div>}>
            <BotPreview3D bot={bot} />
          </Suspense>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Section title="Purpose and real-world use" id="purpose">
          <p>{bot.purpose}</p>
          <p className="mt-2">{bot.realWorldUse}</p>
        </Section>
        <Section title="Parts and specs" id="specs">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            <dt className="text-faint">Parts</dt>
            <dd>{specs.parts}</dd>
            <dt className="text-faint">Joints</dt>
            <dd>
              {specs.joints} ({specs.movingJoints} moving)
            </dd>
            <dt className="text-faint">Motors</dt>
            <dd>{specs.motors}</dd>
            <dt className="text-faint">Sensor parts</dt>
            <dd>{specs.sensorParts}</dd>
            <dt className="text-faint">Approx. size</dt>
            <dd data-testid="bot-size">
              {specs.size.length} × {specs.size.width} × {specs.size.height} cm (length × width × height)
            </dd>
          </dl>
          <p className="mt-2 text-xs">Template parts: {template.highlights.join(' · ')}. Sizes are from the 3D model, not a real build.</p>
        </Section>
        <Section title="What it can do now" id="can">
          <CapabilityList items={bot.canDo} testId="bot-can" />
        </Section>
        <Section title="What it cannot do yet" id="cannot">
          <CapabilityList items={bot.cannotDo} testId="bot-cannot" />
          <h3 className="mt-3 text-xs font-semibold text-ink">Real hardware</h3>
          <div className="mt-1">
            <CapabilityList items={[bot.hardware]} testId="bot-hardware" />
          </div>
        </Section>
        <Section title="What you can add" id="addons">
          <ul className="space-y-2" data-testid="bot-addons">
            {bot.addons.map((id) => {
              const a = ADDONS.find((x) => x.id === id)!;
              return (
                <li key={id} className="rounded-md border border-line-soft bg-app/50 p-2.5" data-addon={id}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-ink">{a.name}</span>
                    <Button size="sm" icon={<PlusCircle size={13} />} onClick={() => setAddon(a)} data-testid={`addon-${id}`}>
                      Add to my robot
                    </Button>
                  </div>
                  <p className="mt-1 text-xs">{a.adds}</p>
                </li>
              );
            })}
          </ul>
          <h3 className="mt-3 text-xs font-semibold text-ink">Add by hand (Build → Library)</h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs">
            {MANUAL_ADDONS.map((m) => (
              <li key={m.componentId}>
                <span className="text-ink">{manualAddonName(m.componentId)}:</span> {m.note}
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Tutorials and projects" id="tutorials">
          {projects.length === 0 ? (
            <p>No guided tutorial uses this bot yet. You can still create it and explore it in the workspace.</p>
          ) : (
            <ul className="space-y-2" data-testid="bot-tutorials">
              {projects.map((p) => {
                const t = findTutorial(p.tutorialId);
                const entry = progress.find((e) => e.tutorial.id === p.tutorialId);
                return (
                  <li key={p.id} className="flex flex-wrap items-center gap-2 rounded-md border border-line-soft bg-app/50 p-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium text-ink">{p.name}</span>
                      <span className="block text-[11px]">
                        {t?.steps.length} steps · {entry ? (entry.progress.completedAt ? 'Completed' : `In progress (${entry.done} done)`) : 'Not started'}
                      </span>
                    </span>
                    {entry && !entry.progress.completedAt ? (
                      <Link to={tutorialHref(p.tutorialId, entry.progress.projectId)} className="inline-flex h-7 items-center rounded-md border border-accent bg-accent px-2.5 text-xs font-medium text-white hover:bg-accent-strong">
                        Resume
                      </Link>
                    ) : (
                      <Button size="sm" onClick={() => actions.startTutorial(p)} data-testid={`bot-tutorial-${p.id}`}>
                        Start
                      </Button>
                    )}
                    <Link to={`/library/${p.slug}`} className="text-xs text-accent hover:underline">
                      Details
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
        <Section title="My robots of this type" id="mine">
          {mine.length === 0 ? (
            <p>You have not made a {template.name} yet.</p>
          ) : (
            <ul className="space-y-1" data-testid="bot-mine">
              {mine.slice(0, 8).map((p) => (
                <li key={p.id}>
                  <Link to={`/workspace/${p.id}`} className="text-accent hover:underline">
                    {p.name}
                  </Link>{' '}
                  <span className="text-[11px] text-faint">updated {new Date(p.updatedAt).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
      {addon && <AddonDialog bot={bot} addon={addon} onClose={() => setAddon(null)} />}
      <LibraryDialogs actions={actions} />
    </div>
  );
}
