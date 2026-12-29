import test from "node:test";
import assert from "node:assert/strict";
import { getCallbackTranslation } from "../src/callback-translation.js";

test("translates even Latin-script text and shares a request across views", async () => {
  let calls = 0;
  const text = "Mora leg re pain hauchi";
  const api = { get: async () => {
    calls += 1;
    return { original: text, english: "My leg hurts." };
  } };
  const one = getCallbackTranslation(api, 12, text);
  const two = getCallbackTranslation(api, 12, text);
  assert.equal(one, two);
  assert.deepEqual(await Promise.all([one, two]), ["My leg hurts.", "My leg hurts."]);
  assert.equal(await getCallbackTranslation(api, 12, text), "My leg hurts.");
  assert.equal(calls, 1);
});

test("does not show stale or untranslated Indic text and permits retry", async () => {
  let calls = 0;
  const text = "ମୋତେ ଯନ୍ତ୍ରଣା ହେଉଛି";
  const api = { get: async () => {
    calls += 1;
    if (calls === 1) return { original: "old concern", english: "Old answer" };
    if (calls === 2) return { original: text, english: text };
    return { original: text, english: "I have pain." };
  } };
  await assert.rejects(getCallbackTranslation(api, 2, text));
  await assert.rejects(getCallbackTranslation(api, 2, text));
  assert.equal(await getCallbackTranslation(api, 2, text), "I have pain.");
  assert.equal(calls, 3);
});

test("limits translation requests to three at once", async () => {
  let active = 0;
  let maximum = 0;
  const deferred = [];
  const api = { get: (path) => new Promise((resolve) => {
    const id = Number(path.match(/callbacks\/(\d+)/)[1]);
    active += 1;
    maximum = Math.max(maximum, active);
    deferred.push(() => {
      active -= 1;
      resolve({ original: `Concern ${id}`, english: `English ${id}` });
    });
  }) };
  const requests = Array.from({ length: 6 }, (_, i) =>
    getCallbackTranslation(api, i + 1, `Concern ${i + 1}`));
  await new Promise(setImmediate);
  assert.equal(deferred.length, 3);
  deferred.splice(0).forEach((resolve) => resolve());
  await new Promise(setImmediate);
  assert.equal(deferred.length, 3);
  deferred.splice(0).forEach((resolve) => resolve());
  assert.deepEqual(await Promise.all(requests), [
    "English 1", "English 2", "English 3", "English 4", "English 5", "English 6",
  ]);
  assert.equal(maximum, 3);
});

test("separates caches between API clients and stops queued requests on 401", async () => {
  const text = "Patient question";
  const a = { get: async () => ({ original: text, english: "First" }) };
  const b = { get: async () => ({ original: text, english: "Second" }) };
  assert.equal(await getCallbackTranslation(a, 1, text), "First");
  assert.equal(await getCallbackTranslation(b, 1, text), "Second");

  let calls = 0;
  const deferred = [];
  const rejected = { get: () => new Promise((resolve, reject) => {
    calls += 1;
    deferred.push({ resolve, reject });
  }) };
  const requests = Array.from({ length: 5 }, (_, i) =>
    getCallbackTranslation(rejected, i + 1, `Concern ${i + 1}`));
  const outcomes = Promise.allSettled(requests);
  await new Promise(setImmediate);
  assert.equal(calls, 3);
  deferred[0].reject(Object.assign(new Error("unauthorized"), { status: 401 }));
  deferred[1].resolve({ original: "Concern 2", english: "English 2" });
  deferred[2].resolve({ original: "Concern 3", english: "English 3" });
  const results = await outcomes;
  assert.equal(calls, 3);
  assert.equal(results[3].status, "rejected");
  assert.equal(results[4].status, "rejected");
});
