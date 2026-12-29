import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity, AlertTriangle, ArrowDownLeft, ArrowUpRight, CalendarClock,
  CheckCircle2, Clock3, Megaphone, Phone, PhoneCall, RefreshCw, Users, XCircle,
} from "lucide-react";
import { useDash } from "../context.js";
import "../overview.css";
import { fmtDateTime, label } from "../utils.js";
import { activityForDirection } from "../overview-activity.js";
import CallbackIssue from "./CallbackIssue.jsx";

const PERIODS = [
  ["day", "Day"],
  ["week", "Week"],
  ["month", "Month"],
];

const EMPTY = {
  summary: { total_calls: 0, inbound_calls: 0, outbound_calls: 0, answered_calls: 0 },
  outcomes: { connected: 0, missed: 0, failed: 0 },
  follow_ups: { pending_count: 0, items: [] },
  clinical_alerts: { count: 0, items: [] },
  recent_activity: [],
  recent_activity_by_type: null,
};

const greeting = () => {
  const hour = new Date(Date.now() + 330 * 60000).getUTCHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};

function StatCard({ icon, title, value, detail, tone }) {
  return (
    <div className="ov-stat">
      <div className="ov-stat-top"><span>{title}</span><span className={"ov-ico " + (tone || "")}>{icon}</span></div>
      <div className="ov-stat-value">{value}</div>
      <div className={"ov-stat-detail " + (tone || "")}>{detail}</div>
    </div>
  );
}

