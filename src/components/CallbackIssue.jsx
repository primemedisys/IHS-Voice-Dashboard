import { useEffect, useRef, useState } from "react";
import { useDash } from "../context.js";
import { getCallbackTranslation } from "../callback-translation.js";
import "./callback-issue.css";

export default function CallbackIssue({ id, text, fallback = "–" }) {
  const { api } = useDash();
  const [result, setResult] = useState(null);
  const [visible, setVisible] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [retry, setRetry] = useState(0);
  const container = useRef(null);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "200px" });
    if (container.current) observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    setResult(null);
    setShowOriginal(false);
    if (visible && id != null && typeof text === "string" && text.trim()) {
      getCallbackTranslation(api, id, text)
        .then((english) => { if (active) setResult({ id, text, english }); })
        .catch(() => { if (active) setResult({ id, text, failed: true }); });
    }
    return () => { active = false; };
  }, [api, id, text, visible, retry]);

  const current = result?.id === id && result?.text === text ? result : null;
  if (typeof text !== "string" || !text.trim()) return <span ref={container}>{fallback}</span>;
  if (!current?.english) return <span ref={container} className="callback-issue">
    <span>{text}</span>
    <span className="callback-issue-meta">
      {current?.failed || id == null ? "English translation unavailable — original shown" : "English translation pending"}
      {current?.failed && <button type="button" onClick={() => setRetry((n) => n + 1)}>Retry</button>}
    </span>
  </span>;
  return <span ref={container} className="callback-issue">
    <span>{current.english}</span>
    <span className="callback-issue-meta">
      AI English — verify before clinical decisions
      {current.english !== text && <button type="button" aria-expanded={showOriginal} onClick={() => setShowOriginal((v) => !v)}>
        {showOriginal ? "Hide original" : "View original"}
      </button>}
    </span>
    {showOriginal && current.english !== text && <span className="callback-issue-original">{text}</span>}
  </span>;
}
