// Shared stage / navigation constants, ported from stage-live.html
export const API_STAGE = { opd: "opd", preop: "pre_op", postop: "post_op" };
export const STAGE_LABEL = { opd: "OPD", pre_op: "PRE-OP", post_op: "POST-OP" };
export const STAGE_BADGE = { opd: "confirmed", pre_op: "preop", post_op: "postop" };
export const LANGS = { en: "English", hi: "Hindi", or: "Odia" };

export const TITLES = {
  "opd:patients": ["OPD · New callers", "New callers waiting for staff approval. A caller becomes a patient only after approval."],
  "opd:confirmed": ["OPD · Confirmed patients", "Approved patients with their instructions, Q&A and reminder history."],
  "opd:outbound": ["OPD · Outbound reminders", "Import appointments, review patients and manage reminder calls."],
  "opd:answers": ["OPD · Doctor answers", "Clinic-wide approved answers used for new and unconfirmed callers."],
  "opd:replies": ["OPD · Agent replies", "Edit what the agent says to new and existing callers in English, Hindi and Odia."],
  "preop:patients": ["PRE-OP · Patients", "Patients moved to pre-op. Open a patient to manage the surgery plan and preparation."],
  "preop:inbound": ["PRE-OP · Inbound calls", "Read the call transcript and patient context. Instructions and Q&A are managed in the patient profile."],
  "preop:outbound": ["PRE-OP · Outbound reminders", "Preparation reminder calls and their outcomes."],
  "postop:patients": ["POST-OP · Patients", "Patients in recovery. Mark the surgery completed, schedule follow-ups and manage recovery information."],
  "postop:inbound": ["POST-OP · Inbound calls", "Read the call transcript and patient context. Instructions and Q&A are managed in the patient profile."],
  "postop:outbound": ["POST-OP · Outbound reminders", "Recovery check-in calls, their outcomes and the concerns patients report."],
  "clinic:callbacks": ["Callbacks", "Patients the clinic needs to call back. Mark each one Done after you have called."],
};

export const ANSWER_CATEGORIES = {
  injury_guidance: "Injury guidance",
  procedures: "Procedures & cost",
  faqs: "FAQs",
  do_not_answer: "Do not answer",
  fallback: "Fallback line",
};

export const NAV = [
  {
    stage: "opd", label: "OPD", dot: "opd", section: "confirmed",
    items: [
      { section: "patients", icon: "👥", text: "New callers" },
      { section: "confirmed", icon: "✅", text: "Confirmed patients" },
      { section: "outbound", icon: "🗓", text: "Outbound reminders" },
      { section: "answers", icon: "💬", text: "Doctor answers" },
      { section: "replies", icon: "🤖", text: "Agent replies" },
    ],
  },
  {
    stage: "preop", label: "PRE-OP", dot: "preop", section: "patients",
    items: [
      { section: "patients", icon: "👥", text: "Patients" },
      { section: "inbound", icon: "📞", text: "Inbound calls" },
      { section: "outbound", icon: "🗓", text: "Outbound reminders" },
    ],
  },
  {
    stage: "postop", label: "POST-OP", dot: "postop", section: "patients",
    items: [
      { section: "patients", icon: "👥", text: "Patients" },
      { section: "inbound", icon: "📞", text: "Inbound calls" },
      { section: "outbound", icon: "🗓", text: "Outbound reminders" },
    ],
  },
  {
    stage: "clinic", label: "TASKS", dot: "", dotColor: "#d97a2b", section: "callbacks",
    items: [{ section: "callbacks", icon: "📞", text: "Callbacks" }],
  },
];
