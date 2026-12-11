import { afterEach, expect, it, vi } from "vitest";
import { createAutosave } from "./autosave";

afterEach(() => { vi.useRealTimers(); });

it("saves the first edit immediately and the latest edit in each typing burst", () => {
  vi.useFakeTimers();
  const editor = createAutosave();
  const saved: string[] = [];
  const edit = (text: string) => editor.schedule(() => saved.push(text));
  edit("a");
  edit("ab");
  vi.advanceTimersByTime(200);
  edit("abc");
  expect(saved).toEqual(["a"]);
  vi.advanceTimersByTime(100);
  expect(saved).toEqual(["a", "abc"]);
  edit("abcd");
  editor.flush();
  editor.flush();
  vi.advanceTimersByTime(500);
  expect(saved).toEqual(["a", "abc", "abcd"]);
});
