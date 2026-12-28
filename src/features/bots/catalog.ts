/**
 * Bots: one page per existing robot template. Everything here describes the EXISTING
 * templates (src/features/robot-library/templates.ts); no new robot model is created.
 * Each capability status was checked against the code and tests (see docs/phase-11/BOTS.md).
 */
import { findTemplate, type RobotTemplate } from '../robot-library/templates';
import { PROJECT_DEFINITIONS } from '../learning/catalog/projects';
import type { Capability, Difficulty, ProjectDefinition } from '../learning/model/types';

export type BotType = 'wheeled' | 'arm' | 'legged' | 'flying' | 'custom';

export const BOT_TYPE_LABEL: Record<BotType, string> = { wheeled: 'Wheels', arm: 'Arm', legged: 'Legs', flying: 'Flying', custom: 'Custom' };

export interface BotDefinition {
  templateId: string;
  slug: string;
  type: BotType;
  difficulty: Difficulty;
  purpose: string;
  overview: string;
  realWorldUse: string;
  /** What works today, each with a verified status. */
  canDo: Capability[];
  /** What it cannot do yet (always "not-yet-supported"). */
  cannotDo: Capability[];
  /** Physical build status, never stronger than what is verified. */
  hardware: Capability;
  /** Add-on ids (addons.ts) that fit this bot. */
  addons: string[];
  /** One-line status for the list card. */
  badge: { label: string; tone: 'ok' | 'warn' | 'neutral' };
}

const cap = (id: string, label: string, status: Capability['status'], note: string): Capability => ({ id, label, status, note });
const PROGRAMS = cap('programs', 'Programs in Code Studio', 'supported', 'Blocks or JavaScript programs run in a sandbox and drive the robot through the Command Bus.');
const NO_HW = (what: string) => cap('hardware', 'Real hardware', 'not-yet-supported', `No verified real parts, wiring or firmware for ${what} yet. Phase 10 deploys only to the Explorer Bot.`);

export const BOT_DEFINITIONS: readonly BotDefinition[] = [
  {
    templateId: 'explorer-bot',
    slug: 'explorer-bot',
    type: 'wheeled',
    difficulty: 'beginner',
    purpose: 'A small two-wheel robot that drives, turns and measures the distance ahead.',
    overview:
      'Two drive wheels on DC motors steer the robot by turning at different speeds (differential drive). A caster keeps it level, a distance sensor looks forward, and a controller board runs your program. It is the most complete robot in AutoBotAI.',
    realWorldUse: 'Robot vacuums, warehouse carts and delivery robots all start from this layout.',
    canDo: [
      cap('drive', 'Drive and turn', 'supported', 'Differential drive is set up automatically. Works in Control Mode and from programs, in the Kinematic and Physics engines.'),
      cap('distance', 'Measure distance', 'supported', 'Front distance sensor (ray cast). Needs the Physics engine.'),
      cap('encoders', 'Wheel encoders, IMU and odometry', 'simulation-only', 'Added automatically with the robot. Simulated only; the reference hardware has no encoders.'),
      cap('camera', 'Camera (add-on)', 'simulation-only', 'Add one or more cameras: image, brightness and mean color. No object recognition.'),
      PROGRAMS,
    ],
    cannotDo: [
      cap('line', 'Follow a line', 'not-yet-supported', 'There is no line sensor.'),
      cap('mapping', 'Make a map or plan a route', 'not-yet-supported', 'No mapping, GPS or path planning.'),
      cap('recognition', 'Recognize objects or people', 'not-yet-supported', 'Cameras give numbers about the image, not labels.'),
    ],
    hardware: cap(
      'hardware',
      'Real hardware (ESP32 reference build)',
      'hardware-deployment',
      'Verified parts, wiring, firmware and safety guide (Phase 10). Tested with the simulated device only; the firmware was not compiled or run on a real ESP32 by AutoBotAI.',
    ),
    addons: ['camera', 'standard-sensors'],
    badge: { label: 'Fully simulated · reference hardware', tone: 'ok' },
  },
  {
    templateId: 'robotic-arm',
    slug: 'robotic-arm',
    type: 'arm',
    difficulty: 'intermediate',
    purpose: 'A three-joint arm with a gripper that reaches to positions you choose.',
    overview: 'A fixed base, an upper arm and a forearm are linked by shoulder, elbow and wrist joints. Each joint needs a position actuator; then programs move the arm by setting joint angles.',
    realWorldUse: 'Arms like this pick, place, sort and pack parts in factories.',
    canDo: [
      cap('joints', 'Move its joints', 'requires-configuration', 'Add a position actuator to each joint first (one click with the Joint actuators add-on). Then programs and the joint controls move them.'),
      cap('camera', 'Camera (add-on)', 'simulation-only', 'A camera can be mounted on the arm. No object recognition.'),
      PROGRAMS,
    ],
    cannotDo: [
      cap('grasp', 'Hold objects in the gripper', 'not-yet-supported', 'The gripper is a visual part; grasping is not simulated.'),
      cap('ik', 'Reach a point by coordinates (inverse kinematics)', 'not-yet-supported', 'You set joint angles; there is no "move the gripper to x, y, z" solver.'),
    ],
    hardware: NO_HW('the arm'),
    addons: ['joint-actuators', 'camera'],
    badge: { label: 'Simulated after setup', tone: 'warn' },
  },
  {
    templateId: 'humanoid',
    slug: 'humanoid-robot',
    type: 'legged',
    difficulty: 'advanced',
    purpose: 'An upright two-legged body with arms and a head camera, for posing and joint practice.',
    overview: 'A torso, head, two arms and two legs are linked by revolute joints (neck, shoulders, hips, ankles). With actuators on the joints you can pose it from programs. It cannot walk or balance.',
    realWorldUse: 'Humanoid robots are researched for working in spaces built for people.',
    canDo: [
      cap('joints', 'Pose its joints', 'requires-configuration', 'Add position actuators to the joints first (one click with the Joint actuators add-on). Then programs can move the neck, shoulders, hips and ankles.'),
      cap('camera', 'Head camera', 'requires-configuration', 'The head has a camera part; one click with the Camera add-on turns it into a working camera. No object recognition.'),
      PROGRAMS,
    ],
    cannotDo: [
      cap('walk', 'Walk or balance', 'not-yet-supported', 'There is no gait or balance control; legs only move to the angles you set.'),
      cap('hands', 'Use hands', 'not-yet-supported', 'The arms are single links without hands.'),
    ],
    hardware: NO_HW('the humanoid'),
    addons: ['joint-actuators', 'camera'],
    badge: { label: 'Model and posing only', tone: 'neutral' },
  },
  {
    templateId: 'quadcopter',
    slug: 'quadcopter-drone',
    type: 'flying',
    difficulty: 'advanced',
    purpose: 'An X-frame drone body with four motors, propellers and an IMU, to learn how drones are built.',
    overview: 'A central body holds the flight controller and IMU; two crossed arms carry four motors and propellers. You can study its layout, read its IMU and add a camera. It does not fly in AutoBotAI.',
    realWorldUse: 'Quadcopters are used for filming, inspection, mapping and delivery.',
    canDo: [
      cap('imu', 'Read its IMU', 'requires-configuration', 'The IMU part becomes a working sensor with the Standard sensors add-on (simulation only).'),
      cap('camera', 'Camera (add-on)', 'simulation-only', 'A camera can be mounted on the body. No object recognition.'),
      PROGRAMS,
    ],
    cannotDo: [cap('fly', 'Fly', 'not-yet-supported', 'There is no thrust or flight dynamics; the propellers do not lift the drone.')],
    hardware: NO_HW('drones'),
    addons: ['standard-sensors', 'camera'],
    badge: { label: 'Model only · no flight', tone: 'neutral' },
  },
  {
    templateId: 'blank',
    slug: 'blank-robot',
    type: 'custom',
    difficulty: 'intermediate',
    purpose: 'One base body to build any robot you want from the component library.',
    overview: 'Start from a single body and add wheels, motors, sensors, joints and more from Build → Library. What it can do depends on what you add.',
    realWorldUse: 'Every custom robot starts as a frame and a plan.',
    canDo: [
      cap('build', 'Build from the component library', 'supported', 'Drag bodies, wheels, motors, sensors and joints onto it.'),
      cap('drive', 'Drive (after you add wheels)', 'requires-configuration', 'Add two wheels with revolute joints, then use the Differential drive add-on.'),
      PROGRAMS,
    ],
    cannotDo: [cap('auto', 'Anything not in the component library', 'not-yet-supported', 'Only the library parts and the existing simulation features are available.')],
    hardware: NO_HW('custom designs'),
    addons: ['differential-drive', 'standard-sensors', 'camera', 'joint-actuators'],
    badge: { label: 'Build your own', tone: 'neutral' },
  },
];

