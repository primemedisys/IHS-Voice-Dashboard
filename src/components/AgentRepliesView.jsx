// import { useCallback, useEffect, useMemo, useState } from "react";
// import { Languages, MessageSquareText, Plus, RefreshCw, Save, Search, Trash2 } from "lucide-react";
// import { useDash } from "../context.js";
// import { fmtDateTime } from "../utils.js";

// const LANGS = [
//   { code: "en", name: "English" },
//   { code: "hi", name: "हिंदी" },
//   { code: "or", name: "ଓଡ଼ିଆ" },
// ];

// const GROUPS = [
//   {
//     title: "Greeting & new callers",
//     keys: [
//       "greeting",
//       "greeting_existing",
//       "ask_identity",
//       "new_ask_name",
//       "new_ask_age",
//       "ask_name",
//       "ask_age",
//       "ask_how_help",
//       "someone_else_answering",
//     ],
//   },
//   {
//     title: "Identity verification",
//     keys: [
//       "verify_ask_name",
//       "verify_ask_age",
//       "confirm_age",
//       "age_retry",
//       "verified",
//       "verify_retry",
//       "identity_failed_offer",
//       "identity_refused",
//       "verify_failed",
//     ],
//   },
//   {
//     title: "Booking & callback slots",
//     keys: [
//       "offer_booking",
//       "offer_unclear",
//       "reask_offer",
//       "no_booking",
//       "ask_slot",
//       "ask_slot_again",
//       "ask_slot_day",
//       "ask_slot_time",
//       "slot_closed_day",
//       "slot_outside_hours",
//       "slot_past",
//       "slot_availability",
//       "slot_saved",
//       "slot_saved_flexible",
//       "close_team_will_call",
//       "ask_anything_else",
//       "goodbye_final",
//     ],
//   },
//   {
//     title: "Transfer, safety & call handling",
//     keys: [
//       "medical_advice_decline",
//       "emergency_transfer",
//       "transfer_failed",
//       "receptionist_connecting",
//       "assistant_unavailable",
//       "clinic_closed_now",
//       "not_understood",
//       "error",
//       "filler_empathy",
//       "filler_details",
//       "filler_question",
//     ],
//   },
// ];

// const REPLY_INFO = {
//   greeting: {
//     label: "New caller greeting",
//     what: "First line for a new caller. Asks for their name.",
//   },
//   greeting_existing: {
//     label: "Returning caller greeting",
//     what: "First line for a known patient. Confirms you are speaking with them.",
//     placeholders: ["name"],
//   },
//   ask_identity: {
//     label: "Ask name and age together",
//     what: "When both the caller's name and age are still needed.",
//   },
//   new_ask_name: {
//     label: "New caller — ask name",
//     what: "After the greeting, when the name is still missing.",
//   },
//   new_ask_age: {
//     label: "New caller — ask age",
//     what: "After the name, when the age is still missing.",
//   },
//   ask_name: {
//     label: "Ask name (age already known)",
//     what: "When only the name is missing.",
//   },
//   ask_age: {
//     label: "Ask age (name already known)",
//     what: "When only the age is missing.",
//   },
//   ask_how_help: {
//     label: "Ask how to help",
//     what: "After a new caller's age is confirmed.",
//   },
//   someone_else_answering: {
//     label: "Someone else answered",
//     what: "When the person who answered is not the patient.",
//   },
//   verify_ask_name: {
//     label: "Verification — ask full name",
//     what: "Existing caller verification, step 1.",
//   },
//   verify_ask_age: {
//     label: "Verification — ask age",
//     what: "Existing caller verification, step 2.",
//   },
//   confirm_age: {
//     label: "Confirm age",
//     what: "Reads the caller's age back once to confirm it.",
//     placeholders: ["age"],
//   },
//   age_retry: {
//     label: "Age not clear — ask again",
//     what: "When the caller's age could not be understood, or the caller corrected it.",
//   },
//   verified: {
//     label: "Verified — start helping",
//     what: "After the caller's name and age match the patient record.",
//     placeholders: ["first_name"],
//   },
//   verify_retry: {
//     label: "Verification failed — retry once",
//     what: "First mismatch; asks for full name and age again. Do not reveal whether a patient record exists.",
//   },
//   identity_failed_offer: {
//     label: "Verification failed — callback offer",
//     what: "After two mismatches. Share no patient details; offer a callback or the receptionist.",
//   },
//   identity_refused: {
//     label: "Caller declines verification",
//     what: "When the caller will not share name or age. Share no patient details; offer the receptionist.",
//   },
//   verify_failed: {
//     label: "Verification locked — no patient details",
//     what: "If an unverified caller asks for patient information. General clinic information or a callback only.",
//   },
//   offer_booking: {
//     label: "Offer appointment booking",
//     what: "Asks whether the caller wants to book and be connected to the doctor's assistant.",
//   },
//   offer_unclear: {
//     label: "Booking answer unclear",
//     what: "When the caller's answer to the booking offer is not clear.",
//   },
//   reask_offer: {
//     label: "Re-ask booking offer",
//     what: "Short reminder asking whether they want an appointment.",
//   },
//   no_booking: {
//     label: "Decline booking",
//     what: "When the caller does not want an appointment.",
//   },
//   ask_slot: {
//     label: "Ask callback day and time",
//     what: "Starts collecting a preferred slot for the team to call back and fix the appointment.",
//   },
//   ask_slot_again: {
//     label: "Slot unclear — ask again",
//     what: "When the preferred slot was not understood, or the caller asked about availability.",
//   },
//   ask_slot_day: {
//     label: "Ask day only",
//     what: "When the time is known but the day is missing.",
//   },
//   ask_slot_time: {
//     label: "Ask time only",
//     what: "When the day is known but the time is missing.",
//   },
//   slot_closed_day: {
//     label: "Slot on a closed day",
//     what: "When the requested day is closed (the clinic is closed on Sundays); asks for another day.",
//   },
//   slot_outside_hours: {
//     label: "Slot outside clinic hours",
//     what: "Asks for a time within clinic hours (currently 10 AM–6 PM, Monday to Saturday).",
//   },
//   slot_past: {
//     label: "Slot in the past",
//     what: "When the requested time has already passed.",
//   },
//   slot_availability: {
//     label: "Asked about availability",
//     what: "The agent cannot check availability; the team will confirm.",
//   },
//   slot_saved: {
//     label: "Slot request saved",
//     what: "Confirms the requested slot and asks if anything else is needed.",
//     placeholders: ["slot"],
//   },
//   slot_saved_flexible: {
//     label: "Flexible request saved",
//     what: "When no exact slot was chosen; the team will call to confirm a suitable time.",
//   },
//   close_team_will_call: {
//     label: "Close — team will call",
//     what: "Politely ends the call after noting the callback request.",
//   },
//   ask_anything_else: {
//     label: "Ask anything else",
//     what: "After a request is saved, before ending the call.",
//   },
//   goodbye_final: {
//     label: "Final goodbye",
//     what: "Last line when the call ends.",
//   },
//   medical_advice_decline: {
//     label: "Medical advice declined",
//     what: "The agent cannot give medical advice; notes the question for the doctor.",
//   },
//   emergency_transfer: {
//     label: "Emergency — connecting doctor",
//     what: "For urgent or emergency phrases; asks the caller to stay on the line while connecting the doctor.",
//   },
//   transfer_failed: {
//     label: "Emergency transfer failed",
//     what: "Doctor unavailable; notes details, promises a callback, and advises emergency services if life-threatening.",
//   },
//   receptionist_connecting: {
//     label: "Connecting to receptionist",
//     what: "When the call is being transferred to the receptionist.",
//   },
//   assistant_unavailable: {
//     label: "Assistant unavailable",
//     what: "The doctor's assistant is unavailable; asks for a day and time to book.",
//   },
//   clinic_closed_now: {
//     label: "Clinic closed now",
//     what: "Cannot connect right now; asks for a day and time to book a callback.",
//   },
//   not_understood: {
//     label: "Not understood",
//     what: "When the caller's reply could not be understood; asks them to repeat.",
//   },
//   error: {
//     label: "Technical error",
//     what: "When something fails; asks the caller to call again shortly.",
//   },
//   filler_empathy: {
//     label: "Filler — empathy",
//     what: "Brief line while noting something difficult or uncomfortable.",
//   },
//   filler_details: {
//     label: "Filler — noting details",
//     what: "Brief line while noting the caller's details.",
//   },
//   filler_question: {
//     label: "Filler — checking a question",
//     what: "Brief line while looking up or checking something.",
//   },
// };

