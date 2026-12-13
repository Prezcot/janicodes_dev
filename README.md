# JANI//OS — Workbench

A personal portfolio that opens onto a paper-style desktop in the "Sea glass" colours: cream paper, an aqua desk, teal ink, and coral. All colours are defined in `theme/theme.ts`. Built with Next.js 16, React 19 and TypeScript.

## Run locally

Requires Node.js 20.9+ and the pinned pnpm version.

```sh
pnpm install --frozen-lockfile
pnpm dev --hostname 127.0.0.1
```

Open http://127.0.0.1:3000. The desktop opens at once and saves your workspace in the browser. The package-manager pin was updated from the broken pnpm 11.13.0 release to 12.4.1; application dependencies remain locked.

## Included

- Desktop text files, project files, and a Home/Projects file manager.
- Resizable windows with direct dragging, shadow lift, close, minimize, restore and maximize controls.
- Motion transitions and Lucide icons; desktop shortcuts open on one click.
- Desktop context menus, folder renaming and new text files with automatic saving.
- Editable notes with explicit Save, plus text-file downloads.
- Browser-style search launcher that opens DuckDuckGo in a real tab.
- A taskbar clock with the time and the date. Esc closes the active window, except from a text field or inside a game.
- IndexedDB persistence for notes, folder names and created text files, up to 100 MB; returning visitors resume their desktop.
- A temporary session when the browser cannot save, and mobile layouts.
- Paper Arena, a multiplayer pistol game. See `game/DESIGN.md`.
- Slipway, a solo 3D drifting game. Open the car icon on the desktop or taskbar.

The 100 MB limit caps the UTF-8 serialized workspace data saved by this app. It does not reserve disk space or set the browser's quota, and does not include downloaded application assets. Storage is used only for actual workspace data. Browser storage can be cleared or evicted. A temporary session does not persist edits. Unsaved notes remain available while switching windows; save them before leaving the desktop.

The portfolio text is in the `docs` table in `app/workbench/desktop.tsx`. The one exception is the text of the start-here window, which is in `WindowContent` in the same file. Window positions are session-only. General websites open externally; this is not an embedded Firefox engine.

## Slipway

Choose the Fastback, Hatch or GT. Open Maps to choose Cape Loop, Pine Pass or Harbour Run.
The map pictures are illustrations. The Drive button names your car. All three cars work on each loop.

Choose Low rumble, Turbo or Cabin in the Sound menu. You can change it in the garage or while paused.
Slipway remembers each car's mix in this browser. If storage is blocked, it remembers the mix until you close the game.
The garage stays quiet. The engine starts when you select Drive.

Use W to accelerate, S to brake and A or D to steer. The arrow keys also work.
Balanced is the default handling. Start on Cape Loop. Pine Pass needs earlier steering on tight bends.
Hold the throttle through a bend and tap Space to start a drift. Steer against the slide to catch it. Ease off to straighten up.
Choose Original under Handling in the pause menu to use the earlier steering and drift settings.
Changing handling keeps your speed and position. The choice stays active across cars and maps until you close Slipway.
Scraping the edge sends up sparks. Keep driving and steer back onto the road.
Use R to reset on the current stretch of road. Esc opens the pause menu, where you can adjust the volume or change cars and maps.
Touch screens have steering, gas, brake and Drift controls. The game pauses when you switch windows or leave the tab.

Slipway needs WebGL 2. It runs locally in the browser without a server connection for driving. It does not use Paper Arena rooms.

## Structure

- `app/page.tsx`: startup, saved or temporary session state, ordered writes.
- `app/workbench/desktop.tsx` and `desktop.css`: desktop and applications.
- `app/workbench/app-window.tsx`: window movement, resizing and animation.
- `app/workbench/storage.ts`: validated IndexedDB reads/writes and byte-budget checks.
- `app/workbench/types.ts`: the workspace type and the storage limit.
- `game/slipway/`: car and map selection, driving, rendering and sound.

## Validation

```sh
pnpm typecheck
pnpm test
pnpm lint
pnpm build
```

`pnpm lint` runs three checks:

- ESLint. It also refuses a colour value outside `theme/theme.ts`, in code and in the style files.
- knip, which finds unused files, exports, and dependencies.
- jscpd, which finds copied blocks. `.jscpd-baseline.json` lists the 4 copies that exist now, and a new copy fails the check. After you remove a copy, run `pnpm exec jscpd --update-baseline`.

Verified in Chromium: note persistence after reload (including empty notes), file navigation, search URL generation, window dragging/minimize/restore/maximize, and 390px layout. Storage validation and multibyte UTF-8 budget rejection were checked with Node's assertions against compiled storage code. Search launch was intercepted during testing; external results were not inspected.
