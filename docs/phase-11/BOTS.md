# Bots section

A sidebar item, **Bots** (`/bots`), with one page for each existing robot template: Explorer Bot, Robotic Arm, Humanoid Robot, Quadcopter Drone and Blank Robot.

Code: `src/features/bots/`:
- `catalog.ts`: bot definitions and specs derived from the templates;
- `addons.ts`: one-click add-ons;
- `filter.ts`;
- `components/`: 3D preview, add-on dialog, workspace notice;
- `pages/`: list, detail, compare;
- `tests/`.

No new robot model is created: every page reads the existing templates in `src/features/robot-library/templates.ts`.

## Pages

- **Bots list** (`/bots`):
  - one card per bot, with purpose, difficulty, type, honest status badge and tutorial count;
  - filters by type (Wheels, Arm, Legs, Flying, Custom), by "Works on real hardware", and by text.
- **Bot detail** (`/bots/:slug`):
  - a rotatable 3D preview drawn from the template parts;
  - purpose and real-world use;
  - parts and specs (computed from the template, not typed by hand);
  - what it can do now and what it cannot do yet (with the same status labels as the Project Library), and the real-hardware status;
  - what you can add: one-click add-ons, plus parts to add by hand from Build → Library;
  - the tutorials and projects that use the bot, with Start or Resume;
  - your own robots of this type;
  - actions: Create this robot, Start a tutorial, Inspect a finished example, Compare.
- **Compare** (`/bots/compare?a=…&b=…`): two bots side by side.

## Verified status per bot

| Bot | Works now | Not yet | Real hardware |
|---|---|---|---|
| Explorer Bot | Drive, distance sensing, simulated encoders/IMU, camera add-on, programs | Line following, mapping, recognition | Reference build (Phase 10), tested with the simulated device only |
| Robotic Arm | Joint motion after the Joint actuators add-on, camera, programs | Grasping, inverse kinematics | Not yet |
| Humanoid Robot | Joint posing after the Joint actuators add-on (a program moving the Left Shoulder is tested), head camera after the Camera add-on, programs | Walking, balance, hands | Not yet |
| Quadcopter Drone | IMU after the Standard sensors add-on, camera, programs | Flight | Not yet |
| Blank Robot | Building from the component library; drive after you add wheels | Anything outside the library | Not yet |

## One-click add-ons

"Add to my robot" opens one of your robots of that type, or a new one, in the workspace. It then runs the same command the Build controls use:

| Add-on | Command it runs |
|---|---|
| Camera | `robotModel.addCamera()` (it uses the Humanoid's existing head camera part) |
| Standard sensors | `robotModel.addDefaultSensors()` |
| Joint actuators | `robotModel.createActuator()` for each revolute joint without an actuator |
| Differential drive | `robotModel.setUpDifferentialDrive()` |

A notice at the top of the workspace shows the real result, including honest failures such as "already there" or what is missing. The change can be undone, and it is saved only when the user clicks Save. Each add-on runs once per visit; the `?addon=` parameter is removed from the address so a reload does not repeat it.

## Tests

- **Unit and integration** (`src/features/bots/tests/bots.test.ts`, 9 tests):
  - the catalog matches the templates, and hardware is claimed only for the Explorer Bot;
  - specs, project links and filters;
  - every add-on runs on real templates: Explorer camera and "already there"; Humanoid head camera and 7 joint actuators; Quadcopter IMU and camera; the Blank drive message;
  - a program really poses the Humanoid's Left Shoulder.
- **Browser suite** (`tests/e2e/bots.e2e.mjs`, 11 steps):
  - the list and its filters;
  - the Explorer detail page with its 3D canvas;
  - add-ons on a new robot and on an existing one, saved and checked in storage;
  - compare, and starting a tutorial;
  - layouts at 1024, 768 and 375 px; accessibility basics; no console errors.

Screenshots: `docs/testing/phase-11/bots/`.
