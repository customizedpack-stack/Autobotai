import { beforeEach, describe, expect, it } from 'vitest';
import { useProjectStore } from '../../../stores/projectStore';
import { useRobotStateStore } from '../../../stores/robotStateStore';
import { useSceneStore } from '../../../stores/sceneStore';
import { findComponent } from '../../component-library/catalog';
import { configureExecution, runProgram } from '../../code-studio/runtime/executionManager';
import { IDLE_STATUS, useExecutionStore } from '../../code-studio/runtime/executionStore';
import { inProcessSandbox, until } from '../../code-studio/testUtils';
import { endControlSession, setWorkspaceMode } from '../../controls/controlSession';
import { setScheduler } from '../../controls/movementEngine';
import { ALL_TEMPLATES } from '../../robot-library/templates';
import { ADDONS, MANUAL_ADDONS, findAddon } from '../addons';
import { BOT_DEFINITIONS, botProjects, botSpecs, findBot } from '../catalog';
import { filterBots } from '../filter';

function openNew(templateId: string) {
  const t = ALL_TEMPLATES.find((x) => x.id === templateId)!;
  const p = useProjectStore.getState().createProject({ name: `Test ${t.name}`, category: t.category, templateId });
  useSceneStore.getState().loadProject(useProjectStore.getState().projects[p.id]!);
  return p.id;
}

beforeEach(() => {
  localStorage.clear();
  endControlSession();
  useSceneStore.getState().closeProject();
  useProjectStore.setState({ projects: {} });
});

describe('Bots catalog', () => {
  it('has one bot for every existing template, with valid add-ons and statuses', () => {
    expect(BOT_DEFINITIONS.map((b) => b.templateId).sort()).toEqual(ALL_TEMPLATES.map((t) => t.id).sort());
    expect(new Set(BOT_DEFINITIONS.map((b) => b.slug)).size).toBe(BOT_DEFINITIONS.length);
    for (const b of BOT_DEFINITIONS) {
      for (const a of b.addons) expect(findAddon(a), `${b.slug}: ${a}`).toBeDefined();
      for (const c of b.cannotDo) expect(c.status).toBe('not-yet-supported');
    }
    for (const m of MANUAL_ADDONS) expect(findComponent(m.componentId), m.componentId).toBeDefined();
    expect(ADDONS.map((a) => a.id)).toEqual(['camera', 'standard-sensors', 'joint-actuators', 'differential-drive']);
  });

  it('claims hardware deployment only for the Explorer Bot, with the simulated-device caveat', () => {
    for (const b of BOT_DEFINITIONS) {
      if (b.templateId === 'explorer-bot') {
        expect(b.hardware.status).toBe('hardware-deployment');
        expect(b.hardware.note).toMatch(/simulated device only/);
      } else expect(b.hardware.status).toBe('not-yet-supported');
    }
    expect(findBot('humanoid-robot')!.cannotDo.map((c) => c.id)).toContain('walk');
    expect(findBot('quadcopter-drone')!.cannotDo.map((c) => c.id)).toContain('fly');
  });

  it('derives specs from the templates and links the library projects', () => {
    const explorer = botSpecs(findBot('explorer-bot')!);
    expect(explorer).toMatchObject({ parts: 9, joints: 3, movingJoints: 2, motors: 2, sensorParts: 1 });
    expect(explorer.size.length).toBeGreaterThan(30);
    expect(botSpecs(findBot('robotic-arm')!).movingJoints).toBe(3);
    expect(botProjects(findBot('explorer-bot')!)).toHaveLength(5);
    expect(botProjects(findBot('robotic-arm')!).map((p) => p.id)).toEqual(['pick-and-place-arm']);
    expect(botProjects(findBot('humanoid-robot')!)).toEqual([]);
  });

  it('filters by type, hardware and text', () => {
    expect(filterBots(BOT_DEFINITIONS, { type: 'all', hardware: false, text: '' })).toHaveLength(5);
    expect(filterBots(BOT_DEFINITIONS, { type: 'legged', hardware: false, text: '' }).map((b) => b.slug)).toEqual(['humanoid-robot']);
    expect(filterBots(BOT_DEFINITIONS, { type: 'all', hardware: true, text: '' }).map((b) => b.slug)).toEqual(['explorer-bot']);
    expect(filterBots(BOT_DEFINITIONS, { type: 'all', hardware: false, text: 'drone' }).map((b) => b.slug)).toEqual(['quadcopter-drone']);
  });
});

describe('Add-ons run the real connector commands', () => {
  it('Explorer Bot: a camera is added; standard sensors are already there', () => {
    openNew('explorer-bot');
    expect(findAddon('camera')!.apply()).toMatchObject({ ok: true });
    expect(useSceneStore.getState().sensors.filter((s) => s.type === 'camera')).toHaveLength(1);
    const again = findAddon('standard-sensors')!.apply();
    expect(again.ok).toBe(false);
    expect(again.message).toMatch(/already there/);
  });

  it('Humanoid: the head camera part becomes a working camera; joint actuators go on all 7 revolute joints', () => {
    openNew('humanoid');
    const parts = useSceneStore.getState().objects.length;
    expect(findAddon('camera')!.apply().ok).toBe(true);
    const cam = useSceneStore.getState().sensors.find((s) => s.type === 'camera')!;
    expect(useSceneStore.getState().objects.find((o) => o.id === (cam as { partId: string }).partId)!.name).toBe('Head Camera');
    expect(useSceneStore.getState().objects.length).toBe(parts); // no new part: the existing head camera is used
    const r = findAddon('joint-actuators')!.apply();
    expect(r.ok).toBe(true);
    expect(useSceneStore.getState().actuators.filter((a) => a.controlMode === 'position')).toHaveLength(7);
    expect(findAddon('joint-actuators')!.apply().ok).toBe(false);
  });

  it('Quadcopter: standard sensors turn the IMU part into a sensor; a camera can be added', () => {
    openNew('quadcopter');
    const r = findAddon('standard-sensors')!.apply();
    expect(r.ok).toBe(true);
    expect(useSceneStore.getState().sensors.map((s) => s.type)).toEqual(['imu']);
    expect(findAddon('camera')!.apply().ok).toBe(true);
  });

  it('Blank Robot: differential drive explains what is missing (real validator message)', () => {
    openNew('blank');
    const r = findAddon('differential-drive')!.apply();
    expect(r.ok).toBe(false);
    expect(r.message.length).toBeGreaterThan(10);
  });

  it('Humanoid with joint actuators: a program really poses a joint', async () => {
    openNew('humanoid');
    findAddon('joint-actuators')!.apply();
    setWorkspaceMode('code');
    configureExecution({ sandbox: inProcessSandbox() });
    setScheduler({ request: (cb) => setTimeout(() => cb(performance.now()), 16) as unknown as number, cancel: (h) => clearTimeout(h as unknown as ReturnType<typeof setTimeout>) });
    useExecutionStore.getState().set({ ...IDLE_STATUS });
    const code = 'const j = (await robot.joints()).find((x) => x.name === "Left Shoulder");\nawait robotControl.joint(j.id).setTarget(-1);\n';
    expect(runProgram({ programId: 'p1', programName: 'Wave', language: 'javascript', code }).ok).toBe(true);
    await until(() => ['completed', 'error'].includes(useExecutionStore.getState().state), 10000);
    expect(useExecutionStore.getState().error).toBeNull();
    const joint = useSceneStore.getState().joints.find((j) => j.name === 'Left Shoulder')!;
    expect(useRobotStateStore.getState().jointPositions[joint.id]).toBeCloseTo(-1, 1);
    setScheduler(null);
  }, 20000);
});
