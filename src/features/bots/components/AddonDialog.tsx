import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';
import { useProjectStore } from '../../../stores/projectStore';
import type { AddonDefinition } from '../addons';
import { botTemplate, type BotDefinition } from '../catalog';

/** "Add to my robot": pick one of your robots of this type, or make a new one. The add-on runs in the workspace (undoable, saved only on Save). */
export function AddonDialog({ bot, addon, onClose }: { bot: BotDefinition; addon: AddonDefinition; onClose: () => void }) {
  const navigate = useNavigate();
  const template = botTemplate(bot);
  const mine = Object.values(useProjectStore((s) => s.projects)).filter((p) => p.templateId === bot.templateId);
  const [choice, setChoice] = useState(mine[0]?.id ?? '');
  const go = (projectId: string) => navigate(`/workspace/${projectId}?addon=${encodeURIComponent(addon.id)}`);
  const createNew = () => {
    const p = useProjectStore.getState().createProject({ name: template.name, category: template.category, templateId: template.id });
    go(p.id);
  };
  return (
    <Modal open title={`Add ${addon.name} to a ${template.name}`} onClose={onClose} footer={<Button onClick={onClose}>Cancel</Button>}>
      <div className="space-y-4 text-[13px]" data-testid="addon-dialog">
        <p className="text-muted">{addon.adds}</p>
        <p className="text-xs text-muted">The robot opens in the workspace with the change made. You can undo it, and nothing is saved until you click Save.</p>
        {mine.length > 0 && (
          <div className="flex gap-2">
            <label htmlFor="addon-project" className="sr-only">
              Your robot
            </label>
            <select id="addon-project" value={choice} onChange={(e) => setChoice(e.target.value)} className="h-9 min-w-0 flex-1 rounded-md border border-line bg-app px-2 text-[13px]" data-testid="addon-project">
              {mine.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <Button variant="primary" disabled={!choice} onClick={() => go(choice)} data-testid="addon-apply-existing">
              Add to this robot
            </Button>
          </div>
        )}
        <Button variant={mine.length ? 'secondary' : 'primary'} className="w-full" onClick={createNew} data-testid="addon-apply-new">
          Create a new {template.name} with it
        </Button>
      </div>
    </Modal>
  );
}
