import { useEffect, useRef, useState } from "react";
import { Stethoscope } from "lucide-react";

export default function Login({ askApi, defaultApi, message, onSubmit }) {
  const [key, setKey] = useState("");
  const [base, setBase] = useState(defaultApi || "");
  const [err, setErr] = useState(message || "");
  const [busy, setBusy] = useState(false);
  const keyRef = useRef(null);

  useEffect(() => { setErr(message || ""); }, [message]);
  useEffect(() => { keyRef.current?.focus(); }, []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const problem = await onSubmit(key.trim(), base);
    setBusy(false);
    if (problem) setErr(problem);
    else setKey("");
  }

  return (
    <div className="overlay show">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <div className="brand-icon"><Stethoscope size={21} /></div>
          <div><b>Clinic Desk</b><span>Voice dashboard</span></div>
        </div>
        <h2>Staff sign in</h2>
        <p>Enter the clinic admin key to open the dashboard.</p>
        <label htmlFor="keyInput">Admin key</label>
        <input ref={keyRef} className="field" id="keyInput" type="password" autoComplete="current-password"
               placeholder="ADMIN_API_KEY" required value={key} onChange={(e) => setKey(e.target.value)} />
        {askApi && (
          <>
            <label htmlFor="apiInput">Server address</label>
            <input className="field" id="apiInput" type="url" placeholder="https://xxxx.ngrok-free.app"
                   required value={base} onChange={(e) => setBase(e.target.value)} />
          </>
        )}
        <div className="err">{err}</div>
        <button className="btn brand block" type="submit" disabled={busy}>
          {busy ? "Connecting…" : "Open dashboard"}
        </button>
      </form>
    </div>
  );
}