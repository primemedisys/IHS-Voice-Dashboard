import { useCallback, useEffect, useState } from "react";
import { useDash } from "../context.js";

const CATEGORIES = {
  injury_guidance: "Injury guidance",
  procedures: "Procedures & cost",
  faqs: "FAQs",
  do_not_answer: "Do not answer",
  fallback: "Fallback line",
};

function entriesOf(config, category) {
  const data = config.value;
  if (category === "fallback") return [data.fallback];
  return Array.isArray(data[category]) ? data[category] : [];
}

function AnswerForm({ category, index, item, saving, error, onCancel, onSave }) {
  const init = (() => {
    if (category === "injury_guidance") return { title: item.topic, keywords: (item.keywords || []).join(", "), text: item.answer };
    if (category === "faqs") return { title: item.q, text: item.a };
    if (category === "procedures") return { title: item.name, cost: item.usual_cost, text: item.note };
    return { text: item };
  })();
  const [v, setV] = useState({ title: "", keywords: "", cost: "", text: "", ...init });
  const [approved, setApproved] = useState(false);
  const [localError, setLocalError] = useState("");
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));
  const name = CATEGORIES[category].toLowerCase();

  function submit(e) {
    e.preventDefault();
    const title = v.title.trim();
    const text = v.text.trim();
    if ((["injury_guidance", "faqs", "procedures"].includes(category) && !title) || (category !== "procedures" && !text)) {
      setLocalError("Please fill in the required fields.");
      return;
    }
    setLocalError("");
    onSave({ title, text, cost: v.cost.trim(), keywords: v.keywords.split(",").map((k) => k.trim()).filter(Boolean) });
  }

  const input = (id, text, key, { area = false, required = false } = {}) => (
    <>
      <label htmlFor={id}>{text}</label>
      {area
        ? <textarea id={id} className="field" required={required} value={v[key] || ""} onChange={set(key)} />
        : <input id={id} className="field" required={required} value={v[key] || ""} onChange={set(key)} />}
    </>
  );

  return (
    <form className="card answer-editor" onSubmit={submit}>
      <h3>{index === null ? "Add" : "Edit"} {name}</h3>
      <p>The agent may paraphrase this in the caller's language. Existing safety rules still apply.</p>
      {category === "injury_guidance" && <>
        {input("answerTitle", "Topic", "title", { required: true })}
        {input("answerKeywords", "Keywords (separate with commas)", "keywords")}
        {input("answerText", "Approved answer (write in English)", "text", { area: true, required: true })}
      </>}
      {category === "faqs" && <>
        {input("answerTitle", "Question", "title", { required: true })}
        {input("answerText", "Approved answer (write in English)", "text", { area: true, required: true })}
      </>}
      {category === "procedures" && <>
        {input("answerTitle", "Procedure", "title", { required: true })}
        {input("answerCost", "Usual cost", "cost")}
        {input("answerText", "Additional note", "text", { area: true })}
      </>}
      {(category === "do_not_answer" || category === "fallback") &&
        input("answerText", category === "fallback" ? "Fallback response" : "Restricted topic", "text", { area: true, required: true })}
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
        <input type="checkbox" required checked={approved} onChange={(e) => setApproved(e.target.checked)} /> I have reviewed this content.
      </label>
      <div className="answer-error" role="alert">{localError || error}</div>
      <div className="answer-actions">
        <button type="button" className="btn ghost sm" onClick={onCancel}>Cancel</button>
        <button className="btn brand sm" type="submit" disabled={saving}>{saving ? "Saving…" : "Save answer"}</button>
      </div>
    </form>
  );
}

