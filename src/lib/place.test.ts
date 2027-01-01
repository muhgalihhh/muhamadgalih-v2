import { test } from "node:test";
import assert from "node:assert/strict";
import { countPlaces, readPlace } from "./place.ts";

const read = (country?: string, city?: string) => readPlace(new Headers({ ...(country && { "x-vercel-ip-country": country }), ...(city && { "x-vercel-ip-city": city }) }));

test("readPlace", () => {
  assert.deepEqual(read("BR", "S%C3%A3o%20Paulo"), { country: "BR", city: "São Paulo" });
  assert.deepEqual(read("ID"), { country: "ID", city: null });
  assert.deepEqual(read(), { country: null, city: null }); // not on Vercel
  assert.deepEqual(read("indonesia", "%E0%A4%A"), { country: null, city: null }); // broken values never throw
});

test("countPlaces: one visit counts once, however many pages", () => {
  const row = (session_id: string, country: string | null, city: string | null = null) => ({ session_id, country, city });
  assert.deepEqual(countPlaces([row("a", "SG"), row("b", "ID", "Bandung"), row("b", "ID", "Bandung"), row("c", "ID", "Bandung"), row("old", null)]), [
    { place: "Bandung, Indonesia", count: 2 },
    { place: "Singapore", count: 1 },
  ]);
});
