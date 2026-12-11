import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMatch, join, leave, snapshot, type Snapshot } from "../sim";
import { flatMap, input } from "../sim/testing";
import type { ClientMessage, ServerMessage } from "./protocol";
import { connectRoom } from "./remote";

/** A socket that the test drives by hand. */
class FakeSocket {
  static OPEN = 1;
  static all: FakeSocket[] = [];
  readyState = FakeSocket.OPEN;
  sent: ClientMessage[] = [];
  onopen = () => {};
  onmessage: (event: { data: string }) => void = () => {};
  onclose = () => {};
  constructor() { FakeSocket.all.push(this); }
  send(data: string) { this.sent.push(JSON.parse(data)); }
  close() {}
  receive(message: ServerMessage) { this.onmessage({ data: JSON.stringify(message) }); }
}

const map = flatMap([], [{ pos: [0, 0, 0], yaw: 0 }]);
const who = { id: "a", name: "A", colour: 0, skin: 0 };

beforeEach(() => { vi.useFakeTimers(); FakeSocket.all = []; vi.stubGlobal("WebSocket", FakeSocket); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it("retains a departed player's score and order, then restores their live row after a reconnect", () => {
  const server = createMatch(map);
  join(server, who);
  join(server, { ...who, id: "b", colour: 1 });
  join(server, { ...who, id: "c", colour: 2 });
  server.players.get("b")!.kills = 4;
  leave(server, "b");
  const room = connectRoom({ ...who, url: "ws://room", map, onClosed: () => {} });
  const views: Snapshot[] = [];
  room.onUpdate(view => views.push(view));
  const socket = FakeSocket.all[0];
  socket.onopen();
  socket.receive({ t: "joined", id: "a" });
  socket.receive({ t: "snap", snap: snapshot(server), events: [], ack: 0 });
  room.send(input());
  server.players.get("c")!.kills = 5;
  for (let i = 0; i < 25; i++) {
    socket.receive({ t: "snap", snap: snapshot(server, true), activeOnly: true, events: [], ack: 0 });
    room.send(input());
  }
  expect(views.at(-1)?.players.map(p => [p.id, p.left, p.kills])).toEqual([["a", false, 0], ["b", true, 4], ["c", false, 5]]);
  expect(socket.sent[0]).toMatchObject({ activeOnly: true });
  socket.onclose();
  vi.advanceTimersByTime(2000);
  const next = FakeSocket.all[1];
  next.onopen();
  join(server, { ...who, id: "b", colour: 1 });
  next.receive({ t: "joined", id: "a" });
  next.receive({ t: "snap", snap: snapshot(server), events: [], ack: 0 });
  room.send(input());
  expect(views.at(-1)?.players[1]).toMatchObject({ id: "b", left: false, kills: 4 });
  room.close();
});

describe("the ping of a room connection", () => {
  it("is the time until the room answers, and is unknown again when the connection drops", () => {
    const server = createMatch(map);
    join(server, who);
    const room = connectRoom({ ...who, url: "ws://room", map, onClosed: () => {} });
    const socket = FakeSocket.all[0];
    socket.onopen();
    socket.receive({ t: "joined", id: "a" });
    socket.receive({ t: "snap", snap: snapshot(server), events: [], ack: 0 });
    expect(room.ping()).toBe(null);

    room.send(input()); // the step after a spawn sends nothing
    room.send(input());
    const ping = socket.sent.find((m) => m.t === "ping");
    if (ping?.t !== "ping") throw new Error("no ping sent");
    vi.advanceTimersByTime(40);
    socket.receive({ t: "pong", at: ping.at });
    expect(room.ping()).toBeCloseTo(40, 0);

    socket.onclose();
    expect(room.ping()).toBe(null);
    room.close();
  });
});