export default function AnswersView() {
  const { api, toast, registerGuard, panel } = useDash();
  const [config, setConfig] = useState(null);
  const [category, setCategory] = useState("injury_guidance");
  const [edit, setEdit] = useState(null); // { category, index | null }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadAnswers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const c = await api.get("/staff/config/doctor_answers");
      if (!c.value || typeof c.value !== "object") throw new Error("The saved answers have an invalid format.");
      setConfig(c);
    } catch (err) {
      setError(err.status === 401 ? "Please sign in again." : err.message);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => { loadAnswers(); }, [loadAnswers]);

  // Ask before leaving with an unsaved edit (used by the sidebar, panel switch and sign-out)
  const leave = useCallback(() => {
    if (saving) return false;
    if (edit && !confirm("Discard this unsaved edit?")) return false;
    setEdit(null);
    return true;
  }, [edit, saving]);

  useEffect(() => {
    registerGuard(leave);
    return () => registerGuard(null);
  }, [leave, registerGuard]);

  useEffect(() => {
    if (!edit) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [edit]);

  async function save({ title, text, cost, keywords }) {
    const { category: cat, index } = edit;
    setSaving(true);
    setFormError("");
    try {
      const latest = await api.get("/staff/config/doctor_answers");
      if (latest.version !== config.version) {
        throw new Error("Answers changed elsewhere. Copy your draft, cancel, and reload before saving.");
      }
      const data = JSON.parse(JSON.stringify(latest.value));
      if (cat === "fallback") {
        data.fallback = text;
      } else {
        if (!Array.isArray(data[cat])) throw new Error("This section has an invalid format.");
        const old = index === null ? {} : data[cat][index];
        if (index !== null && old === undefined) throw new Error("This entry no longer exists. Reload and try again.");
        let entry;
        if (cat === "injury_guidance") entry = { ...old, topic: title, keywords, answer: text };
        else if (cat === "faqs") entry = { ...old, q: title, a: text };
        else if (cat === "procedures") entry = { ...old, name: title, usual_cost: cost, note: text };
        else entry = text;
        if (index === null) data[cat].push(entry); else data[cat][index] = entry;
      }
      const saved = await api.put("/staff/config/doctor_answers", { value: data, updated_by: panel === "doctor" ? "Dr. Pushpak Samal" : "Clinic Assistant" });
      setConfig(saved);
      setEdit(null);
      toast("Approved answer saved");
    } catch (err) {
      if (err.status !== 401) setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading && !config) return <div className="card loading">Loading approved answers…</div>;
  if (error || !config) {
    return (
      <div className="card empty">
        <h3>Could not load approved answers</h3>
        <p>{error || "Please try again."}</p>
        <button className="btn brand sm" style={{ marginTop: 16 }} onClick={loadAnswers}>Try again</button>
      </div>
    );
  }

  const entries = entriesOf(config, category);
  const startEdit = (index) => { if (leave()) { setFormError(""); setEdit({ category, index }); } };

  return (
    <>
      <div className="stage-note">Review medical content before saving. The agent should use approved information, but its replies are not guaranteed.</div>
      <div className="answers-top">
        <div className="chips">
          {Object.entries(CATEGORIES).map(([key, title]) => {
            const value = config.value[key];
            return (
              <button key={key} className={"chip" + (category === key ? " active" : "")}
                      onClick={() => { if (leave()) setCategory(key); }}>
                {title}{Array.isArray(value) && <span className="n">{value.length}</span>}
              </button>
            );
          })}
        </div>
        <span className="badge approved">Version {config.version}</span>
      </div>

      <div className="answer-grid">
        <div className="answer-list">
          {entries.length === 0 && <div className="card loading">No answers in this section yet.</div>}
          {entries.map((item, i) => {
            let title = "", text = "", tags = [];
            if (category === "injury_guidance") { title = item.topic; text = item.answer; tags = Array.isArray(item.keywords) ? item.keywords : []; }
            else if (category === "faqs") { title = item.q; text = item.a; }
            else if (category === "procedures") { title = item.name; text = [item.usual_cost, item.note].filter(Boolean).join("\n"); }
            else { title = category === "fallback" ? "When no answer is available" : "Restricted topic"; text = item; }
            return (
              <article key={i} className="card answer-item">
                <div className="answer-item-head">
                  <h3>{title}</h3>
                  <button className="btn ghost sm" onClick={() => startEdit(i)}>Edit</button>
                </div>
                {tags.length > 0 && <div className="answer-tags">{tags.map((t) => <span key={t} className="answer-tag">{t}</span>)}</div>}
                <p>{text || "–"}</p>
              </article>
            );
          })}
          {category !== "fallback" && (
            <button className="btn ghost" onClick={() => startEdit(null)}>＋ Add {CATEGORIES[category].toLowerCase()}</button>
          )}
        </div>

        <div>
          {edit ? (
            <AnswerForm key={`${edit.category}-${edit.index}`} category={edit.category} index={edit.index}
              item={edit.index === null ? (edit.category === "do_not_answer" ? "" : {}) : entriesOf(config, edit.category)[edit.index]}
              saving={saving} error={formError} onCancel={() => { if (leave()) setFormError(""); }} onSave={save} />
          ) : (
            <div className="answer-side">
              <b style={{ color: "var(--ink)" }}>Clinic-wide answers</b><br />
              Used for new and unconfirmed callers. Patient-specific pre-op and post-op answers live inside each stage's patient page. Choose Edit or add a new entry.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
