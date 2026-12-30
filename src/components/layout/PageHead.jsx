import { ArrowLeft, LogOut, RefreshCw, Search } from "lucide-react";
import { useDash } from "../../context.js";
import { VIEW_META } from "../../viewMeta.js";

export default function PageHead({ onSignOut }) {
  const { view, panel, search, setSearch, load, goView } = useDash();
  const [title, sub] = VIEW_META[view] || ["Clinic Desk", ""];
  const doctor = panel === "doctor";
  const hideSearch = view === "home" || view === "patient-management" || view === "patient-categories" || view === "answers" || view === "opd:replies" || view === "outbound-import" || view === "stages" || view === "campaigns:bulk" || view === "campaigns:overview" || view === "calendar";

  return (
    <header className="page-head">
      <div className="page-title">
        {["opd:replies", "opd:answers", "opd:new", "patient-management", "patient-categories"].includes(view) && (
          <button className="back-home" onClick={() => goView("home")}>
            <ArrowLeft size={15} /> Back to Home
          </button>
        )}
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      <div className="head-tools">
        {!hideSearch && (
          <div className="search-wrap">
            <span><Search size={15} /></span>
            <input type="search" placeholder="Search name or phone" autoComplete="off"
                   value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        )}
        <span className="role-chip">{doctor ? "Doctor" : "Assistant"}</span>
        <button className="icon-btn" title="Refresh" onClick={() => load(true)}><RefreshCw size={15} /></button>
        <button className="icon-btn" title="Sign out" onClick={onSignOut}><LogOut size={15} /></button>
      </div>
    </header>
  );
}
