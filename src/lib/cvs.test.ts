import { test } from "node:test";
import assert from "node:assert/strict";
import { cvLink, listCvs, readCvs } from "./cvs.ts";

const FILE = "https://x.supabase.co/storage/v1/object/public/portfolio/cv/1-a.pdf";

test("readCvs: cleans the rows, keeps the order", () => {
  assert.deepEqual(readCvs(JSON.stringify([{ label: " Data ", url: FILE, track: "data" }, { label: "Lain", url: "https://a.b/c.pdf", track: "nope", extra: 1 }])), [
    { label: "Data", url: FILE, track: "data" },
    { label: "Lain", url: "https://a.b/c.pdf", track: null },
  ]);
  assert.deepEqual(readCvs("[]"), []);
});

test("readCvs: never saves half a CV or a dangerous link", () => {
  for (const rows of [[{ label: "", url: FILE }], [{ label: "A", url: "" }], [{ label: "A", url: "javascript:alert(1)" }], [null]]) assert.equal(typeof readCvs(JSON.stringify(rows)), "string");
  assert.equal(typeof readCvs("{"), "string");
  assert.equal(typeof readCvs("{}"), "string");
});

test("listCvs: falls back to the single CV", () => {
  assert.deepEqual(listCvs({ cvs: [], cv_url: FILE }), [{ label: "CV", url: FILE, track: null }]);
  assert.deepEqual(listCvs({ cvs: [], cv_url: null }), []);
  assert.deepEqual(listCvs(null), []);
  assert.equal(listCvs({ cvs: [{ label: "A", url: "https://a.b", track: null }], cv_url: FILE })[0].label, "A");
});

test("cvLink: a readable file name", () => {
  assert.equal(cvLink({ label: "UI/UX", url: FILE, track: null }, "Budi").href, `${FILE}?download=CV%20Budi%20-%20UI%20UX.pdf`);
  assert.equal(cvLink({ label: "CV", url: FILE, track: null }, "Budi").href, `${FILE}?download=CV%20Budi.pdf`);
  assert.equal(cvLink({ label: "A", url: "https://a.b/c.pdf", track: null }, "Budi").target, "_blank");
});