export function findBot(idOrSlug: string): BotDefinition | undefined {
  return BOT_DEFINITIONS.find((b) => b.slug === idOrSlug || b.templateId === idOrSlug);
}

export function botTemplate(bot: BotDefinition): RobotTemplate {
  const t = findTemplate(bot.templateId);
  if (!t) throw new Error(`Missing template ${bot.templateId}`);
  return t;
}

/** Library projects (and so tutorials) built on this bot. */
export function botProjects(bot: BotDefinition): ProjectDefinition[] {
  return PROJECT_DEFINITIONS.filter((p) => p.templateId === bot.templateId);
}

export interface BotSpecs {
  parts: number;
  joints: number;
  movingJoints: number;
  sensorParts: number;
  motors: number;
  /** Bounding size in centimeters (from the template parts' positions and sizes). */
  size: { length: number; width: number; height: number };
}

/** Facts derived from the template itself (not typed by hand). */
export function botSpecs(bot: BotDefinition): BotSpecs {
  const t = botTemplate(bot);
  const parts = t.build();
  const joints = t.joints?.() ?? [];
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) {
    const g = p.geometry;
    const r = g.shape === 'box' ? g.size.map((s) => s / 2) : g.shape === 'sphere' ? [g.radius, g.radius, g.radius] : g.shape === 'capsule' ? [g.radius, g.length / 2 + g.radius, g.radius] : [g.radius, g.height / 2, g.radius];
    // Rotated parts: use the largest half-extent on every axis (a safe outer bound).
    const ext = p.transform.rotation.some((a) => Math.abs(a) > 1e-6) ? Array(3).fill(Math.max(...r)) : r;
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i]!, p.transform.position[i]! - ext[i]!);
      max[i] = Math.max(max[i]!, p.transform.position[i]! + ext[i]!);
    }
  }
  const cm = (i: number) => Math.round((max[i]! - min[i]!) * 100);
  return {
    parts: parts.length,
    joints: joints.length,
    movingJoints: joints.filter((j) => j.type !== 'fixed').length,
    sensorParts: parts.filter((p) => p.category === 'sensor').length,
    motors: parts.filter((p) => p.category === 'motor').length,
    size: { length: cm(0), width: cm(2), height: cm(1) },
  };
}
