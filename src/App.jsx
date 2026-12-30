import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createApi } from "./services/api.js";
import { clearKey, configuredApiBase, hasConfiguredApi, loadKey, resolveApiBase, saveApiBase, saveKey } from "./config.js";
import { DashContext } from "./context.js";
import { useDashboard } from "./hooks/useDashboard.js";

import AgentRepliesView from "./components/AgentRepliesView.jsx";
import AnswersView from "./components/AnswersView.jsx";
import CalendarView from "./components/CalendarView.jsx";
import CampaignView from "./components/CampaignView.jsx";
import Login from "./components/Login.jsx";
import NewCallersView from "./components/NewCallersView.jsx";
import OutboundView from "./components/OutboundView.jsx";
import OverviewView from "./components/OverviewView.jsx";
import PatientCategoriesView from "./components/PatientCategoriesView.jsx";
import PatientManagementView from "./components/PatientManagementView.jsx";
import PatientsView from "./components/PatientsView.jsx";
import PeopleView from "./components/PeopleView.jsx";
import RemindersView from "./components/RemindersView.jsx";
import StagesView from "./components/StagesView.jsx";
import HomeView from "./pages/home/HomeView.jsx";
import PageHead from "./components/layout/PageHead.jsx";
import Sidebar from "./components/layout/Sidebar.jsx";

const DOCTOR_VIEWS = ["answers", "outbound-import"];

