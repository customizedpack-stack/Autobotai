/**
 * Add-ons: one-click changes that use the SAME connector commands as the Build controls
 * (Inspector → Sensors → Camera, "Add default sensors", "Set up differential drive",
 * adding a joint actuator). They run on the open project, can be undone, and are saved
 * only when the user clicks Save.
 */
import { findComponent } from '../component-library/catalog';
import { robotModel } from '../robot-model/robotModelConnector';

export interface AddonDefinition {
  id: string;
  name: string;
  adds: string;
  /** Runs on the project open in the workspace. Returns a message for the user. */
  apply: () => { ok: boolean; message: string };
}

export const ADDONS: readonly AddonDefinition[] = [
  {
    id: 'camera',
    name: 'Camera',
    adds: 'A working camera: image, brightness and mean color for programs and the Camera monitor. Uses an unused camera part if the robot has one, otherwise adds one at the front.',
    apply: () => {
      const r = robotModel.addCamera();
      return r.ok ? { ok: true, message: `Added camera "${r.value.name}" (${r.value.id}). Move or turn it in Build, then Save.` } : { ok: false, message: r.errors.join(' ') };
    },
  },
  {
    id: 'standard-sensors',
    name: 'Standard sensors',
    adds: 'Distance sensor, wheel encoders and IMU settings for the matching parts the robot already has.',
    apply: () => {
      const r = robotModel.addDefaultSensors();
      return r.ok ? { ok: true, message: `Added ${r.value.length} sensor(s): ${r.value.map((s) => s.id).join(', ')}. Save to keep them.` } : { ok: false, message: r.errors.join(' ') };
    },
  },
  {
    id: 'joint-actuators',
    name: 'Joint actuators',
    adds: 'A position actuator on every revolute joint that has none, so programs can move the joints.',
    apply: () => {
      const model = robotModel.getModel();
      const joints = model.joints.filter((j) => j.type === 'revolute' && !model.actuators.some((a) => a.jointId === j.id));
      if (joints.length === 0) return { ok: false, message: 'Every revolute joint already has an actuator, or the robot has no revolute joints.' };
      const added: string[] = [];
      const errors: string[] = [];
      for (const j of joints) {
        const r = robotModel.createActuator({ type: 'jointActuator', jointId: j.id, name: `${j.name} Actuator` });
        if (r.ok) added.push(j.name);
        else errors.push(`${j.name}: ${r.errors.join(' ')}`);
      }
      return added.length
        ? { ok: true, message: `Added actuators to ${added.join(', ')}.${errors.length ? ` Not added: ${errors.join('; ')}` : ''} Save to keep them.` }
        : { ok: false, message: errors.join('; ') };
    },
  },
  {
    id: 'differential-drive',
    name: 'Differential drive',
    adds: 'Two motors and a drive controller for two wheels on revolute joints, so the robot can drive and turn.',
    apply: () => {
      const r = robotModel.setUpDifferentialDrive();
      return r.ok ? { ok: true, message: `Set up "${r.value.name}". Try it in Control Mode, then Save.` } : { ok: false, message: r.errors.join(' ') };
    },
  },
];

export function findAddon(id: string): AddonDefinition | undefined {
  return ADDONS.find((a) => a.id === id);
}

/** Parts that can be added by hand from Build → Library (existing component catalog ids). */
export const MANUAL_ADDONS: readonly { componentId: string; note: string }[] = [
  { componentId: 'sensor-distance', note: 'Another distance sensor, for example facing backward. Then add its sensor settings in Inspector → Sensors.' },
  { componentId: 'sensor-imu', note: 'Measures tilt and turning. Then use the Standard sensors add-on.' },
  { componentId: 'motor-servo', note: 'Turns to an exact angle, for a pan head or a small arm.' },
  { componentId: 'other-gripper', note: 'A gripper tool (visual only: grasping is not simulated).' },
  { componentId: 'wheel-standard', note: 'Extra wheels for a custom drive base.' },
];

export function manualAddonName(componentId: string): string {
  return findComponent(componentId)?.name ?? componentId;
}
