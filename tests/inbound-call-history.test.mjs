import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const vite = await createServer({ server: { middlewareMode: true }, appType: "custom" });
try {
  const { DashContext } = await vite.ssrLoadModule("/src/context.js");
  const { default: InboundCallHistory } = await vite.ssrLoadModule("/src/components/InboundCallHistory.jsx");
  const ctx = { canLeave: () => true, registerDraftGuard: () => {}, api: {}, toast: () => {}, updateCallNotes: () => {} };
  const call = (id) => ({ call_id: id, summary: `summary-${id}`, messages: [{ role: "patient", text: `message-${id}` }] });
  const render = calls => renderToStaticMarkup(createElement(DashContext.Provider, { value: ctx },
    createElement(InboundCallHistory, { calls, callerId: 1 })));

  const single = render([call("one")]);
  assert.match(single, /summary-one/);
  assert.match(single, /message-one/);

  const multiple = render([call("one"), call("two"), call("three")]);
  assert.equal((multiple.match(/aria-expanded="false"/g) || []).length, 3);
  assert.doesNotMatch(multiple, /summary-one|summary-two|summary-three|message-one|message-two|message-three/);
  console.log("PASS single call opens; multiple calls start collapsed");
} finally {
  await vite.close();
}
