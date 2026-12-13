import { CatmullRomCurve3, Vector3 } from "three";
import { ROUTES } from "../sim/tuning";

export function angle(value: number) {
  return Math.atan2(Math.sin(value), Math.cos(value));
}

/** Map, driving and scenery share one closed centreline. Positive offsets are to the driver's right. */
function makeRoute(route: typeof ROUTES[number]) {
  const curve = new CatmullRomCurve3(route.points.map(([x, y, z]) => new Vector3(x, y, z)), true);
  curve.arcLengthDivisions = 2400;
  const length = curve.getLength();
  const count = Math.ceil(length / 1.5);
  const points = curve.getSpacedPoints(count);
  const frames = points.map((p, i) => {
    const next = points[(i + 1) % count];
    const prev = points[(i + count - 1) % count];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    return { p, heading: Math.atan2(dx, -dz), grade: Math.atan2(next.y - prev.y, Math.hypot(dx, dz)) };
  });
  function at(metres: number, offset = 0) {
    const sample = ((metres / length % 1 + 1) % 1) * count;
    const i = Math.floor(sample);
    const f = sample - i;
    const a = frames[i];
    const b = frames[i + 1];
    const heading = a.heading + angle(b.heading - a.heading) * f;
    const point = a.p.clone().lerp(b.p, f);
    point.x += Math.cos(heading) * offset;
    point.z += Math.sin(heading) * offset;
    return { point, heading, grade: a.grade + (b.grade - a.grade) * f };
  }
  return { ...route, at, count, length, path: points.filter((_, i) => i % 5 === 0).map(p => p.x + "," + p.z).join(" ") };
}

export const roads = ROUTES.map(makeRoute);
export type Road = typeof roads[number];