// const KNOWN_KEYS = GROUPS.flatMap((group) => group.keys);

// function prettyKey(key) {
//   return String(key || "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
// }

// function infoFor(key) {
//   const known = REPLY_INFO[key];
//   if (known) return { placeholders: [], ...known };
//   return {
//     label: prettyKey(key),
//     what: "Extra saved reply key. The agent only uses it if the call code refers to this exact key.",
//     placeholders: [],
//   };
// }

// function entryFor(value, key) {
//   return value && typeof value === "object" && value[key] && typeof value[key] === "object"
//     ? value[key]
//     : null;
// }

// function variantsFor(value, key, lang) {
//   const entry = entryFor(value, key);
//   if (!entry || Array.isArray(entry)) return [""];
//   const raw = entry[lang];
//   if (typeof raw === "string") return [raw];
//   if (Array.isArray(raw)) {
//     const list = raw.map((item) => (typeof item === "string" ? item : ""));
//     return list.length ? list : [""];
//   }
//   return [""];
// }

// function serializeLang(original, variants) {
//   if (variants.length === 1 && (original == null || typeof original === "string")) return variants[0];
//   return variants;
// }

// function searchableText(value, key) {
//   const entry = entryFor(value, key);
//   if (!entry || Array.isArray(entry)) return "";
//   return Object.values(entry)
//     .flatMap((item) => (Array.isArray(item) ? item : typeof item === "string" ? [item] : []))
//     .join(" ");
// }

// function validateVariants(variants, placeholders) {
//   const cleaned = variants.map((text) => text.trim());
//   if (!cleaned.length || cleaned.some((text) => !text)) {
//     return { error: "Every variant needs text. Remove any empty variant before saving.", cleaned: null };
//   }

//   const allowedText = placeholders.map((name) => `{${name}}`).join(", ");
//   for (let i = 0; i < cleaned.length; i += 1) {
//     const text = cleaned[i];
//     const tokens = [...text.matchAll(/\{([^{}]*)\}/g)].map((match) => match[1]);
//     const leftover = text.replace(/\{[^{}]*\}/g, "");
//     if (/[{}]/.test(leftover)) {
//       return {
//         error: `Variant ${i + 1} has an unmatched or malformed placeholder. Use the exact placeholder shown above.`,
//         cleaned: null,
//       };
//     }

