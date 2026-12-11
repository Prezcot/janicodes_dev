import { Box3, Mesh, type MeshLambertMaterial } from "three";
import { expect, it, vi } from "vitest";
import { theme } from "../../theme/theme";
import { TUNING } from "../sim";
import { buildFigure } from "./world";
import { FigureSkins } from "./skins";

it("keeps the visible figure at the game height when crouching and standing back up", () => {
  const plain = theme.skins.findIndex((skin) => skin.plain);
  const figure = buildFigure(theme.players[0].colour, plain);
  for (const crouched of [false, true, false]) {
    figure.pose(crouched);
    figure.root.updateMatrixWorld();
    const bounds = new Box3();
    figure.root.traverseVisible((part) => {
      if (part instanceof Mesh) bounds.expandByObject(part, true);
    });
    expect(bounds.max.y).toBeCloseTo(crouched ? TUNING.crouchHeight : TUNING.standHeight, 2);
    expect(bounds.min.y).toBeCloseTo(0, 1);
  }
});

it("shares identical artwork until the last figure leaves, with independent opacity", () => {
  const colours = theme.players.map(player => player.colour);
  const draw = new Proxy({}, { get: () => () => {} });
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => draw }) });
  try {
    const skins = new FigureSkins();
    const make = (i: number, skin = 0) => buildFigure(colours[i], skin, skins);
    const face = (figure: ReturnType<typeof make>) => {
      let first: MeshLambertMaterial | undefined;
      figure.root.traverse(part => {
        if (part instanceof Mesh && Array.isArray(part.material)) first ??= part.material[0];
      });
      return first!;
    };
    const a = make(0), b = make(1);
    const image = face(a).map!;
    expect(image).toBeTruthy();
    expect(face(b).map).toBe(image);
    let released = 0;
    image.addEventListener("dispose", () => released++);
    a.opacity(0.25);
    expect(face(b).opacity).toBe(1);
    a.dispose();
    expect(released).toBe(0);
    const c = make(2);
    expect(face(c).map).toBe(image);
    b.dispose();
    c.dispose();
    expect(released).toBe(1);
    const custom = theme.skins.findIndex(s => s.fromPlayer);
    const d = make(0, custom), e = make(1, custom);
    expect(face(d).map).not.toBe(face(e).map);
    d.dispose();
    e.dispose();
  } finally {
    vi.unstubAllGlobals();
  }
});
