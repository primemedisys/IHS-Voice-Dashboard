import { CalendarDays } from "lucide-react";
import { useDash } from "../context.js";
import { fmtDateTime, fmtPhone, label, matchesSearch } from "../utils.js";
import EmptyState from "./EmptyState.jsx";

export default function RemindersView() {
  const { data, search, callNow, callingId } = useDash();
  const rows = (data.reminders || []).filter((r) => matchesSearch(r, ["name", "phone", "status", "feeling_note", "summary"], search));

  if (!rows.length) {
    return <EmptyState icon={<CalendarDays size={28} />} title="No reminder calls" text="Import an Excel sheet of appointments to schedule reminder calls." />;
  }

  return (
    <div className="card table-wrap">
      <table>
        <thead>
          <tr><th>Patient</th><th>Appointment</th><th>Status</th><th className="r-attempts">Attempts</th><th className="r-said">What the patient said</th><th></th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                <div className="t-name">{r.name || "Unknown"}</div>
                <div className="sub">{fmtPhone(r.phone)}</div>
                <div className="sub said">{r.feeling_note || r.summary || "–"}</div>
              </td>
              <td>{fmtDateTime(r.appointment_at)}</td>
              <td><span className={"badge " + r.status}>{label(r.status)}</span></td>
              <td className="r-attempts">{r.attempts}</td>
              <td className="r-said">{r.feeling_note || r.summary || "–"}</td>
              <td style={{ textAlign: "right" }}>
                <button className="btn brand sm" disabled={r.status === "calling" || callingId === r.id} onClick={() => callNow(r.id)}>📞 Call now</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
