import { CheckCircle2, CircleAlert, X } from 'lucide-react';

/** Result of a one-click add-on, shown at the top of the workspace. */
export function AddonNotice({ result, onClose }: { result: { ok: boolean; message: string; name: string }; onClose: () => void }) {
  return (
    <div
      className={result.ok ? 'flex shrink-0 items-center gap-2 border-b border-ok/40 bg-ok/10 px-3 py-1.5 text-[12px] text-ink' : 'flex shrink-0 items-center gap-2 border-b border-warn/40 bg-warn/10 px-3 py-1.5 text-[12px] text-ink'}
      role="status"
      data-testid="addon-notice"
      data-ok={result.ok}
    >
      {result.ok ? <CheckCircle2 size={14} className="shrink-0 text-ok" aria-hidden /> : <CircleAlert size={14} className="shrink-0 text-warn" aria-hidden />}
      <span className="min-w-0 flex-1">
        <span className="font-medium">{result.name}:</span> {result.ok ? result.message : `not added. ${result.message}`}
      </span>
      <button type="button" aria-label="Close" onClick={onClose} className="text-muted hover:text-ink">
        <X size={13} />
      </button>
    </div>
  );
}
