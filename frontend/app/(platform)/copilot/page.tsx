
"use client";

import { useEffect, useMemo, useState } from "react";
import type { ManagedLead } from "@/lib/lead-management-data";

type CopilotMessage = {
  role: "assistant" | "user";
  text: string;
};

const STORAGE_KEY = "pharmalead-managed-leads";

function readSavedLeads(): ManagedLead[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed = JSON.parse(saved);

    const records = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.leads)
        ? parsed.leads
        : [];

    return records.filter(
      (lead: Partial<ManagedLead>) =>
        lead.id &&
        lead.name &&
        lead.organization &&
        lead.productInterest
    ) as ManagedLead[];
  } catch {
    return [];
  }
}

function getRisk(lead: ManagedLead): "High" | "Medium" | "Low" {
  if (lead.status === "Stalled" || lead.aiScore < 50) return "High";
  if (lead.aiScore < 70) return "Medium";
  return "Low";
}

function getSummary(lead: ManagedLead) {
  return `${lead.name} is the contact at ${lead.organization}.

Product interest: ${lead.productInterest}.
Territory: ${lead.territory}.
Qualification score: ${lead.aiScore}/100.
Priority: ${lead.priority}.
Current status: ${lead.status}.
Account owner: ${lead.owner || "Not assigned"}.
Potential opportunity value: ${
    lead.potentialValue?.toLocaleString("en-IN") ?? "Not available"
  }.

Recommended next step: ${
    lead.status === "New"
      ? "Contact the lead and understand their requirements."
      : lead.status === "Stalled"
        ? "Re-engage the contact and investigate the reason for inactivity."
        : lead.status === "Contacted"
          ? "Arrange a follow-up discussion and understand the next decision step."
          : "Continue progressing the opportunity and document the next milestone."
  }`;
}

const suggestions = [
  "Which leads need immediate attention?",
  "Generate a summary for the selected lead.",
  "What are the best follow-up actions?",
  "Identify opportunities at risk.",
];