/** Clinic overview: period switch, call outcomes donut, follow-ups and recent activity. */
export default function OverviewView() {
  const { api, toast, data, goView } = useDash();
  const [period, setPeriod] = useState("day");
  const [activityType, setActivityType] = useState("inbound");
  const [analytics, setAnalytics] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState("");
  const hasLoaded = useRef(false);
  const requestId = useRef(0);

  const load = useCallback(async (manual = false) => {
    const request = ++requestId.current;
    // First load shows the full loader; later switches just spin a small indicator.
    if (manual) setRefreshing(true);
    else if (hasLoaded.current) setSwitching(true);
    else setLoading(true);
    setError("");
    try {
      const result = await api.get(`/staff/overview/analytics?period=${period}`);
      if (request !== requestId.current) return;
      setAnalytics({
        ...EMPTY,
        ...result,
        summary: { ...EMPTY.summary, ...(result.summary || {}) },
        outcomes: { ...EMPTY.outcomes, ...(result.outcomes || {}) },
        follow_ups: { ...EMPTY.follow_ups, ...(result.follow_ups || {}) },
        clinical_alerts: { ...EMPTY.clinical_alerts, ...(result.clinical_alerts || {}) },
        recent_activity: result.recent_activity || [],
        recent_activity_by_type: result.recent_activity_by_type || null,
      });
      hasLoaded.current = true;
      if (manual) toast("Overview refreshed");
    } catch (err) {
      if (request !== requestId.current) return;
      setError(err.message || "Could not load the overview.");
      if (manual && err.status !== 401) toast(err.message || "Refresh failed", true);
    } finally {
      if (request === requestId.current) {
        setLoading(false);
        setSwitching(false);
        setRefreshing(false);
      }
    }
  }, [api, period, toast]);

  useEffect(() => { load(); }, [load]); // eslint-disable-line react-hooks/exhaustive-deps

  const reminders = data.reminders || [];
  const pendingReminders = reminders.filter((r) => r.status === "pending").length;
  const doneReminders = reminders.filter((r) => ["completed", "confirmed"].includes(r.status)).length;
  const followTotal = pendingReminders + doneReminders;
  const coverage = followTotal ? Math.round((doneReminders / followTotal) * 100) : 0;

  const { summary, outcomes, follow_ups: followUps, clinical_alerts: alerts } = analytics;
  const activities = activityForDirection(analytics, activityType);

  const voice = useMemo(() => {
    const connected = outcomes.connected || 0;
    const missed = outcomes.missed || 0;
    const failed = outcomes.failed || 0;
    const total = connected + missed + failed;
    const pct = (n) => (total ? (n / total) * 100 : 0);
    const ring = total
      ? `conic-gradient(#159b8e 0 ${pct(connected)}%,#e6ae55 ${pct(connected)}% ${pct(connected) + pct(missed)}%,#d87570 ${pct(connected) + pct(missed)}% 100%)`
      : "#e6ebed";
    return { connected, missed, failed, total, ring };
  }, [outcomes]);

  return (
    <div className="ov-page">
      <div className="ov-toolbar">
        <div>
          <h2>{greeting()}, Doctor</h2>
          <p>Here is your patient care activity at a glance.</p>
        </div>
        <div className="ov-toolbar-right">
          <span className="ov-range">{PERIODS.find(([v]) => v === period)?.[1]} · Live overview</span>
          <span className="ov-indicator" aria-hidden={!switching}>
            {switching && <RefreshCw size={13} className="ov-spin" />}
          </span>
          <div className="ov-period">
            {PERIODS.map(([value, text]) => (
              <button key={value} className={period === value ? "active" : ""}
                      onClick={() => setPeriod(value)} disabled={loading}>
                {text}
              </button>
            ))}
          </div>
          <button className="btn ghost sm" onClick={() => load(true)} disabled={loading || refreshing}
                  title="Refresh overview">
            <RefreshCw size={14} className={refreshing ? "ov-spin" : ""} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="ov-error">
          <AlertTriangle size={16} /> <span>{error}</span>
          <button onClick={() => load()}>Try again</button>
        </div>
      )}

      {loading ? (
        <div className="ov-loading"><RefreshCw size={18} className="ov-spin" /> Loading clinic analytics…</div>
      ) : (
        <>
          <div className="ov-stats">
            <StatCard icon={<Users size={17} />} title="Total patients" value={(data.patients || []).length}
                      detail="Registered patients" />
            <StatCard icon={<Phone size={17} />} title="Calls this period" value={summary.total_calls}
                      detail={`${summary.answered_calls} connected`} />
            <StatCard icon={<CalendarClock size={17} />} title="Upcoming reminders" value={pendingReminders}
                      detail="Waiting to be called" />
            <StatCard icon={<PhoneCall size={17} />} title="Pending callbacks" value={followUps.pending_count}
                      detail={`${alerts.count} require attention`} tone={alerts.count ? "warn" : ""} />
          </div>

          <div className="ov-two">
            <div className="card ov-card">
              <h3>AI Voice Activity</h3>
              <div className="ov-voice">
                <div className="ov-donut" style={{ background: voice.ring }}>
                  <div className="ov-donut-center">
                    <div className="ov-donut-total">{voice.total}</div>
                    <div className="ov-donut-caption">Total calls</div>
                  </div>
                </div>
                <div className="ov-legend">
                  <div className="ov-legend-row"><span><i className="ov-dot connected" />Connected</span><b>{voice.connected}</b></div>
                  <div className="ov-legend-row"><span><i className="ov-dot missed" />Missed</span><b>{voice.missed}</b></div>
                  <div className="ov-legend-row"><span><i className="ov-dot failed" />Failed</span><b>{voice.failed}</b></div>
                  <div className="ov-footnote">Call outcomes · {PERIODS.find(([v]) => v === period)?.[1]}</div>
                </div>
              </div>
              <div className="ov-line"><span><ArrowDownLeft size={14} /> Inbound calls</span><b>{summary.inbound_calls}</b></div>
              <div className="ov-line"><span><ArrowUpRight size={14} /> Outbound calls</span><b>{summary.outbound_calls}</b></div>
            </div>

            <div className="card ov-card">
              <h3>Patient Follow-up Coverage</h3>
              <div className="ov-coverage">{coverage}%</div>
              <div className="ov-small">Reminders completed</div>
              <div className="ov-progress"><span style={{ width: `${coverage}%` }} /></div>
              <div className="ov-key">
                <span><i className="ov-dot connected" />Completed {doneReminders}</span>
                <span><i className="ov-dot pending" />Pending {pendingReminders}</span>
              </div>
              <div className="ov-line"><span><CheckCircle2 size={14} /> Reminders completed</span><b>{doneReminders}</b></div>
              <div className="ov-line"><span><Clock3 size={14} /> Reminders pending</span><b className="warn">{pendingReminders}</b></div>
            </div>
          </div>

          <div className="card ov-card ov-alerts">
            <div className="ov-head">
              <h3>Clinical Alerts &amp; Escalations</h3>
              <span className="ov-pill">{alerts.count} require attention</span>
            </div>
            {alerts.items.length === 0 && <p className="ov-empty">No urgent clinical alerts.</p>}
            {alerts.items.map((item) => (
              <div className="ov-alert" key={item.id}>
                <div className={"ov-alert-icon " + (item.urgency === "emergency" ? "" : "high")}><AlertTriangle size={14} /></div>
                <div className="ov-alert-body">
                  <div className="ov-alert-name">
                    {item.name || "Patient"}
                    <span className={"ov-urgency " + (item.urgency || "")}>{label(item.urgency || "review")}</span>
                  </div>
                  <div className="ov-alert-desc"><CallbackIssue id={item.id} text={item.issue} fallback="Patient needs a callback." /></div>
                  <div className="ov-alert-meta">{fmtDateTime(item.created_at)} · Staff follow-up</div>
                </div>
                <button className="btn ghost sm" onClick={() => goView("clinic:callbacks")}>Review</button>
              </div>
            ))}
          </div>

          <div className="card ov-card ov-activity-card">
            <div className="ov-head ov-activity-head">
              <div className="ov-activity-heading">
                <span className="ov-activity-heading-icon"><Activity size={18} /></span>
                <div>
                  <h3>Recent Patient Activity</h3>
                  <p>A quick view of your patient calls</p>
                </div>
              </div>
              <button className="btn ghost sm" onClick={() => goView("clinic:callbacks")}>View callbacks</button>
            </div>
            <div className="ov-activity-toolbar">
              <div className="ov-activity-filter" role="group" aria-label="Filter recent patient activity">
                <button type="button" className={activityType === "inbound" ? "active" : ""}
                        aria-pressed={activityType === "inbound"} onClick={() => setActivityType("inbound")}>
                  <span className="ov-filter-icon"><ArrowDownLeft size={15} /></span>
                  <span>Inbound calls</span>
                  <span className="ov-filter-count">{summary.inbound_calls}</span>
                </button>
                <button type="button" className={activityType === "outbound" ? "active" : ""}
                        aria-pressed={activityType === "outbound"} onClick={() => setActivityType("outbound")}>
                  <span className="ov-filter-icon"><ArrowUpRight size={15} /></span>
                  <span>Outbound calls</span>
                  <span className="ov-filter-count">{summary.outbound_calls}</span>
                </button>
              </div>
              <span className="ov-activity-caption">
                {PERIODS.find(([value]) => value === period)?.[1]} · Latest {activities.length} shown
              </span>
            </div>
            <div aria-live="polite">
              {activities.length === 0 ? (
                <div className="ov-activity-empty">
                  <span className="ov-activity-empty-icon"><PhoneCall size={19} /></span>
                  <div>
                    <strong>No {activityType} calls to show</strong>
                    <p>Recent {activityType} calls for this period will appear here.</p>
                  </div>
                </div>
              ) : (
                <div className="ov-activity-list">
                  {activities.map((item, index) => (
                    <div className="ov-activity" key={`${item.type}-${index}`}>
                      <div className={"ov-avatar " + item.type}>
                        {item.type === "inbound" ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                      </div>
                      <div className="ov-activity-body">
                        <div className="ov-activity-name">{item.name || "Patient"}</div>
                        <div className="ov-activity-desc">{item.description || "Call activity"}</div>
                      </div>
                      <span className={"badge " + (item.status || "open")}>{label(item.status || "open")}</span>
                      <span className="ov-activity-time">{fmtDateTime(item.created_at)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="ov-actions">
            <button className="btn brand" onClick={() => goView("campaigns:bulk")}><Megaphone size={15} /> Create campaign</button>
            <button className="btn ghost" onClick={() => goView("clinic:callbacks")}><PhoneCall size={15} /> View callbacks</button>
          </div>
        </>
      )}
    </div>
  );
}