//     const unknown = tokens.find((token) => !placeholders.includes(token));
//     if (unknown !== undefined) {
//       return {
//         error: placeholders.length
//           ? `Variant ${i + 1} has an unknown placeholder {${unknown}}. Use only ${allowedText}.`
//           : `Variant ${i + 1} has a placeholder {${unknown}}, but this reply does not use any. Remove it.`,
//         cleaned: null,
//       };
//     }

//     const missing = placeholders.find((name) => !tokens.includes(name));
//     if (missing) {
//       return { error: `Variant ${i + 1} must include {${missing}}.`, cleaned: null };
//     }
//   }

//   return { error: "", cleaned };
// }

// export default function AgentRepliesView() {
//   const { api, toast, registerGuard, panel } = useDash();
//   const [config, setConfig] = useState(null);
//   const [activeKey, setActiveKey] = useState("greeting");
//   const [lang, setLang] = useState("en");
//   const [draft, setDraft] = useState([""]);
//   const [query, setQuery] = useState("");
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");
//   const [saving, setSaving] = useState(false);
//   const [formError, setFormError] = useState("");

//   const loadReplies = useCallback(async ({ announce = false } = {}) => {
//     setLoading(true);
//     if (!announce) setError("");
//     try {
//       const next = await api.get("/staff/config/fixed_replies");
//       if (!next.value || typeof next.value !== "object" || Array.isArray(next.value)) {
//         throw new Error("The saved replies have an invalid format.");
//       }
//       setConfig(next);
//       if (announce) toast("Saved replies reloaded");
//     } catch (err) {
//       const message = err.status === 401 ? "Please sign in again." : err.message;
//       if (announce) toast(message, true);
//       else setError(message);
//     } finally {
//       setLoading(false);
//     }
//   }, [api, toast]);

//   useEffect(() => { loadReplies(); }, [loadReplies]);

//   const savedVariants = useMemo(
//     () => (config ? variantsFor(config.value, activeKey, lang) : [""]),
//     [config, activeKey, lang]
//   );
//   const dirty = Boolean(config) && JSON.stringify(draft) !== JSON.stringify(savedVariants);

//   useEffect(() => {
//     if (config) setDraft(variantsFor(config.value, activeKey, lang));
//   }, [config, activeKey, lang]);

//   // Ask before leaving with an unsaved reply (sidebar, panel switch, sign-out, browser tab).
//   const leave = useCallback(() => {
//     if (saving) return false;
//     if (dirty && !confirm("Discard your unsaved reply changes?")) return false;
//     return true;
//   }, [dirty, saving]);

//   useEffect(() => {
//     registerGuard(leave);
//     return () => registerGuard(null);
//   }, [leave, registerGuard]);

//   useEffect(() => {
//     if (!dirty) return undefined;
//     const warn = (event) => { event.preventDefault(); event.returnValue = ""; };
//     window.addEventListener("beforeunload", warn);
//     return () => window.removeEventListener("beforeunload", warn);
//   }, [dirty]);

//   function chooseKey(key) {
//     if (key === activeKey || !leave()) return;
//     setFormError("");
//     setActiveKey(key);
//   }

//   function chooseLang(code) {
//     if (code === lang || !leave()) return;
//     setFormError("");
//     setLang(code);
//   }

//   function setVariant(index, text) {
//     setDraft((current) => current.map((item, i) => (i === index ? text : item)));
//     if (formError) setFormError("");
//   }

//   function addVariant() {
//     setDraft((current) => [...current, ""]);
//     setFormError("");
//   }

//   function removeVariant(index) {
//     setDraft((current) => (current.length <= 1 ? current : current.filter((_, i) => i !== index)));
//     if (formError) setFormError("");
//   }

//   function discardChanges() {
//     setDraft(savedVariants);
//     setFormError("");
//   }

//   function reloadSaved() {
//     if (!leave()) return;
//     setDraft(savedVariants);
//     setFormError("");
//     loadReplies({ announce: true });
//   }

//   async function saveReply(event) {
//     event.preventDefault();
//     const info = infoFor(activeKey);
//     const checked = validateVariants(draft, info.placeholders);
//     if (checked.error) {
//       setFormError(checked.error);
//       return;
//     }

//     setSaving(true);
//     setFormError("");
//     try {
//       const latest = await api.get("/staff/config/fixed_replies");
//       if (!latest.value || typeof latest.value !== "object" || Array.isArray(latest.value)) {
//         throw new Error("The saved replies have an invalid format.");
//       }
//       if (latest.version !== config.version) {
//         throw new Error("Replies changed elsewhere. Copy your draft, reload, and save again.");
//       }

//       const data = JSON.parse(JSON.stringify(latest.value));
//       const existing = data[activeKey];
//       if (existing != null && (typeof existing !== "object" || Array.isArray(existing))) {
//         throw new Error("This reply has an unexpected format in the saved data. Reload and try again.");
//       }
//       const nextEntry = existing ? { ...existing } : {};
//       nextEntry[lang] = serializeLang(nextEntry[lang], checked.cleaned);
//       data[activeKey] = nextEntry;

