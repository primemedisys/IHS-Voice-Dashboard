import { useEffect, useRef, useState } from "react";
import { Pencil, Save } from "lucide-react";
import { useDash } from "../context.js";
import "./call-summaries.css";

function asPoints(text) {
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    .map((line) => `- ${line.replace(/^[-•]\s*/, "")}`).join("\n");
}

export default function InboundCallSummaries({ call, callerId }) {
  const { api, toast, updateCallNotes, registerDraftGuard } = useDash();
  const guardKey = useRef(Symbol("assistant-notes"));
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(call.assistant_notes || "");
  const [original, setOriginal] = useState(call.assistant_notes ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) {
      setDraft(call.assistant_notes || "");
      setOriginal(call.assistant_notes ?? null);
    }
  }, [call.assistant_notes, editing]);

  useEffect(() => {
    if (!editing) return undefined;
    const key = guardKey.current;
    registerDraftGuard(key, () => !saving && (draft === (original || "") || confirm("Discard your unsaved assistant notes?")));
    const warn = (event) => {
      if (draft !== (original || "")) { event.preventDefault(); event.returnValue = ""; }
    };
    window.addEventListener("beforeunload", warn);
    return () => { registerDraftGuard(key, null); window.removeEventListener("beforeunload", warn); };
  }, [editing, draft, original, saving, registerDraftGuard]);

  function cancel() {
    if (draft !== (original || "") && !confirm("Discard your unsaved assistant notes?")) return;
    setDraft(original || "");
    setError("");
    setEditing(false);
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const result = await api.put(`/inbound/calls/${encodeURIComponent(call.call_id)}/assistant-notes`, {
        notes: draft, previous_notes: original,
      });
      updateCallNotes(callerId, call.call_id, result.assistant_notes);
      setOriginal(result.assistant_notes);
      setDraft(result.assistant_notes || "");
      setEditing(false);
      toast("Assistant notes saved");
    } catch (err) {
      if (err.status !== 401) setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="inbound-summary-grid">
      <section className="inbound-summary-box">
        <h4>Patient with AI</h4>
        <p>{call.summary ? asPoints(call.summary) : "No AI summary available for this call."}</p>
      </section>
      <section className="inbound-summary-box assistant-summary-box">
        <div className="assistant-summary-heading">
          <h4>Patient with assistant</h4>
          {!editing && <button type="button" className="btn ghost sm" onClick={() => setEditing(true)}><Pencil size={14} /> Edit</button>}
        </div>
        {editing ? (
          <form onSubmit={save}>
            <label className="assistant-notes-label" htmlFor={`assistant-notes-${call.call_id}`}>Notes from the assistant’s conversation</label>
            <textarea id={`assistant-notes-${call.call_id}`} className="field assistant-notes-input" value={draft} maxLength={20000} onChange={(e) => setDraft(e.target.value)} placeholder={"Enter one point per line, for example:\n- Patient described knee pain\n- Discussed next steps"} />
            {error && <p className="assistant-notes-error" role="alert">{error}</p>}
            <div className="assistant-notes-actions">
              <button type="button" className="btn ghost sm" disabled={saving} onClick={cancel}>Cancel</button>
              <button type="submit" className="btn brand sm" disabled={saving}><Save size={14} /> {saving ? "Saving…" : "Save"}</button>
            </div>
          </form>
        ) : <p>{call.assistant_notes ? asPoints(call.assistant_notes) : "No assistant notes added yet."}</p>}
      </section>
    </div>
  );
}
