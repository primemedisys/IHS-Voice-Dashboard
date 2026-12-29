import { useCallback, useEffect, useState } from "react";
import { FolderHeart, Plus, Search, Trash2, UserPlus, Users, X } from "lucide-react";
import { useDash } from "../context.js";
import { fmtPhone, initials, label } from "../utils.js";
import "./patient-categories.css";

export default function PatientCategoriesView() {
  const { api, panel, toast } = useDash();
  const [categories, setCategories] = useState(null);
  const [selected, setSelected] = useState(null);
  const [members, setMembers] = useState(null);
  const [error, setError] = useState("");
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState(null);
  const [chosen, setChosen] = useState({});

  const refreshCategories = useCallback(async () => {
    const rows = await api.get("/staff/patient-categories");
    setCategories(rows);
    setSelected(current => rows.some(row => row.id === current) ? current : rows[0]?.id ?? null);
    setError("");
  }, [api]);

  const refreshMembers = useCallback(async (id) => {
    const rows = await api.get(`/staff/patient-categories/${id}/patients`);
    setMembers(rows);
    return rows;
  }, [api]);

  useEffect(() => {
    let active = true;
    api.get("/staff/patient-categories").then(rows => {
      if (active) { setCategories(rows); setSelected(rows[0]?.id ?? null); setError(""); }
    }).catch(err => { if (active && err.status !== 401) setError(err.message); });
    return () => { active = false; };
  }, [api]);

  useEffect(() => {
    let active = true;
    setMembers(null); setAdding(false); setChosen({}); setQuery("");
    if (selected == null) return () => { active = false; };
    api.get(`/staff/patient-categories/${selected}/patients`)
      .then(rows => { if (active) setMembers(rows); })
      .catch(err => { if (active && err.status !== 401) setError(err.message); });
    return () => { active = false; };
  }, [api, selected]);

  useEffect(() => {
    if (!adding) return;
    let active = true;
    setCandidates(null);
    const timer = setTimeout(() => {
      api.get(`/staff/patients?limit=100&q=${encodeURIComponent(query.trim())}`)
        .then(rows => { if (active) setCandidates(rows); })
        .catch(err => { if (active && err.status !== 401) { setCandidates([]); toast(err.message, true); } });
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [api, adding, query, toast]);

  const current = categories?.find(row => row.id === selected);
  const memberIds = new Set((members || []).map(row => row.id));
  const selectedIds = Object.keys(chosen).map(Number);

  async function create(event) {
    event.preventDefault();
    const name = newName.trim();
    if (!name || busy) return;
    setBusy(true);
    try {
      const row = await api.post("/staff/patient-categories", { name });
      setNewName(""); await refreshCategories(); setSelected(row.id); toast("Category created");
    } catch (err) { if (err.status !== 401) toast(err.message, true); }
    finally { setBusy(false); }
  }

  async function removeCategory() {
    if (!current || busy || !confirm(`Delete "${current.name}"? Patients will not be deleted.`)) return;
    setBusy(true);
    try {
      await api.delete(`/staff/patient-categories/${current.id}`);
      await refreshCategories(); toast("Category deleted; patients are unchanged");
    } catch (err) { if (err.status !== 401) toast(err.message, true); }
    finally { setBusy(false); }
  }

  async function addPatients() {
    if (!selectedIds.length || busy) return;
    setBusy(true);
    try {
      const result = await api.post(`/staff/patient-categories/${selected}/patients`, { patient_ids: selectedIds });
      await Promise.all([refreshMembers(selected), refreshCategories()]);
      setAdding(false); setChosen({}); toast(`${result.added} patient${result.added === 1 ? "" : "s"} added`);
    } catch (err) { if (err.status !== 401) toast(err.message, true); }
    finally { setBusy(false); }
  }

  async function removePatient(patient) {
    if (busy || !confirm(`Remove ${patient.full_name} from ${current.name}? Their patient record will remain.`)) return;
    setBusy(true);
    try {
      await api.delete(`/staff/patient-categories/${selected}/patients/${patient.id}`);
      await Promise.all([refreshMembers(selected), refreshCategories()]);
      toast("Patient removed from category");
    } catch (err) { if (err.status !== 401) toast(err.message, true); }
    finally { setBusy(false); }
  }

  return <div className="categories-page">
    <div className="categories-intro"><FolderHeart size={19} /><span>Categories are manual labels. They do not change the patient's stage or emergency handling.</span></div>
    {error && <div className="categories-error" role="alert">{error} <button className="btn ghost sm" onClick={() => refreshCategories().catch(err => setError(err.message))}>Retry</button></div>}
    <div className="categories-layout">
      <section className="categories-card">
        <div className="categories-card-head"><div><h2>Categories</h2><p>Choose a group to see its patients.</p></div><FolderHeart size={20} /></div>
        {panel === "doctor" && <form className="categories-create" onSubmit={create}>
          <input aria-label="New category name" className="field" value={newName} onChange={e => setNewName(e.target.value)} maxLength={100} placeholder="New category name" />
          <button className="btn brand sm" disabled={busy || !newName.trim()}><Plus size={15} /> Add</button>
        </form>}
        {categories === null ? <p className="categories-empty">Loading categories…</p> : !categories.length ? <p className="categories-empty">No categories yet. {panel === "doctor" ? "Create your first category above." : "Ask the doctor to create one."}</p> :
          <div className="categories-list">{categories.map(category => <button type="button" key={category.id} className={"categories-item" + (selected === category.id ? " active" : "")} onClick={() => setSelected(category.id)}>
            <span className="categories-item-icon"><FolderHeart size={17} /></span>
            <span className="categories-item-name">{category.name}<small>{category.patient_count} patient{category.patient_count === 1 ? "" : "s"}</small></span>
            <span className="categories-count">{category.patient_count}</span>
          </button>)}</div>}
      </section>
      <section className="categories-card categories-detail">
        {!current ? <div className="categories-placeholder"><Users size={30} /><h2>No category selected</h2><p>Choose a category or create one to get started.</p></div> : <>
          <div className="categories-card-head categories-detail-head"><div><h2>{current.name}</h2><p>{current.patient_count} patient{current.patient_count === 1 ? "" : "s"} · All stages</p></div>
            <div className="categories-actions">
              {panel === "doctor" && <button type="button" className="btn ghost sm" disabled={busy} onClick={removeCategory}><Trash2 size={15} /> Delete</button>}
              <button type="button" className="btn brand sm" disabled={busy} onClick={() => setAdding(true)}><UserPlus size={15} /> Add patients</button>
            </div>
          </div>
          {members === null ? <p className="categories-empty">Loading patients…</p> : !members.length ? <div className="categories-placeholder small"><Users size={26} /><h3>No patients in this category</h3><p>Add confirmed patients to see them here.</p></div> :
            <div className="categories-members">{members.map(patient => <div className="categories-member" key={patient.id}>
              <span className="categories-avatar">{initials(patient.full_name)}</span>
              <div className="categories-member-name"><strong>{patient.full_name}</strong><span>{fmtPhone(patient.phone_number)}</span></div>
              <span className="categories-stage">{label(patient.stage)}</span>
              <button type="button" className="btn ghost sm" disabled={busy} onClick={() => removePatient(patient)}>Remove</button>
            </div>)}</div>}
        </>}
      </section>
    </div>
    {adding && current && <div className="overlay show"><div className="modal-card categories-modal" role="dialog" aria-modal="true" aria-labelledby="category-add-title">
      <div className="categories-modal-head"><div><h2 id="category-add-title">Add patients to {current.name}</h2><p className="modal-sub">Search confirmed patients by name or phone. New callers must be approved first.</p></div>
        <button type="button" className="icon-btn" aria-label="Close" disabled={busy} onClick={() => setAdding(false)}><X size={17} /></button></div>
      <label className="categories-search"><Search size={16} /><input aria-label="Search confirmed patients" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name or phone" /></label>
      <div className="categories-picker">
        {candidates === null ? <p className="categories-empty">Loading patients…</p> : !candidates.length ? <p className="categories-empty">No patients found.</p> :
          candidates.map(patient => <label className="categories-pick" key={patient.id}>
            <input type="checkbox" disabled={busy || memberIds.has(patient.id)} checked={memberIds.has(patient.id) || !!chosen[patient.id]}
              onChange={e => setChosen(old => { const next = { ...old }; if (e.target.checked) next[patient.id] = true; else delete next[patient.id]; return next; })} />
            <span className="categories-avatar">{initials(patient.full_name)}</span>
            <span className="categories-member-name"><strong>{patient.full_name}</strong><span>{fmtPhone(patient.phone_number)} · {label(patient.stage)}</span></span>
            {memberIds.has(patient.id) && <span className="categories-already">Already added</span>}
          </label>)}
      </div>
      <div className="modal-actions"><button type="button" className="btn ghost" disabled={busy} onClick={() => setAdding(false)}>Cancel</button>
        <button type="button" className="btn brand" disabled={busy || !selectedIds.length} onClick={addPatients}>{busy ? "Saving…" : `Add selected (${selectedIds.length})`}</button></div>
    </div></div>}
  </div>;
}