//       const saved = await api.put("/staff/config/fixed_replies", {
//         value: data,
//         updated_by: panel === "doctor" ? "Dr. Pushpak Samal" : "Clinic Assistant",
//       });
//       if (!saved?.value || typeof saved.value !== "object" || Array.isArray(saved.value)) {
//         throw new Error("The save response was invalid. Reload and check the reply.");
//       }
//       setConfig(saved);
//       setDraft(variantsFor(saved.value, activeKey, lang));
//       toast("Reply saved — live on next call");
//     } catch (err) {
//       if (err.status !== 401) setFormError(err.message);
//     } finally {
//       setSaving(false);
//     }
//   }

//   if (loading && !config) return <div className="card loading">Loading agent replies…</div>;
//   if (error || !config) {
//     return (
//       <div className="card empty">
//         <h3>Could not load agent replies</h3>
//         <p>{error || "Please try again."}</p>
//         <button className="btn brand sm" style={{ marginTop: 16 }} onClick={() => loadReplies()}>Try again</button>
//       </div>
//     );
//   }

//   const value = config.value || {};
//   const info = infoFor(activeKey);
//   const langName = LANGS.find((item) => item.code === lang)?.name || lang;
//   const q = query.trim().toLowerCase();
//   const extraKeys = Object.keys(value).filter((key) => !KNOWN_KEYS.includes(key)).sort();
//   const matched = (key) => {
//     if (!q) return true;
//     const item = infoFor(key);
//     return [key, item.label, item.what, searchableText(value, key)]
//       .join(" ")
//       .toLowerCase()
//       .includes(q);
//   };
//   const visibleGroups = GROUPS
//     .map((group) => ({ ...group, keys: group.keys.filter(matched) }))
//     .filter((group) => group.keys.length);
//   const visibleExtras = extraKeys.filter(matched);
//   if (visibleExtras.length) visibleGroups.push({ title: "Other saved keys", keys: visibleExtras });
//   const visibleCount = visibleGroups.reduce((count, group) => count + group.keys.length, 0);
//   const totalCount = KNOWN_KEYS.length + extraKeys.length;
//   const placeholderText = info.placeholders.length
//     ? info.placeholders.map((name) => `{${name}}`).join(", ")
//     : "";

//   return (
//     <>
//       <div className="stage-note">
//         Changes save straight to the live <code>bot_config</code> table and are kept in version history.
//         This page edits fixed reply text only — verification, consent, safety and booking logic stay unchanged.
//         Outbound reminder stage scripts are managed separately.
//       </div>

//       <div className="answers-top reply-top">
//         <div className="reply-top-info">
//           <MessageSquareText size={16} />
//           <b>{totalCount} replies</b>
//           <span>{visibleCount === totalCount ? "All reply keys" : `${visibleCount} of ${totalCount} shown`}</span>
//         </div>
//         <div className="reply-top-tools">
//           <span className="badge approved">Version {config.version}</span>
//           <button type="button" className="btn ghost sm" onClick={reloadSaved} disabled={loading || saving}>
//             <RefreshCw size={14} />{loading ? "Reloading…" : "Reload saved"}
//           </button>
//         </div>
//       </div>

//       <div className="replies-layout">
//         <aside className="reply-list-panel">
//           <div className="reply-search">
//             <Search size={15} />
//             <input
//               type="search"
//               placeholder="Search reply name or text"
//               aria-label="Search replies"
//               autoComplete="off"
//               value={query}
//               onChange={(event) => setQuery(event.target.value)}
//             />
//           </div>
//           <div className="reply-list-scroll">
//             {visibleCount === 0 && <div className="reply-empty">No replies match “{query.trim()}”.</div>}
//             {visibleGroups.map((group) => (
//               <section key={group.title} className="reply-group">
//                 <div className="reply-group-title">
//                   <span>{group.title}</span><span className="n">{group.keys.length}</span>
//                 </div>
//                 {group.keys.map((key) => {
//                   const item = infoFor(key);
//                   return (
//                     <button
//                       key={key}
//                       type="button"
//                       className={"reply-item" + (key === activeKey ? " active" : "")}
//                       aria-current={key === activeKey ? "true" : undefined}
//                       onClick={() => chooseKey(key)}
//                     >
//                       <span className="reply-item-label">{item.label}</span>
//                       <span className="reply-item-code">{key}</span>
//                     </button>
//                   );
//                 })}
//               </section>
//             ))}
//           </div>
//         </aside>

//         <section className="card reply-editor">
//           <div className="reply-editor-head">
//             <div>
//               <div className="reply-kicker">{activeKey}</div>
//               <h2>{info.label}</h2>
//               <p>{info.what}</p>
//             </div>
//             <Languages size={18} />
//           </div>

//           <div className="reply-editor-bar">
//             <div className="reply-lang-tabs" role="tablist" aria-label="Reply language">
//               {LANGS.map((item) => (
//                 <button
//                   key={item.code}
//                   type="button"
//                   role="tab"
//                   aria-selected={lang === item.code}
//                   className={lang === item.code ? "on" : ""}
//                   onClick={() => chooseLang(item.code)}
//                 >
//                   {item.name}
//                 </button>
//               ))}
//             </div>
//             <span className={dirty ? "reply-dirty" : "reply-saved"}>{dirty ? "Unsaved changes" : "Saved"}</span>
//           </div>

//           <div className={"reply-placeholder-note" + (placeholderText ? "" : " muted")}>
//             {placeholderText
//               ? <>Required in every variant: <code>{placeholderText}</code>. The agent fills this in at call time; do not translate or remove it.</>
//               : "No placeholders in this reply. Curly braces { } are not allowed."}
//           </div>