export default function CopilotPage() {
  const [leads, setLeads] = useState<ManagedLead[]>([]);
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      role: "assistant",
      text: "Hello! I'm PharmaLead AI Copilot. Select a saved lead and I can help prepare summaries, follow-up strategies and personalized email drafts.",
    },
  ]);

  const [question, setQuestion] = useState("");
  const [email, setEmail] = useState("");
  const [emailGenerated, setEmailGenerated] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const loadLeads = () => {
      const savedLeads = readSavedLeads();

      setLeads(savedLeads);

      setSelectedLeadId((current) => {
        if (current && savedLeads.some((lead) => lead.id === current)) {
          return current;
        }

        return savedLeads[0]?.id ?? "";
      });

      setLoaded(true);
    };

    loadLeads();

    window.addEventListener("storage", loadLeads);
    window.addEventListener("focus", loadLeads);

    return () => {
      window.removeEventListener("storage", loadLeads);
      window.removeEventListener("focus", loadLeads);
    };
  }, []);

  const lead = useMemo(
    () => leads.find((item) => item.id === selectedLeadId) ?? null,
    [leads, selectedLeadId]
  );

  function askCopilot(text: string) {
    if (!text.trim()) return;

    if (!lead) {
      setMessages((previous) => [
        ...previous,
        { role: "user", text },
        {
          role: "assistant",
          text: "No saved lead is available. Please add a lead in Lead Management first.",
        },
      ]);

      setQuestion("");
      return;
    }

    const lower = text.toLowerCase();
    let answer = "";

    // Risk assessment with three personalized actions
    if (
      lower.includes("risk") ||
      lower.includes("stalled")
    ) {
      const risk = getRisk(lead);

      const actions =
        risk === "High"
          ? [
              `Priority outreach: ${lead.owner || "The sales team"} should contact ${lead.name} promptly to understand the delay or lack of engagement.`,
              `Investigate blockers: understand purchasing concerns, decision-maker availability and product requirements related to ${lead.productInterest}.`,
              "Create a recovery plan: agree on a follow-up date, document the discussion and monitor the opportunity until engagement improves.",
            ]
          : risk === "Medium"
            ? [
                `Schedule a follow-up: ${lead.owner || "The sales team"} should arrange a discussion with ${lead.name} at ${lead.organization}.`,
                `Strengthen product fit: share relevant information about ${lead.productInterest} and address the organization's specific requirements.`,
                "Track conversion: record the next interaction, identify purchasing concerns and set a clear follow-up date.",
              ]
            : [
                `Maintain engagement: continue regular communication with ${lead.name}.`,
                `Build product interest: share relevant information about ${lead.productInterest} and discuss potential requirements.`,
                "Progress the opportunity: agree on the next meeting or decision milestone and update the CRM activity history.",
              ];

      answer = `RISK ASSESSMENT: ${lead.organization}

Risk Level: ${risk}
Qualification Score: ${lead.aiScore}/100
Priority: ${lead.priority}
Current Status: ${lead.status}
Account Owner: ${lead.owner || "Unassigned"}

THREE RECOMMENDED ACTIONS:

1. ${actions[0]}

2. ${actions[1]}

3. ${actions[2]}

These recommendations are based on the selected lead's saved CRM details.`;
    }

    // Immediate attention
    else if (
      lower.includes("immediate") ||
      lower.includes("attention")
    ) {
      answer = `${lead.name} at ${lead.organization} has a qualification score of ${lead.aiScore}/100 and ${lead.priority} priority.

Current status: ${lead.status}.
Account owner: ${lead.owner || "Unassigned"}.

${
  lead.status === "Stalled"
    ? "Prioritize re-engagement and investigate the reason for inactivity."
    : lead.status === "New"
      ? "Prioritize an initial contact to understand the organization's requirements."
      : "Review the next follow-up milestone and maintain engagement."
}`;
    }

    // Lead summary
    else if (
      lower.includes("summary") ||
      lower.includes("highest") ||
      lower.includes("summar")
    ) {
      answer = getSummary(lead);
    }

    // Follow-up actions
    else if (
      lower.includes("follow") ||
      lower.includes("action") ||
      lower.includes("next best")
    ) {
      answer = `RECOMMENDED NEXT ACTIONS FOR ${lead.organization.toUpperCase()}

1. ${
        lead.status === "New"
          ? "Make an introductory contact and understand the organization's requirements."
          : `Contact ${lead.name} and confirm the latest opportunity status.`
      }

2. Share relevant information about ${lead.productInterest}.

3. Arrange a product discussion or meeting.

4. Record the interaction in the lead activity history.

5. Set a date for the next follow-up.

Account Owner: ${lead.owner || "Unassigned"}.`;
    }

    // Email request
    else if (lower.includes("email")) {
      answer = `I can prepare a personalized follow-up email for ${lead.name} at ${lead.organization}. Use the AI Follow-up Email Generator below to create the draft.`;
    }

    // General lead-specific response
    else {
      answer = `Here is the available information for your selected lead:

${getSummary(lead)}

You can ask for a lead summary, risk assessment or follow-up recommendations.`;
    }

    setMessages((previous) => [
      ...previous,
      { role: "user", text },
      { role: "assistant", text: answer },
    ]);

    setQuestion("");
  }

  function generateSummary() {
    if (!lead) return;
    askCopilot("Generate a summary for the selected lead.");
  }

  function generateEmail() {
    if (!lead) return;

    setEmail(
      `Subject: Follow-up Discussion – ${lead.productInterest}

Dear ${lead.name},

Thank you for your time and interest.

We would appreciate the opportunity to discuss how our ${lead.productInterest} portfolio may support the requirements of ${lead.organization}.

We would be happy to arrange a product discussion or demonstration at a convenient time.

Please let us know your availability and any specific requirements you would like us to address.

Best regards,
${lead.owner || "PharmaLead AI Sales Team"}`
    );

    setEmailGenerated(true);
  }

  const highRiskCount = leads.filter(
    (item) => getRisk(item) === "High"
  ).length;

  const unassignedCount = leads.filter(
    (item) => !item.owner
  ).length;

  return (
    <div className="space-y-6 pb-10">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            AI Sales Copilot
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Your intelligent assistant for pharmaceutical sales opportunities.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Lead-connected Demo Assistant
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Saved Leads", String(leads.length), "From Lead Management"],
          [
            "Assigned Leads",
            String(leads.length - unassignedCount),
            "With account owners",
          ],
          [
            "Unassigned Leads",
            String(unassignedCount),
            "Awaiting assignment",
          ],
          [
            "High-Risk Leads",
            String(highRiskCount),
            "Based on score and status",
          ],
        ].map(([label, value, detail]) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">
              {value}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {detail}
            </p>
          </div>
        ))}
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* AI Chat */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm xl:col-span-2">

          <div className="flex items-center justify-between border-b border-slate-200 p-5">
            <div>
              <h2 className="font-semibold text-slate-900">
                PharmaLead AI Assistant
              </h2>
              <p className="text-xs text-slate-500">
                Ask questions about your selected sales opportunity
              </p>
            </div>

            <span className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
              AI Copilot
            </span>
          </div>

          <div className="flex h-[390px] flex-col gap-4 overflow-y-auto bg-slate-50 p-5">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`max-w-[90%] whitespace-pre-line rounded-xl p-4 text-sm leading-6 ${
                  message.role === "user"
                    ? "ml-auto bg-indigo-600 text-white"
                    : "mr-auto border border-slate-200 bg-white text-slate-700 shadow-sm"
                }`}
              >
                {message.role === "assistant" && (
                  <p className="mb-2 font-semibold text-indigo-600">
                    PharmaLead AI
                  </p>
                )}

                {message.text}
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 p-5">
            <p className="mb-3 text-xs font-semibold text-slate-500">
              SUGGESTED QUESTIONS
            </p>

            <div className="mb-4 flex flex-wrap gap-2">
              {suggestions.map((item) => (
                <button
                  key={item}
                  onClick={() => askCopilot(item)}
                  className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-700 transition hover:bg-indigo-100"
                >
                  {item}
                </button>
              ))}
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                askCopilot(question);
              }}
              className="flex gap-2"
            >
              <input
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Ask PharmaLead AI anything..."
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />

              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Send
              </button>
            </form>
          </div>
        </section>

        {/* Lead Intelligence */}
        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

          <div>
            <h2 className="font-semibold text-slate-900">
              Lead Intelligence
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Select a saved lead to view its intelligence.
            </p>
          </div>

          {!loaded ? (
            <p className="text-sm text-slate-500">
              Loading saved leads...
            </p>
          ) : leads.length === 0 ? (
            <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
              No saved leads found. Add a lead in Lead Management first.
            </p>
          ) : (
            <>
              <select
                value={selectedLeadId}
                onChange={(event) => {
                  setSelectedLeadId(event.target.value);
                  setEmailGenerated(false);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm"
              >
                {leads.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.organization} ({item.id})
                  </option>
                ))}
              </select>

              {lead && (
                <>
                  <div className="rounded-xl bg-indigo-50 p-4">
                    <p className="text-xs font-medium text-indigo-600">
                      AI QUALIFICATION SCORE
                    </p>

                    <p className="mt-2 text-4xl font-bold text-indigo-700">
                      {lead.aiScore}
                      <span className="text-base font-normal">/100</span>
                    </p>

                    <p className="mt-2 text-sm font-medium text-indigo-700">
                      {lead.priority} Priority
                    </p>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">
                        Contact Person
                      </p>
                      <p className="mt-1 font-medium text-slate-900">
                        {lead.name}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Organization
                      </p>
                      <p className="mt-1 font-medium text-slate-900">
                        {lead.organization}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Product Interest
                      </p>
                      <p className="mt-1 font-medium text-slate-900">
                        {lead.productInterest}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Territory
                      </p>
                      <p className="mt-1 font-medium text-slate-900">
                        {lead.territory}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Account Owner
                      </p>
                      <p className="mt-1 font-medium text-slate-900">
                        {lead.owner || "Unassigned"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Lead Status
                      </p>
                      <p className="mt-1 font-medium text-slate-900">
                        {lead.status}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Opportunity Risk
                      </p>
                      <span className="mt-1 inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                        {getRisk(lead)} Risk
                      </span>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Email
                      </p>
                      <p className="mt-1 break-all font-medium text-slate-900">
                        {lead.email}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={generateSummary}
                    className="w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    Generate Lead Summary
                  </button>
                </>
              )}
            </>
          )}
        </section>
      </div>

      {/* Next Best Actions */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

        <h2 className="font-semibold text-slate-900">
          AI Next Best Actions
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Recommended activities for the selected opportunity.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              title: "Schedule Product Demo",
              description: "Arrange a product discussion with the account.",
              priority: "High Priority",
              color: "text-red-600 bg-red-50",
            },
            {
              title: "Follow-up Communication",
              description: "Contact the lead and confirm their requirements.",
              priority: "Medium Priority",
              color: "text-amber-700 bg-amber-50",
            },
            {
              title: "Review Opportunity Risk",
              description: "Review engagement and identify potential blockers.",
              priority: "High Priority",
              color: "text-red-600 bg-red-50",
            },
          ].map((action) => (
            <div
              key={action.title}
              className="rounded-xl border border-slate-200 p-4"
            >
              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${action.color}`}
              >
                {action.priority}
              </span>

              <h3 className="mt-4 font-semibold text-slate-900">
                {action.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                {action.description}
              </p>

              <button
                onClick={() => askCopilot(action.title)}
                className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
              >
                Ask AI →
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Email Generator */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">

        <h2 className="font-semibold text-slate-900">
          AI Follow-up Email Generator
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Create a personalized business communication draft for the selected lead.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            onClick={generateEmail}
            disabled={!lead}
            className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Generate Follow-up Email
          </button>

          <span className="text-xs text-slate-500">
            Selected lead: {lead?.organization ?? "None"}
          </span>
        </div>

        {emailGenerated && (
          <div className="mt-5 space-y-3">
            <textarea
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              rows={10}
              className="w-full rounded-lg border border-slate-300 p-4 text-sm leading-6 outline-none focus:border-indigo-500"
            />

            <button
              onClick={() => navigator.clipboard.writeText(email)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Copy Email
            </button>
          </div>
        )}
      </section>

      <p className="text-center text-xs text-slate-400">
        PharmaLead AI Copilot · Connected to locally saved Lead Management data.
        Responses are generated using demo rules, not a live AI model.
      </p>
    </div>
  );
}
