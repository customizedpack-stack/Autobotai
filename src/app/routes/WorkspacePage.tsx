import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useBlocker, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Monitor, X } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { BottomPanel } from '../../components/workspace/BottomPanel';
import { EnvironmentToolbar } from '../../features/environment/components/EnvironmentToolbar';
import '../../features/environment/environmentSession';
import { LeftPanel } from '../../components/workspace/LeftPanel';
import { RightPanel } from '../../components/workspace/RightPanel';
import { SettingsDialog } from '../../components/workspace/SettingsDialog';
import { StatusBar } from '../../components/workspace/StatusBar';
import { ViewportToolbar } from '../../components/workspace/ViewportToolbar';
import { WorkspaceTopBar } from '../../components/workspace/WorkspaceTopBar';
import { endControlSession } from '../../features/controls/controlSession';
import { closeCodeStudioSession, hasUnsavedPrograms, saveAllPrograms, unsavedPrograms } from '../../features/code-studio/programActions';
import { useCodeStudioStore } from '../../features/code-studio/codeStudioStore';
import { useBlueprintStore } from '../../features/blueprint/blueprintStore';
import { disconnectHardware } from '../../features/hardware/connectionManager';
import { useRobotStateStore } from '../../stores/robotStateStore';
import { hasUnsavedProjectChanges, saveCurrentProject } from '../../features/projects/workspaceActions';
import { Viewport } from '../../features/viewport/Viewport';
import { COMPACT_WORKSPACE_QUERY, useMediaQuery } from '../../hooks/useMediaQuery';
import { useRobotKeyboard } from '../../hooks/useRobotKeyboard';
import { useWorkspaceShortcuts } from '../../hooks/useWorkspaceShortcuts';
import { useProjectStore } from '../../stores/projectStore';
import { useSceneStore } from '../../stores/sceneStore';
import { useSelectionStore } from '../../stores/selectionStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useViewportStore } from '../../stores/viewportStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { log } from '../../utils/logger';
import { NotFoundPage } from './NotFoundPage';
import { useLearningSession } from '../../features/learning/store/learningSession';
import { BeginnerGuide } from '../../features/learning/components/BeginnerGuide';
import { AddonNotice } from '../../features/bots/components/AddonNotice';
import { findAddon } from '../../features/bots/addons';

/** Slim, dismissible hint on narrow screens. It never blocks the workspace. */
function SmallScreenBanner() {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-line bg-panel-2 px-3 py-1.5 text-[11px] text-muted md:hidden" data-testid="small-screen-banner">
      <Monitor size={13} className="shrink-0" />
      <span className="flex-1">The workspace works best on a desktop screen. Panels open as drawers here.</span>
      <button type="button" aria-label="Dismiss" onClick={() => setDismissed(true)} className="text-faint hover:text-ink">
        <X size={13} />
      </button>
    </div>
  );
}

// Code Studio's editors (Blockly, CodeMirror) load only when Code Studio is opened.
const CodeStudioPane = lazy(() => import('../../features/code-studio/components/CodeStudioPane'));
// Phase 11: the tutorial / Reverse Engineering panel loads only when it is used.
const LearningPanel = lazy(() => import('../../features/learning/components/LearningPanel'));
// The Robot Blueprint (Phase 9) and its parts catalog load only when the Blueprint is opened.
const BlueprintPane = lazy(() => import('../../features/blueprint/components/BlueprintPane'));

function CodeStudioLoading() {
  return (
    <section className="flex min-h-0 min-w-0 flex-1 items-center justify-center bg-panel text-xs text-muted" data-testid="code-studio-loading">
      Loading Code Studio…
    </section>
  );
}

function BlueprintLoading() {
  return (
    <section className="flex min-h-0 min-w-0 flex-1 items-center justify-center bg-panel text-xs text-muted" data-testid="blueprint-loading">
      Loading Robot Blueprint…
    </section>
  );
}