//           <form onSubmit={saveReply}>
//             <div className="reply-variants">
//               {draft.map((text, index) => {
//                 const fieldId = `reply-${activeKey}-${lang}-${index}`;
//                 return (
//                   <div className="reply-variant" key={index}>
//                     <div className="reply-variant-head">
//                       <label htmlFor={fieldId}>{langName} · Variant {index + 1}</label>
//                       {draft.length > 1 && (
//                         <button
//                           type="button"
//                           className="reply-remove"
//                           onClick={() => removeVariant(index)}
//                           title="Remove this variant"
//                         >
//                           <Trash2 size={13} /> Remove
//                         </button>
//                       )}
//                     </div>
//                     <textarea
//                       id={fieldId}
//                       className="field"
//                       value={text}
//                       placeholder={`Write variant ${index + 1} in ${langName}…`}
//                       onChange={(event) => setVariant(index, event.target.value)}
//                     />
//                   </div>
//                 );
//               })}
//             </div>

//             <button type="button" className="btn ghost sm reply-add" onClick={addVariant}>
//               <Plus size={14} /> Add variant
//             </button>
//             <p className="reply-hint">
//               The agent picks one variant at random per call. Add alternatives to vary the wording; keep one to always use the same line.
//             </p>

//             <div className="answer-error" role="alert">{formError}</div>
//             <div className="reply-actions">
//               <button type="button" className="btn ghost sm" onClick={discardChanges} disabled={!dirty || saving}>
//                 Discard changes
//               </button>
//               {/* <button type="submit" className="btn brand sm" disabled={!dirty || saving}>
//                 {saving ? "Saving…" : <><Save size={14} /> Save reply</>}
//               </button> */}
//               <button
//                 type="submit"
//                 className="btn brand sm reply-save-btn"
//                 disabled={!dirty || saving}
//               >
//                 {saving ? "Saving…" : "Save reply"}
//               </button>
//             </div>
//           </form>

//           <div className="reply-meta">
//             Last saved by <b>{config.updated_by || "—"}</b> · {fmtDateTime(config.updated_at)}
//           </div>
//         </section>
//       </div>
//     </>
//   );
// }



import { useCallback, useEffect, useMemo, useState } from "react";
import { Languages, MessageSquareText, RefreshCw, Save, Search } from "lucide-react";
import { useDash } from "../context.js";
import { fmtDateTime } from "../utils.js";

const LANGS = [
  { code: "en", name: "English" },
  { code: "hi", name: "हिंदी" },
  { code: "or", name: "ଓଡ଼ିଆ" },
];

const GROUPS = [
  {
    title: "Greeting & new callers",
    keys: [
      "greeting",
      "greeting_existing",
      "ask_identity",
      "new_ask_name",
      "new_ask_age",
      "ask_name",
      "ask_age",
      "ask_how_help",
      "someone_else_answering",
    ],
  },
  {
    title: "Identity verification",
    keys: [
      "verify_ask_name",
      "verify_ask_age",
      "confirm_age",
      "age_retry",
      "verified",
      "verify_retry",
      "identity_failed_offer",
      "identity_refused",
      "verify_failed",
    ],
  },
  {
    title: "Appointment booking & callbacks",
    keys: [
      "offer_booking",
      "offer_unclear",
      "reask_offer",
      "no_booking",
      "ask_slot",
      "ask_slot_again",
      "ask_slot_day",
      "ask_slot_time",
      "slot_closed_day",
      "slot_outside_hours",
      "slot_past",
      "slot_availability",
      "slot_saved",
      "slot_saved_flexible",
      "close_team_will_call",
      "ask_anything_else",
      "goodbye_final",
    ],
  },
  {
    title: "Safety, transfer & conversation",
    keys: [
      "medical_advice_decline",
      "emergency_transfer",
      "transfer_failed",
      "receptionist_connecting",
      "assistant_unavailable",
      "clinic_closed_now",
      "not_understood",
      "error",
      "filler_empathy",
      "filler_details",
      "filler_question",
    ],
  },
];