export default function App() {
  const [auth, setAuth] = useState(() => ({ key: loadKey(), base: resolveApiBase() }));
  const [loginMsg, setLoginMsg] = useState("");
  const [view, setView] = useState("home");
  const [panel, setPanel] = useState("doctor"); // assistant | doctor
  const [filter, setFilter] = useState("open");    // open | approved | declined | all
  const [search, setSearch] = useState("");
  const [openCaller, setOpenCaller] = useState(null);
  const [patientId, setPatientId] = useState(null);
  const [lang, setLang] = useState("en");          // en | orig
  const [callIndex, setCallIndex] = useState({});
  const [showAll, setShowAll] = useState({});
  const [deciding, setDeciding] = useState(null);
  const [callingId, setCallingId] = useState(null);
  const [selectedCaller, setSelectedCaller] = useState(null);
  const [approving, setApproving] = useState(null);
  const [toastState, setToastState] = useState({ msg: "", bad: false, show: false });

  const guardRef = useRef(null);       // AnswersView registers an "unsaved edit?" check here
  const draftGuards = useRef(new Map());
  const toastTimer = useRef(null);
  const signOutRef = useRef(null);

  const toast = useCallback((msg, bad = false) => {
    setToastState({ msg, bad, show: true });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastState((s) => ({ ...s, show: false })), 3200);
  }, []);

  const signedIn = Boolean(auth.key);
  const api = useMemo(
    () => createApi({ base: auth.base, key: auth.key, onUnauthorized: () => signOutRef.current?.("Wrong admin key.") }),
    [auth]
  );
  const dash = useDashboard({ api, enabled: signedIn, watchIds: [openCaller, patientId], toast });
  const { load, ensureDetail, dropDetail, reset } = dash;

  const canLeave = useCallback(() => {
    if (guardRef.current && !guardRef.current()) return false;
    for (const guard of draftGuards.current.values()) if (!guard()) return false;
    return true;
  }, []);
  const registerGuard = useCallback((fn) => { guardRef.current = fn; }, []);
  const registerDraftGuard = useCallback((key, fn) => {
    if (fn) draftGuards.current.set(key, fn);
    else draftGuards.current.delete(key);
  }, []);

  const signOut = useCallback((msg = "") => {
    clearKey();
    setAuth((a) => ({ ...a, key: "" }));
    reset();
    setOpenCaller(null);
    setView("home");
    setLoginMsg(msg);
  }, [reset]);
  signOutRef.current = signOut;

  async function login(key, baseInput) {
    let base;
    try { base = new URL(hasConfiguredApi() ? configuredApiBase() : baseInput.trim()).origin; }
    catch { return "Enter a full address, like https://xxxx.ngrok-free.app"; }
    try {
      await createApi({ base, key }).get("/staff/overview");
    } catch (err) {
      return err.status === 401 ? "Wrong admin key." : "Could not connect: " + err.message;
    }
    saveKey(key);
    if (!hasConfiguredApi()) saveApiBase(base);
    setLoginMsg("");
    setAuth({ key, base });
    return null;
  }

  /* ── navigation ── */
  const goView = (next) => {
    if (next === view) return;
    if (!canLeave()) return;
    if (view === "stages") load();
    setView(next);
    if (next === "patients") setPatientId(null);
  };
  const switchPanel = (next) => {
    if (next !== panel && !canLeave()) return;
    setPanel(next);
    if (next !== "doctor" && DOCTOR_VIEWS.includes(view)) setView("opd:patients");
  };
  const requestSignOut = () => { if (canLeave()) signOut(""); };

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setOpenCaller(null); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  /* ── actions ── */
  const toggleCaller = useCallback(async (id) => {
    if (openCaller === id) { setOpenCaller(null); return; }
    setOpenCaller(id);
    const ok = await ensureDetail(id);
    if (!ok) setOpenCaller((cur) => (cur === id ? null : cur));
  }, [openCaller, ensureDetail]);

  const decide = async (id, status, details = {}) => {
    if (status === "declined" &&
        !confirm("Decline this person?\n\nTheir name, transcript and personal details are removed. The phone number and call counters stay.")) return;
    setDeciding(id);
    try {
      const res = await api.post(`/staff/callers/${id}/status`, { status, ...details });
      if (status === "approved") {
        toast(res.patient_created ? "Approved · patient record created ✓" : "Approved · " + (res.note || "no patient record yet"));
      } else {
        toast("Declined · personal data removed");
      }
      dropDetail(id);
      setOpenCaller(null);
      await load();
      return true;
    } catch (err) {
      if (err.status !== 401) toast(err.message, true);
      return false;
    } finally {
      setDeciding(null);
    }
  };

  const callNow = async (id) => {
    if (!confirm("Place the reminder call to this patient right now?")) return;
    setCallingId(id);
    try {
      const res = await api.post(`/appointments/${id}/call-now`);
      toast(res.call_placed ? "Calling the patient…" : "Call could not be placed", !res.call_placed);
      setTimeout(() => load(), 1500);
    } catch (err) {
      if (err.status !== 401) toast(err.message, true);
    } finally {
      setCallingId(null);
    }
  };

  const ctx = {
    api, toast, load, registerGuard, registerDraftGuard, canLeave,
    view, panel, filter, setFilter, search, setSearch,
    data: dash.data, details: dash.details, ensureDetail,
    openCaller, toggleCaller, patientId, setPatientId,
    lang, setLang,
    callIndex, pickCall: (id, i) => setCallIndex((s) => ({ ...s, [id]: i })),
    showAll, showEarlier: (key) => setShowAll((s) => ({ ...s, [key]: true })),
    deciding, decide, callingId, callNow,
    callerDetails: dash.details, ensureCaller: ensureDetail, updateCallNotes: dash.updateCallNotes, callerLang: lang, setCallerLang: setLang,
    callerFilter: filter, setCallerFilter: setFilter, selectedCaller, setSelectedCaller,
    openApprove: (id) => setApproving((dash.data.callers || []).find(c => c.id === id)),
    goView, switchPanel,
  };

  return (
    <DashContext.Provider value={ctx}>
      <div className="app">
        <Sidebar />
        <main className="main">
          <PageHead onSignOut={requestSignOut} />
          {view === "home" && signedIn && <HomeView />}
          {view === "patient-management" && signedIn && <PatientManagementView />}
          {view === "patient-categories" && signedIn && <PatientCategoriesView />}
          {view === "people" && <PeopleView />}
          {view === "patients" && <PatientsView />}
          {view === "reminders" && <RemindersView />}
          {view === "calendar" && <CalendarView />}
          {view === "outbound-import" && <OutboundView />}
          {view === "answers" && <AnswersView />}
          {view.includes(":") && signedIn && (view === "opd:new" ? <NewCallersView /> : view === "opd:answers" ? <AnswersView /> : view === "opd:replies" ? <AgentRepliesView /> : view === "campaigns:bulk" ? <CampaignView /> : view === "campaigns:overview" ? <OverviewView /> : <StagesView key={view} route={view} />)}
        </main>
      </div>

      {!signedIn && <Login askApi={!hasConfiguredApi()} defaultApi={auth.base} message={loginMsg} onSubmit={login} />}
      {approving && <div className="overlay show"><form className="modal-card" onSubmit={async e => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget));
        const age = f.age === "" ? null : Number(f.age);
        const dob = f.dob || null;
        if (age == null && !dob) { alert("Enter an age or a date of birth."); return; }
        if (await decide(approving.id, "approved", { name: f.name.trim(), age, location: f.location.trim(), date_of_birth: dob, preferred_language: f.lang || null, updated_by: panel === "doctor" ? "Dr. Pushpak Samal" : "Clinic Assistant" })) setApproving(null);
      }}>
        <h2>Approve {approving.name || "this person"}</h2>
        <p className="modal-sub">Check the details. A patient record is created from them. The name and age are used to verify this person on later calls. Date of birth is optional: when added, the age is calculated from it.</p>
        <label>Full name<input className="field" name="name" defaultValue={approving.name || ""} required /></label>
        <label>Age (years)<input className="field" name="age" type="number" min="0" max="120" defaultValue={approving.age ?? ""} /></label>
        <label>Location / area<input className="field" name="location" maxLength="200" defaultValue={approving.location || ""} /></label>
        <label>Date of birth (optional)<input className="field" name="dob" type="date" defaultValue={approving.date_of_birth || (dash.data.callbacks || []).find(c => c.phone === approving.phone && c.date_of_birth)?.date_of_birth || ""} /></label>
        <label>Preferred language<select className="field" name="lang"><option value="">Not set</option><option value="en">English</option><option value="hi">Hindi</option><option value="or">Odia</option></select></label>
        <div className="modal-actions"><button className="btn ghost" type="button" onClick={() => setApproving(null)}>Cancel</button><button className="btn brand" disabled={deciding === approving.id}>Approve person</button></div>
      </form></div>}
      <div className={"toast" + (toastState.show ? " show" : "") + (toastState.bad ? " bad" : "")} role="status">
        {toastState.msg}
      </div>
    </DashContext.Provider>
  );
}
