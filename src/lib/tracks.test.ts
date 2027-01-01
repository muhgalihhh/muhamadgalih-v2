import { test } from "node:test";
import assert from "node:assert/strict";
import { showcase, skillTrack, isTrack, type Track } from "./tracks.ts";

const item = (id: string, track?: Track, featured = false) => ({ id, track, featured });
const order = (items: ReturnType<typeof item>[]) => showcase(items, (i) => i.track).map((i) => i.id).join(" ");

test("showcase: featured work first, tracks take turns", () => {
  assert.equal(
    order([item("d1", "design", true), item("d2", "design", true), item("x", "design"), item("a1", "data", true), item("c1", "code", true), item("y", "code")]),
    "c1 d1 a1 d2 x y",
  );
});

test("showcase: loses nothing", () => {
  assert.equal(order([item("a", "data"), item("b", "code")]), "a b"); // nothing featured: order stays
  assert.equal(order([item("a", undefined, true), item("b", "code", true)]), "b a"); // featured, but its category is gone
});

test("skillTrack", () => {
  assert.equal(skillTrack({ name: "Pandas", category: "development" }), "data");
  assert.equal(skillTrack({ name: "Laravel", category: "development" }), "code");
  assert.equal(skillTrack({ name: "Tableau", category: "data" }), "data");
  assert.equal(skillTrack({ name: "Figma", category: "design" }), "design");
});

test("isTrack", () => {
  assert.ok(isTrack("data"));
  assert.ok(!isTrack("all"));
  assert.ok(!isTrack(null));
});
