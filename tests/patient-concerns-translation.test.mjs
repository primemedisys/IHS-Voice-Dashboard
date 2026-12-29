import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

test("patient and recovery concerns use the English-first component", async () => {
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  try {
    const { DashContext } = await vite.ssrLoadModule("/src/context.js");
    const { ConcernsCard } = await vite.ssrLoadModule("/src/components/PatientsStageView.jsx");
    const context = { api: { get: async () => ({}) }, setCallback: () => {}, go: () => {} };
    const profile = { concerns: [{ id: 1, issue: "ମୋର ଯନ୍ତ୍ରଣା", urgency: "routine", status: "done" }] };
    for (const stage of ["opd", "postop"]) {
      const html = renderToStaticMarkup(createElement(DashContext.Provider, { value: context },
        createElement(ConcernsCard, { prof: profile, sk: stage })));
      assert.match(html, /callback-issue/);
      assert.match(html, /English translation pending/);
      assert.match(html, /ମୋର ଯନ୍ତ୍ରଣା/);
    }
  } finally {
    await vite.close();
  }
});