const REPLY_INFO = {
  greeting: {
    label: "New caller greeting",
    what: "First line for a new caller. Asks for their name.",
  },
  greeting_existing: {
    label: "Returning caller greeting",
    what: "First line for a known patient. Confirms you are speaking with them.",
    placeholders: ["name"],
  },
  ask_identity: {
    label: "Ask name and age together",
    what: "When both the caller's name and age are still needed.",
  },
  new_ask_name: {
    label: "New caller — ask name",
    what: "After the greeting, when the name is still missing.",
  },
  new_ask_age: {
    label: "New caller — ask age",
    what: "After the name, when the age is still missing.",
  },
  ask_name: {
    label: "Ask name (age already known)",
    what: "When only the name is missing.",
  },
  ask_age: {
    label: "Ask age (name already known)",
    what: "When only the age is missing.",
  },
  ask_how_help: {
    label: "Ask how to help",
    what: "After a new caller's age is confirmed.",
  },
  someone_else_answering: {
    label: "Someone else answered",
    what: "When the person who answered is not the patient.",
  },
  verify_ask_name: {
    label: "Verification — ask full name",
    what: "Existing caller verification, step 1.",
  },
  verify_ask_age: {
    label: "Verification — ask age",
    what: "Existing caller verification, step 2.",
  },
  confirm_age: {
    label: "Confirm age",
    what: "Reads the caller's age back once to confirm it.",
    placeholders: ["age"],
  },
  age_retry: {
    label: "Age not clear — ask again",
    what: "When the caller's age could not be understood, or the caller corrected it.",
  },
  verified: {
    label: "Verified — start helping",
    what: "After the caller's name and age match the patient record.",
    placeholders: ["first_name"],
  },
  verify_retry: {
    label: "Verification failed — retry once",
    what: "First mismatch; asks for full name and age again. Do not reveal whether a patient record exists.",
  },
  identity_failed_offer: {
    label: "Verification failed — callback offer",
    what: "After two mismatches. Share no patient details; offer a callback or the receptionist.",
  },
  identity_refused: {
    label: "Caller declines verification",
    what: "When the caller will not share name or age. Share no patient details; offer the receptionist.",
  },
  verify_failed: {
    label: "Verification locked — no patient details",
    what: "If an unverified caller asks for patient information. General clinic information or a callback only.",
  },
  offer_booking: {
    label: "Offer appointment booking",
    what: "Asks whether the caller wants to book and be connected to the doctor's assistant.",
  },
  offer_unclear: {
    label: "Booking answer unclear",
    what: "When the caller's answer to the booking offer is not clear.",
  },
  reask_offer: {
    label: "Re-ask booking offer",
    what: "Short reminder asking whether they want an appointment.",
  },
  no_booking: {
    label: "Decline booking",
    what: "When the caller does not want an appointment.",
  },
  ask_slot: {
    label: "Ask callback day and time",
    what: "Starts collecting a preferred slot for the team to call back and fix the appointment.",
  },
  ask_slot_again: {
    label: "Slot unclear — ask again",
    what: "When the preferred slot was not understood, or the caller asked about availability.",
  },
  ask_slot_day: {
    label: "Ask day only",
    what: "When the time is known but the day is missing.",
  },
  ask_slot_time: {
    label: "Ask time only",
    what: "When the day is known but the time is missing.",
  },
  slot_closed_day: {
    label: "Slot on a closed day",
    what: "When the requested day is closed (the clinic is closed on Sundays); asks for another day.",
  },
  slot_outside_hours: {
    label: "Slot outside clinic hours",
    what: "Asks for a time within clinic hours (currently 10 AM–6 PM, Monday to Saturday).",
  },
  slot_past: {
    label: "Slot in the past",
    what: "When the requested time has already passed.",
  },
  slot_availability: {
    label: "Asked about availability",
    what: "The agent cannot check availability; the team will confirm.",
  },
  slot_saved: {
    label: "Slot request saved",
    what: "Confirms the requested slot and asks if anything else is needed.",
    placeholders: ["slot"],
  },
  slot_saved_flexible: {
    label: "Flexible request saved",
    what: "When no exact slot was chosen; the team will call to confirm a suitable time.",
  },
  close_team_will_call: {
    label: "Close — team will call",
    what: "Politely ends the call after noting the callback request.",
  },
  ask_anything_else: {
    label: "Ask anything else",
    what: "After a request is saved, before ending the call.",
  },
  goodbye_final: {
    label: "Final goodbye",
    what: "Last line when the call ends.",
  },
  medical_advice_decline: {
    label: "Medical advice declined",
    what: "The agent cannot give medical advice; notes the question for the doctor.",
  },
  emergency_transfer: {
    label: "Emergency — connecting doctor",
    what: "For urgent or emergency phrases; asks the caller to stay on the line while connecting the doctor.",
  },
  transfer_failed: {
    label: "Emergency transfer failed",
    what: "Doctor unavailable; notes details, promises a callback, and advises emergency services if life-threatening.",
  },
  receptionist_connecting: {
    label: "Connecting to receptionist",
    what: "When the call is being transferred to the receptionist.",
  },
  assistant_unavailable: {
    label: "Assistant unavailable",
    what: "The doctor's assistant is unavailable; asks for a day and time to book.",
  },
  clinic_closed_now: {
    label: "Clinic closed now",
    what: "Cannot connect right now; asks for a day and time to book a callback.",
  },
  not_understood: {
    label: "Not understood",
    what: "When the caller's reply could not be understood; asks them to repeat.",
  },
  error: {
    label: "Technical error",
    what: "When something fails; asks the caller to call again shortly.",
  },
  filler_empathy: {
    label: "Filler — empathy",
    what: "Brief line while noting something difficult or uncomfortable.",
  },
  filler_details: {
    label: "Filler — noting details",
    what: "Brief line while noting the caller's details.",
  },
  filler_question: {
    label: "Filler — checking a question",
    what: "Brief line while looking up or checking something.",
  },
};

const KNOWN_KEYS = GROUPS.flatMap((group) => group.keys);

