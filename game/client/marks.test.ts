import { Matrix4, Texture } from "three";
import { expect, it } from "vitest";
import { createMarks } from "./marks";

it("draws the newest 64 marks together and removes each after 20 seconds", () => {
  const marks = createMarks(new Texture());
  for (let i = 0; i < 65; i++) marks.place([i, 0, 1], [0, 0, 1], i / 10);
  expect(marks.mesh.count).toBe(64);
  const transform = new Matrix4();
  marks.mesh.getMatrixAt(0, transform);
  expect(transform.elements[12]).toBe(1);
  marks.expire(22.05);
  expect(marks.mesh.count).toBe(44);
  marks.mesh.getMatrixAt(0, transform);
  expect(transform.elements[12]).toBe(21);
  marks.expire(27);
  expect(marks.mesh.count).toBe(0);
  expect(marks.mesh.visible).toBe(false);
  marks.place([4, 1, 0], [1, 0, 0], 30);
  expect(marks.mesh.count).toBe(1);
  expect(marks.mesh.visible).toBe(true);
  marks.mesh.getMatrixAt(0, transform);
  expect(transform.elements[12]).toBeCloseTo(4.01);
});
