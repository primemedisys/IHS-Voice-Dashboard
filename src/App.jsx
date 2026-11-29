import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createApi } from "./api.js";
import AnswersView from "./components/AnswersView.jsx";
import Login from "./components/Login.jsx";
import OutboundView from "./components/OutboundView.jsx";
import PageHead from "./components/PageHead.jsx";
import PatientsView from "./components/PatientsView.jsx";
import PeopleView from "./components/PeopleView.jsx";
import RemindersView from "./components/RemindersView.jsx";
import Sidebar from "./components/Sidebar.jsx";
import { clearKey, configuredApiBase, hasConfiguredApi, loadKey, resolveApiBase, saveApiBase, saveKey } from "./config.js";
import { DashContext } from "./context.js";
import { useDashboard } from "./hooks/useDashboard.js";

const DOCTOR_VIEWS = ["answers", "outbound-import"];

export default function App() {
  const [auth, setAuth] = useState(() => ({ key: loadKey(), base: resolveApiBase() }));
  const [loginMsg, setLoginMsg] = useState("");
  const [view, setView] = useState("people");
  const [panel, setPanel] = useState("assistant"); // assistant | doctor
  const [filter, setFilter] = useState("open");    // open | approved | declined | all
  const [search, setSearch] = useState("");
  const [openCaller, setOpenCaller] = useState(null);
  const [patientId, setPatientId] = useState(null);
  const [lang, setLang] = useState("en");          // en | orig
  const [callIndex, setCallIndex] = useState({});
  const [showAll, setShowAll] = useState({});
  const [deciding, setDeciding] = useState(null);
  const [callingId, setCallingId] = useState(null);
  const [toastState, setToastState] = useState({ msg: "", bad: false, show: false });

  const guardRef = useRef(null);       // AnswersView registers an "unsaved edit?" check here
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

  const canLeave = useCallback(() => (guardRef.current ? guardRef.current() : true), []);
  const registerGuard = useCallback((fn) => { guardRef.current = fn; }, []);

  const signOut = useCallback((msg = "") => {
    clearKey();
    setAuth((a) => ({ ...a, key: "" }));
    reset();
    setOpenCaller(null);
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
    setView(next);
    if (next === "patients") setPatientId(null);
  };
  const switchPanel = (next) => {
    if (next !== panel && !canLeave()) return;
    setPanel(next);
    if (next !== "doctor" && DOCTOR_VIEWS.includes(view)) setView("people");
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

  const decide = async (id, status) => {
    if (status === "declined" &&
        !confirm("Decline this person?\n\nTheir name, transcript and personal details are removed. The phone number and call counters stay.")) return;
    setDeciding(id);
    try {
      const res = await api.post(`/staff/callers/${id}/status`, { status });
      if (status === "approved") {
        toast(res.patient_created ? "Approved · patient record created ✓" : "Approved · " + (res.note || "no patient record yet"));
      } else {
        toast("Declined · personal data removed");
      }
      dropDetail(id);
      setOpenCaller(null);
      await load();
    } catch (err) {
      if (err.status !== 401) toast(err.message, true);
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
    api, toast, load, registerGuard,
    view, panel, filter, setFilter, search, setSearch,
    data: dash.data, details: dash.details, ensureDetail,
    openCaller, toggleCaller, patientId, setPatientId,
    lang, setLang,
    callIndex, pickCall: (id, i) => setCallIndex((s) => ({ ...s, [id]: i })),
    showAll, showEarlier: (key) => setShowAll((s) => ({ ...s, [key]: true })),
    deciding, decide, callingId, callNow,
    goView, switchPanel,
  };

  return (
    <DashContext.Provider value={ctx}>
      <div className="app">
        <Sidebar />
        <main className="main">
          <PageHead onSignOut={requestSignOut} />
          {view === "people" && <PeopleView />}
          {view === "patients" && <PatientsView />}
          {view === "reminders" && <RemindersView />}
          {view === "outbound-import" && <OutboundView />}
          {view === "answers" && <AnswersView />}
          <p className="foot">
            Approve = the person becomes a confirmed patient · Decline = personal data is removed, the number is kept.<br />
            Live data from the voice agent · auto-refresh every 20 seconds.
          </p>
        </main>
      </div>

      {!signedIn && <Login askApi={!hasConfiguredApi()} defaultApi={auth.base} message={loginMsg} onSubmit={login} />}
      <div className={"toast" + (toastState.show ? " show" : "") + (toastState.bad ? " bad" : "")} role="status">
        {toastState.msg}
      </div>
    </DashContext.Provider>
  );
}