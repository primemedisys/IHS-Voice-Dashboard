/** Share callback translations per signed-in API client and limit concurrent requests. */
const clients = new WeakMap();
const MAX_ACTIVE = 3;
const MAX_CACHED = 256;

function stateFor(api) {
  let state = clients.get(api);
  if (!state) {
    state = { active: 0, queue: [], requests: new Map() };
    clients.set(api, state);
  }
  return state;
}

function trimCache(state) {
  for (const [key, entry] of state.requests) {
    if (state.requests.size <= MAX_CACHED) break;
    if (entry.done) state.requests.delete(key);
  }
}

function pump(api, state) {
  while (state.active < MAX_ACTIVE && state.queue.length) {
    const job = state.queue.shift();
    state.active += 1;
    Promise.resolve()
      .then(() => api.get(`/staff/callbacks/${encodeURIComponent(job.id)}/issue-translation`))
      .then((response) => {
        if (response?.original !== job.text || typeof response.english !== "string" || !response.english.trim()) {
          throw new Error("Translation did not match the current concern");
        }
        if (response.english.trim() === job.text.trim() && /[\u0900-\u0dff]/u.test(job.text)) {
          throw new Error("Concern was returned without an English translation");
        }
        job.entry.done = true;
        job.resolve(response.english.trim());
      })
      .catch((error) => {
        if (state.requests.get(job.key) === job.entry) state.requests.delete(job.key);
        job.reject(error);
        if (error?.status === 401) {
          // The API signs the user out on 401; do not start queued requests
          // using the same rejected credentials.
          for (const pending of state.queue.splice(0)) {
            if (state.requests.get(pending.key) === pending.entry) state.requests.delete(pending.key);
            pending.reject(error);
          }
        }
      })
      .finally(() => {
        state.active -= 1;
        trimCache(state);
        pump(api, state);
      });
  }
}

export function getCallbackTranslation(api, id, text) {
  if (!api || typeof api.get !== "function" || id == null || typeof text !== "string" || !text.trim()) {
    return Promise.reject(new Error("A callback and concern are required"));
  }
  const state = stateFor(api);
  const key = JSON.stringify([id, text]);
  const existing = state.requests.get(key);
  if (existing) return existing.promise;

  let resolve;
  let reject;
  const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
  const entry = { promise, done: false };
  state.requests.set(key, entry);
  state.queue.push({ id, text, key, entry, resolve, reject });
  pump(api, state);
  return promise;
}