function prettyKey(key) {
  return String(key || "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function infoFor(key) {
  const known = REPLY_INFO[key];
  if (known) return { placeholders: [], ...known };
  return {
    label: prettyKey(key),
    what: "Extra saved reply key. The agent only uses it if the call code refers to this exact key.",
    placeholders: [],
  };
}

function entryFor(value, key) {
  return value && typeof value === "object" && value[key] && typeof value[key] === "object"
    ? value[key]
    : null;
}

function variantsFor(value, key, lang) {
  const entry = entryFor(value, key);
  if (!entry || Array.isArray(entry)) return [""];
  const raw = entry[lang];
  if (typeof raw === "string") return [raw];
  if (Array.isArray(raw)) {
    const list = raw.map((item) => (typeof item === "string" ? item : ""));
    return list.length ? list : [""];
  }
  return [""];
}

function serializeLang(original, variants) {
  if (variants.length === 1 && (original == null || typeof original === "string")) return variants[0];
  return variants;
}

function searchableText(value, key) {
  const entry = entryFor(value, key);
  if (!entry || Array.isArray(entry)) return "";
  return Object.values(entry)
    .flatMap((item) => (Array.isArray(item) ? item : typeof item === "string" ? [item] : []))
    .join(" ");
}

function validateVariants(variants, placeholders) {
  const cleaned = variants.map((text) => text.trim());
  if (!cleaned.length || cleaned.some((text) => !text)) {
    return { error: "Enter reply text before saving.", cleaned: null };
  }

  const allowedText = placeholders.map((name) => `{${name}}`).join(", ");
  for (let i = 0; i < cleaned.length; i += 1) {
    const text = cleaned[i];
    const tokens = [...text.matchAll(/\{([^{}]*)\}/g)].map((match) => match[1]);
    const leftover = text.replace(/\{[^{}]*\}/g, "");
    if (/[{}]/.test(leftover)) {
      return {
        error: `The reply has an unmatched or malformed placeholder. Use the exact placeholder shown above.`,
        cleaned: null,
      };
    }

    const unknown = tokens.find((token) => !placeholders.includes(token));
    if (unknown !== undefined) {
      return {
        error: placeholders.length
          ? `The reply has an unknown placeholder {${unknown}}. Use only ${allowedText}.`
          : `The reply has a placeholder {${unknown}}, but this reply does not use any. Remove it.`,
        cleaned: null,
      };
    }

    const missing = placeholders.find((name) => !tokens.includes(name));
    if (missing) {
      return { error: `The reply must include {${missing}}.`, cleaned: null };
    }
  }

  return { error: "", cleaned };
}

export default function AgentRepliesView() {
  const { api, toast, registerGuard, panel } = useDash();
  const [config, setConfig] = useState(null);
  const [activeKey, setActiveKey] = useState("greeting");
  const [lang, setLang] = useState("en");
  const [draft, setDraft] = useState([""]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const loadReplies = useCallback(async ({ announce = false } = {}) => {
    setLoading(true);
    if (!announce) setError("");
    try {
      const next = await api.get("/staff/config/fixed_replies");
      if (!next.value || typeof next.value !== "object" || Array.isArray(next.value)) {
        throw new Error("The saved replies have an invalid format.");
      }
      setConfig(next);
      if (announce) toast("Saved replies reloaded");
    } catch (err) {
      const message = err.status === 401 ? "Please sign in again." : err.message;
      if (announce) toast(message, true);
      else setError(message);
    } finally {
      setLoading(false);
    }
  }, [api, toast]);

  useEffect(() => { loadReplies(); }, [loadReplies]);

  const savedVariants = useMemo(
    () => (config ? variantsFor(config.value, activeKey, lang) : [""]),
    [config, activeKey, lang]
  );
  const dirty = Boolean(config) && JSON.stringify(draft) !== JSON.stringify(savedVariants);

  useEffect(() => {
    if (config) setDraft(variantsFor(config.value, activeKey, lang));
  }, [config, activeKey, lang]);

  // Ask before leaving with an unsaved reply (sidebar, panel switch, sign-out, browser tab).
  const leave = useCallback(() => {
    if (saving) return false;
    if (dirty && !confirm("Discard your unsaved reply changes?")) return false;
    return true;
  }, [dirty, saving]);

  useEffect(() => {
    registerGuard(leave);
    return () => registerGuard(null);
  }, [leave, registerGuard]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function chooseKey(key) {
    if (key === activeKey || !leave()) return;
    setFormError("");
    setActiveKey(key);
  }

  function chooseLang(code) {
    if (code === lang || !leave()) return;
    setFormError("");
    setLang(code);
  }

  function discardChanges() {
    setDraft(savedVariants);
    setFormError("");
  }

  function reloadSaved() {
    if (!leave()) return;
    setDraft(savedVariants);
    setFormError("");
    loadReplies({ announce: true });
  }

  async function saveReply(event) {
    event.preventDefault();
    const info = infoFor(activeKey);
    const checked = validateVariants(draft, info.placeholders);
    if (checked.error) {
      setFormError(checked.error);
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const latest = await api.get("/staff/config/fixed_replies");
      if (!latest.value || typeof latest.value !== "object" || Array.isArray(latest.value)) {
        throw new Error("The saved replies have an invalid format.");
      }
      if (latest.version !== config.version) {
        throw new Error("Replies changed elsewhere. Copy your draft, reload, and save again.");
      }

      const data = JSON.parse(JSON.stringify(latest.value));
      const existing = data[activeKey];
      if (existing != null && (typeof existing !== "object" || Array.isArray(existing))) {
        throw new Error("This reply has an unexpected format in the saved data. Reload and try again.");
      }
      const nextEntry = existing ? { ...existing } : {};
      nextEntry[lang] = serializeLang(nextEntry[lang], checked.cleaned);
      data[activeKey] = nextEntry;

      const saved = await api.put("/staff/config/fixed_replies", {
        value: data,
        updated_by: panel === "doctor" ? "Dr. Pushpak Samal" : "Clinic Assistant",
      });
      if (!saved?.value || typeof saved.value !== "object" || Array.isArray(saved.value)) {
        throw new Error("The save response was invalid. Reload and check the reply.");
      }
      setConfig(saved);
      setDraft(variantsFor(saved.value, activeKey, lang));
      toast("Reply saved — live on next call");
    } catch (err) {
      if (err.status !== 401) setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading && !config) return <div className="card loading">Loading agent replies…</div>;
  if (error || !config) {
    return (
      <div className="card empty">
        <h3>Could not load agent replies</h3>
        <p>{error || "Please try again."}</p>
        <button className="btn brand sm" style={{ marginTop: 16 }} onClick={() => loadReplies()}>Try again</button>
      </div>
    );
  }

  const value = config.value || {};
  const info = infoFor(activeKey);
  const langName = LANGS.find((item) => item.code === lang)?.name || lang;
  const q = query.trim().toLowerCase();
  const extraKeys = Object.keys(value).filter((key) => !KNOWN_KEYS.includes(key)).sort();
  const matched = (key) => {
    if (!q) return true;
    const item = infoFor(key);
    return [key, item.label, item.what, searchableText(value, key)]
      .join(" ")
      .toLowerCase()
      .includes(q);
  };
  const visibleGroups = GROUPS
    .map((group) => ({ ...group, keys: group.keys.filter(matched) }))
    .filter((group) => group.keys.length);
  const visibleExtras = extraKeys.filter(matched);
  if (visibleExtras.length) visibleGroups.push({ title: "Other saved keys", keys: visibleExtras });
  const visibleCount = visibleGroups.reduce((count, group) => count + group.keys.length, 0);
  const totalCount = KNOWN_KEYS.length + extraKeys.length;
  const placeholderText = info.placeholders.length
    ? info.placeholders.map((name) => `{${name}}`).join(", ")
    : "";

  return (
    <>
      <div className="stage-note">
        Edit the agent’s fixed replies in English, Hindi or Odia. Changes are saved to the live configuration; call and booking logic remain unchanged.
      </div>

      <div className="answers-top reply-top">
        <div className="reply-top-info">
          <MessageSquareText size={16} />
          <b>{totalCount} replies</b>
          <span>{visibleCount === totalCount ? "All reply keys" : `${visibleCount} of ${totalCount} shown`}</span>
        </div>
        <div className="reply-top-tools">
          <span className="badge approved">Version {config.version}</span>
          <button type="button" className="btn ghost sm" onClick={reloadSaved} disabled={loading || saving}>
            <RefreshCw size={14} />{loading ? "Reloading…" : "Reload saved"}
          </button>
        </div>
      </div>

      <div className="replies-layout">
        <aside className="reply-list-panel">
          <div className="reply-search">
            <Search size={15} />
            <input
              type="search"
              placeholder="Search reply name or text"
              aria-label="Search replies"
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="reply-list-scroll">
            {visibleCount === 0 && <div className="reply-empty">No replies match “{query.trim()}”.</div>}
            {visibleGroups.map((group) => (
              <section key={group.title} className="reply-group">
                <div className="reply-group-title">
                  <span>{group.title}</span><span className="n">{group.keys.length}</span>
                </div>
                {group.keys.map((key) => {
                  const item = infoFor(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      className={"reply-item" + (key === activeKey ? " active" : "")}
                      aria-current={key === activeKey ? "true" : undefined}
                      onClick={() => chooseKey(key)}
                    >
                      <span className="reply-item-label">{item.label}</span>
                    </button>
                  );
                })}
              </section>
            ))}
          </div>
        </aside>

        <section className="card reply-editor">
          <div className="reply-editor-head">
            <div>
              <h2>{info.label}</h2>
              <p>{info.what}</p>
            </div>
            <Languages size={18} />
          </div>

          <div className="reply-editor-bar">
            <div className="reply-lang-tabs" role="tablist" aria-label="Reply language">
              {LANGS.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  role="tab"
                  aria-selected={lang === item.code}
                  className={lang === item.code ? "on" : ""}
                  onClick={() => chooseLang(item.code)}
                >
                  {item.name}
                </button>
              ))}
            </div>
            <span className={dirty ? "reply-dirty" : "reply-saved"}>{dirty ? "Unsaved changes" : "Saved"}</span>
          </div>

          <div className={"reply-placeholder-note" + (placeholderText ? "" : " muted")}>
            {placeholderText
              ? <>Keep this required placeholder: <code>{placeholderText}</code>. The agent fills it in during the call.</>
              : "No placeholders are required for this reply."}
          </div>

          <form onSubmit={saveReply}>
            <div className="reply-variants">
              <div className="reply-variant">
                <div className="reply-variant-head">
                  <label htmlFor={`reply-${activeKey}-${lang}`}>{langName} reply</label>
                </div>
                <textarea
                  id={`reply-${activeKey}-${lang}`}
                  className="field"
                  value={draft[0] || ""}
                  placeholder={`Write the ${langName} reply…`}
                  onChange={(event) => setDraft([event.target.value])}
                />
              </div>
            </div>

            <div className="answer-error" role="alert">{formError}</div>
            <div className="reply-actions">
              <button type="button" className="btn ghost sm" onClick={discardChanges} disabled={!dirty || saving}>
                Discard changes
              </button>
              <button type="submit" className="btn brand sm" disabled={!dirty || saving}>
                {saving ? "Saving…" : <><Save size={14} /> Save reply</>}
              </button>
            </div>
          </form>

          <div className="reply-meta">
            Last saved by <b>{config.updated_by || "—"}</b> · {fmtDateTime(config.updated_at)}
          </div>
        </section>
      </div>
    </>
  );
}
