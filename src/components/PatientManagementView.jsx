import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, Search, Trash2, UserRound, Users } from "lucide-react";
import { useDash } from "../context.js";
import { initials, label } from "../utils.js";
import { canRecheckCalls } from "../person-deletion.js";
import "./patient-management.css";

const PAGE_SIZE = 50;

export default function PatientManagementView() {
  const { api, load, toast } = useDash();
  const [kind, setKind] = useState("patient");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [result, setResult] = useState({ items: [], has_more: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(null);
  const [blockedPatient, setBlockedPatient] = useState(null);
  const [checkingCalls, setCheckingCalls] = useState(false);
  const [callCheckMessage, setCallCheckMessage] = useState("");
  const [revision, setRevision] = useState(0);

  const fetchPage = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ kind, q: query, offset: String(page * PAGE_SIZE), limit: String(PAGE_SIZE) });
      const data = await api.get(`/staff/person-management?${params}`);
      if (!signal.cancelled) setResult(data);
    } catch (err) {
      if (!signal.cancelled) setError(err.message);
    } finally {
      if (!signal.cancelled) setLoading(false);
    }
  }, [api, kind, query, page]);

  useEffect(() => {
    const signal = { cancelled: false };
    fetchPage(signal);
    return () => { signal.cancelled = true; };
  }, [fetchPage, revision]);

  async function remove(person) {
    if (!confirm(`Permanently delete ${person.name || "this caller"} (${person.phone})?\n\nTheir linked clinical records, appointments and call history will be deleted. This cannot be undone. Backups and external provider records are not removed.`)) return;
    setDeleting(person.id);
    setBlockedPatient(null);
    setCallCheckMessage("");
    try {
      await api.delete(`/staff/person-management/${kind}/${person.id}`);
      toast("Record permanently deleted");
      if (page > 0 && result.items.length === 1) setPage(page - 1);
      else setRevision((v) => v + 1);
      await load();
    } catch (err) {
      if (canRecheckCalls(kind, err)) {
        setBlockedPatient(person);
      } else if (err.status !== 401) toast(err.message, true);
    } finally {
      setDeleting(null);
    }
  }

  async function recheckCalls() {
    if (!blockedPatient || checkingCalls) return;
    if (!confirm("Check Plivo and update only call end times confirmed by the provider? This will not delete the patient.")) return;
    setCheckingCalls(true);
    setCallCheckMessage("");
    try {
      const checked = await api.post(`/staff/person-management/patient/${blockedPatient.id}/reconcile-calls`);
      setCallCheckMessage(checked.unresolved
        ? `${checked.updated} completed call record(s) updated. ${checked.unresolved} call(s) could not be confirmed; deletion remains blocked.`
        : `${checked.updated} completed call record(s) updated. You can try deleting again.`);
    } catch (err) {
      if (err.status !== 401) setCallCheckMessage(err.message || "Could not check call status.");
    } finally {
      setCheckingCalls(false);
    }
  }

  return (
    <div className="management">
      <div className="management-warning">
        <AlertTriangle size={18} aria-hidden="true" />
        <div><strong>Permanent deletion</strong><p>Deleting a record also removes its linked records from this database. Backups and external provider records are not removed.</p></div>
      </div>
      {blockedPatient && kind === "patient" && <div className="management-call-check" role="status">
        <div>
          <strong>Call status needs checking — {blockedPatient.name || "patient"}</strong>
          <p>A call may still be active, or an older call may be missing its end time. Check Plivo before trying deletion again.</p>
          {callCheckMessage && <p>{callCheckMessage}</p>}
        </div>
        <button type="button" className="btn ghost sm" disabled={checkingCalls} onClick={recheckCalls}>
          {checkingCalls ? "Checking…" : "Check call status"}
        </button>
      </div>}
      <section className="management-card" aria-label="Patient and caller records">
        <div className="management-toolbar">
          <div>
            <h2>People records</h2>
            <p>Find a patient or new caller to manage their record.</p>
          </div>
          <div className="management-search">
            <Search size={17} aria-hidden="true" />
            <input id="management-search" type="search" aria-label="Search by name or phone" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} placeholder="Search name or phone" />
          </div>
        </div>
        <div className="management-tabs" aria-label="Record type">
          {[["patient", "Patients", UserRound], ["caller", "New callers", Users]].map(([value, title, Icon]) => (
            <button type="button" key={value} className={"management-tab" + (kind === value ? " active" : "")} aria-pressed={kind === value} onClick={() => { setKind(value); setPage(0); setBlockedPatient(null); setCallCheckMessage(""); }}><Icon size={16} />{title}</button>
          ))}
        </div>
        {loading ? <div className="management-empty" role="status">Loading records…</div> : error ? <div className="management-empty management-error" role="alert">{error}</div> : !result.items.length ? (
          <div className="management-empty"><Users size={25} /><strong>No records found</strong><span>Try another name or phone number, or choose a different record type.</span></div>
        ) : (
          <div className="management-table-wrap">
            <table className="management-table">
              <thead><tr><th>Name</th><th>Phone</th><th>Status</th><th className="management-action">Action</th></tr></thead>
              <tbody>{result.items.map((person) => (
                <tr key={person.id}>
                  <td><div className="management-person"><span className="management-avatar" aria-hidden="true">{initials(person.name)}</span><strong>{person.name || "Unknown caller"}</strong></div></td>
                  <td>{person.phone}</td><td><span className="management-status">{person.status ? label(person.status) : "—"}</span></td>
                  <td className="management-action"><button className="btn decline sm" disabled={deleting !== null} onClick={() => remove(person)} aria-label={`Delete ${person.name || person.phone}`}><Trash2 size={14} /> {deleting === person.id ? "Deleting…" : "Delete"}</button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        <div className="management-footer">
          <span>{!loading && !error ? `${result.items.length} ${result.items.length === 1 ? "record" : "records"} on this page` : " "}</span>
          <div className="management-pagination">
            <button className="btn ghost sm" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}><ChevronLeft size={14} /> Previous</button>
            <span>Page {page + 1}</span>
            <button className="btn ghost sm" disabled={!result.has_more || loading} onClick={() => setPage(page + 1)}>Next <ChevronRight size={14} /></button>
          </div>
        </div>
      </section>
    </div>
  );
}