export default function WorkspacePage() {
  const { projectId = '' } = useParams();
  const navigate = useNavigate();
  const project = useProjectStore((s) => s.projects[projectId]);
  const loadedId = useSceneStore((s) => s.projectId);
  const sceneDirty = useSceneStore((s) => s.dirty);
  // Unsaved program edits count as unsaved changes too.
  const programsDirty = useCodeStudioStore((s) => Object.keys(s.drafts).length > 0 && hasUnsavedPrograms());
  const blueprintDirty = useBlueprintStore((s) => s.dirty);
  const dirty = sceneDirty || programsDirty || blueprintDirty;
  const code = useRobotStateStore((s) => s.mode === 'code');
  const blueprint = useRobotStateStore((s) => s.mode === 'blueprint');
  const beside = code || blueprint;
  const environment = useRobotStateStore((s) => s.mode === 'environment');
  const confirmOnLeave = useSettingsStore((s) => s.confirmUnsavedOnLeave);
  const compact = useMediaQuery(COMPACT_WORKSPACE_QUERY);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const tutorialParam = searchParams.get('tutorial');
  const inspectParam = searchParams.get('inspect') === '1';
  const learningActive = useLearningSession((s) => s.panelOpen && (s.inspecting || s.tutorialId !== null));
  // Reverse Engineering is read-only: the editing panels do not take input while inspecting.
  const inspecting = useLearningSession((s) => s.inspecting);

  // Phase 11: start the tutorial or Reverse Engineering session for this project (never changes project data).
  useEffect(() => {
    if (!projectId) return;
    const reverse = useSettingsStore.getState().experienceMode === 'reverse';
    useLearningSession.getState().begin(projectId, { tutorialId: tutorialParam, inspect: inspectParam || (reverse && !tutorialParam) });
    if (inspectParam || (reverse && !tutorialParam)) useSelectionStore.getState().clear();
  }, [projectId, tutorialParam, inspectParam]);
  useEffect(() => () => useLearningSession.getState().end(), []);


  // One blocker guards every route change: in-app links, the back arrow and
  // browser Back / Forward. Tab close and reload are covered by beforeunload.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      currentLocation.pathname !== nextLocation.pathname &&
      (hasUnsavedProjectChanges() || hasUnsavedPrograms()) &&
      useSettingsStore.getState().confirmUnsavedOnLeave,
  );

  // Load the project into the editable scene once per project id.
  useEffect(() => {
    if (!project || useSceneStore.getState().projectId === project.id) return;
    endControlSession();
    closeCodeStudioSession();
    useSceneStore.getState().loadProject(project);
    useBlueprintStore.getState().load(project.id, project.blueprint);
    useSelectionStore.getState().clear();
    useViewportStore.getState().requestView('perspective');
    log.info(
      'project',
      `Opened "${project.name}" with ${project.objects.length} objects, ${project.joints.length} joints and ${project.actuators.length} actuators.`,
    );
  }, [project]);

  // Close the scene when leaving the workspace.
  useEffect(
    () => () => {
      endControlSession();
      closeCodeStudioSession();
      useSceneStore.getState().closeProject();
      // Phase 10: leaving the workspace disconnects any hardware (stop and disarm first).
      void disconnectHardware('The project was closed.');
      useBlueprintStore.getState().close();
      useSelectionStore.getState().clear();
      document.body.style.cursor = '';
    },
    [],
  );

  // Browser-level warning for closing or reloading the tab with unsaved changes.
  useEffect(() => {
    if (!dirty || !confirmOnLeave) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty, confirmOnLeave]);

  // Side panels start closed when the workspace becomes compact, so the viewport stays usable.
  useEffect(() => {
    if (!compact) return;
    const { setPanelCollapsed } = useWorkspaceStore.getState();
    setPanelCollapsed('left', true);
    setPanelCollapsed('right', true);
  }, [compact]);

  const ready = Boolean(project) && loadedId === projectId;

  // Bots → "Add to my robot": run the add-on once the project is loaded (undoable; saved only on Save).
  const addonParam = searchParams.get('addon');
  const [addonResult, setAddonResult] = useState<{ ok: boolean; message: string; name: string } | null>(null);
  const appliedAddon = useRef<string | null>(null);
  useEffect(() => {
    if (!addonParam || !ready || appliedAddon.current === `${projectId}:${addonParam}`) return;
    appliedAddon.current = `${projectId}:${addonParam}`;
    const addon = findAddon(addonParam);
    const result = addon ? { ...addon.apply(), name: addon.name } : { ok: false, message: 'Unknown add-on.', name: addonParam };
    setAddonResult(result);
    const next = new URLSearchParams(searchParams);
    next.delete('addon');
    setSearchParams(next, { replace: true });
  }, [addonParam, ready, projectId, searchParams, setSearchParams]);
  useWorkspaceShortcuts(ready);
  useRobotKeyboard(ready);

  const exit = useCallback(() => navigate('/'), [navigate]);

  if (!project) {
    return <NotFoundPage message="This project was not found in this browser. Local drafts are stored per browser." />;
  }

  return (
    <div className="flex h-full flex-col bg-app" data-testid="workspace" data-compact={compact}>
      <WorkspaceTopBar onExit={exit} onOpenSettings={() => setSettingsOpen(true)} />
      <SmallScreenBanner />
      <BeginnerGuide />
      {addonResult && <AddonNotice result={addonResult} onClose={() => setAddonResult(null)} />}
      <div className="relative flex min-h-0 flex-1" data-testid="workspace-main">
        <div className="contents" inert={inspecting} data-testid="left-panel-wrap">
          <LeftPanel overlay={compact} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          {environment && <EnvironmentToolbar />}
          {/* Code Studio: editor beside the SAME viewport element (it is never remounted when the mode changes). */}
          <div className={beside ? 'flex min-h-0 flex-1 flex-col lg:flex-row' : 'flex min-h-0 flex-1'} data-testid="workspace-center">
            {code && ready && (
              <Suspense fallback={<CodeStudioLoading />}>
                <CodeStudioPane />
              </Suspense>
            )}
            {blueprint && ready && (
              <Suspense fallback={<BlueprintLoading />}>
                <BlueprintPane />
              </Suspense>
            )}
            <div
              className={
                beside
                  ? 'relative h-[38%] min-h-[180px] shrink-0 border-t border-line bg-viewport lg:h-auto lg:w-[40%] lg:border-t-0 lg:border-l'
                  : 'relative min-h-0 flex-1 bg-viewport'
              }
              data-testid="viewport"
            >
              {ready && <Viewport />}
              <ViewportToolbar />
            </div>
          </div>
          <BottomPanel />
        </div>
        {learningActive && ready && (
          <Suspense fallback={null}>
            <LearningPanel overlay={compact} />
          </Suspense>
        )}
        <div className="contents" inert={inspecting} data-testid="right-panel-wrap">
          <RightPanel overlay={compact} />
        </div>
      </div>
      <StatusBar />

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <Modal
        open={blocker.state === 'blocked'}
        title="Unsaved changes"
        onClose={() => blocker.reset?.()}
        footer={
          <>
            <Button onClick={() => blocker.reset?.()}>Cancel</Button>
            <Button variant="danger" onClick={() => blocker.proceed?.()}>
              Discard changes and leave
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                const sceneSaved = !hasUnsavedProjectChanges() || saveCurrentProject();
                if (sceneSaved && saveAllPrograms()) blocker.proceed?.();
              }}
            >
              Save and leave
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-muted">You have changes that are not saved to your local draft yet.</p>
        {blocker.state === 'blocked' && useBlueprintStore.getState().unsavedEvents > 0 && (
          <p className="mt-2 text-[12px] text-muted" data-testid="unsaved-history-warning">
            {useBlueprintStore.getState().unsavedEvents} Build History event(s) are not saved yet. Discarding also discards them.
          </p>
        )}
        {blocker.state === 'blocked' && hasUnsavedPrograms() && (
          <p className="mt-2 text-[12px] text-muted" data-testid="unsaved-programs">
            Unsaved programs: {unsavedPrograms().map((p) => p.name).join(', ')}.
          </p>
        )}
      </Modal>
    </div>
  );
}
