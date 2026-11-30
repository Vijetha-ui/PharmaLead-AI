
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  Plus,
  Users,
  Target,
  AlertTriangle,
  IndianRupee,
  TrendingUp,
  Activity,
  ArrowUpRight,
} from "lucide-react";
import type { ManagedLead } from "@/lib/lead-management-data";

const STORAGE_KEY = "pharmalead-managed-leads";

function loadSavedLeads(): ManagedLead[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);
    let records: unknown[] = [];

    if (Array.isArray(parsed)) {
      records = parsed;
    } else if (
      parsed !== null &&
      typeof parsed === "object" &&
      "leads" in parsed &&
      Array.isArray(parsed.leads)
    ) {
      records = parsed.leads;
    }

    return records.filter((item): item is ManagedLead => {
      if (!item || typeof item !== "object") return false;
      const lead = item as Partial<ManagedLead>;

      return (
        typeof lead.id === "string" &&
        typeof lead.name === "string" &&
        typeof lead.organization === "string" &&
        typeof lead.status === "string" &&
        typeof lead.productInterest === "string" &&
        typeof lead.territory === "string" &&
        typeof lead.potentialValue === "number"
      );
    });
  } catch (error) {
    console.error("Could not load dashboard leads:", error);
    return [];
  }
}

const money = (value: number) =>
  "₹" + (value / 100000).toFixed(2) + "L";

function scoreOf(lead: ManagedLead) {
  return typeof lead.aiScore === "number" ? lead.aiScore : 0;
}

function getTier(lead: ManagedLead) {
  const score = scoreOf(lead);
  if (score >= 78) return "High";
  if (score >= 62) return "Medium";
  return "Low";
}

function getMonthKey(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getMonthLabel(key: string) {
  const [year, month] = key.split("-");
  return new Date(Number(year), Number(month) - 1).toLocaleString(
    "en-US",
    { month: "short" },
  );
}

function probability(status: string) {
  const values: Record<string, number> = {
    New: 10,
    Contacted: 20,
    Qualified: 40,
    Proposal: 65,
    Negotiation: 85,
    Won: 100,
    Stalled: 10,
  };
  return values[status] ?? 10;
}

function statusStyle(status: string) {
  switch (status) {
    case "Won":
      return "bg-emerald-50 text-emerald-700";
    case "Negotiation":
    case "Proposal":
      return "bg-violet-50 text-violet-700";
    case "Qualified":
      return "bg-blue-50 text-blue-700";
    case "Contacted":
      return "bg-amber-50 text-amber-700";
    case "Stalled":
      return "bg-red-50 text-red-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

export default function CommandCenterPage() {
  const [leads, setLeads] = useState<ManagedLead[]>([]);

  useEffect(() => {
    const sync = () => setLeads(loadSavedLeads());

    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);

    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);

  const total = leads.length;
  const qualified = leads.filter(
    (lead) => ["Qualified", "Proposal", "Negotiation", "Won"].includes(lead.status),
  ).length;
  const highPriority = leads.filter((lead) => getTier(lead) === "High").length;
  const unassigned = leads.filter(
    (lead) => !lead.owner && lead.status !== "Won",
  ).length;
  const stalled = leads.filter((lead) => lead.status === "Stalled").length;
  const won = leads.filter((lead) => lead.status === "Won").length;

  const conversion = total > 0 ? Math.round((won / total) * 100) : 0;

  const pipelineValue = leads
    .filter((lead) => lead.status !== "Won")
    .reduce((sum, lead) => sum + lead.potentialValue, 0);

  const weightedForecast = leads
    .filter((lead) => lead.status !== "Won")
    .reduce(
      (sum, lead) =>
        sum + lead.potentialValue * probability(lead.status) / 100,
      0,
    );

  const kpis = [
    {
      label: "Total Leads",
      value: total.toLocaleString("en-IN"),
      detail: "Saved lead records",
      icon: Users,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
    },
    {
      label: "Qualified Leads",
      value: qualified.toLocaleString("en-IN"),
      detail: "Qualified and later stages",
      icon: Target,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      label: "High-Potential Leads",
      value: highPriority.toLocaleString("en-IN"),
      detail: "Score of 78 or above",
      icon: TrendingUp,
      color: "text-violet-600",
      bg: "bg-violet-50",
    },
    {
      label: "Pending Assignments",
      value: unassigned.toLocaleString("en-IN"),
      detail: "Without an account owner",
      icon: AlertTriangle,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      label: "Pipeline Value",
      value: money(pipelineValue),
      detail: "Open opportunity value",
      icon: IndianRupee,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "Weighted Forecast",
      value: money(weightedForecast),
      detail: "Illustrative stage estimate",
      icon: Activity,
      color: "text-teal-600",
      bg: "bg-teal-50",
    },
    {
      label: "Conversion Rate",
      value: `${conversion}%`,
      detail: `${won} won opportunities`,
      icon: TrendingUp,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      label: "Stalled Opportunities",
      value: stalled.toLocaleString("en-IN"),
      detail: "Require follow-up",
      icon: AlertTriangle,
      color: "text-red-600",
      bg: "bg-red-50",
    },
  ];

  const monthlyData = useMemo(() => {
    const grouped: Record<string, { leads: number; won: number }> = {};

    leads.forEach((lead) => {
      const key = getMonthKey(lead.createdAt);
      if (!key) return;

      if (!grouped[key]) grouped[key] = { leads: 0, won: 0 };

      grouped[key].leads += 1;
      if (lead.status === "Won") grouped[key].won += 1;
    });

    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([key, value]) => ({
        month: getMonthLabel(key),
        ...value,
      }));
  }, [leads]);

  const maxMonthly = Math.max(
    1,
    ...monthlyData.map((item) => item.leads),
  );

  const tiers = [
    { name: "High", count: leads.filter((lead) => getTier(lead) === "High").length, color: "bg-emerald-500" },
    { name: "Medium", count: leads.filter((lead) => getTier(lead) === "Medium").length, color: "bg-indigo-500" },
    { name: "Low", count: leads.filter((lead) => getTier(lead) === "Low").length, color: "bg-slate-400" },
  ];

  const territories = useMemo(() => {
    const names = [...new Set(leads.map((lead) => lead.territory))];

    return names.map((name) => {
      const group = leads.filter((lead) => lead.territory === name);
      const wins = group.filter((lead) => lead.status === "Won").length;

      return {
        name,
        count: group.length,
        conversion: group.length
          ? Math.round((wins / group.length) * 100)
          : 0,
      };
    }).sort((a, b) => b.count - a.count);
  }, [leads]);

  const recentActivities = useMemo(() => {
    return leads
      .flatMap((lead) =>
        (lead.activities ?? []).map((activity) => ({
          ...activity,
          leadName: lead.name,
          organization: lead.organization,
          leadId: lead.id,
        })),
      )
      .slice(0, 8);
  }, [leads]);

  const attentionLeads = leads
    .filter(
      (lead) =>
        lead.status === "Stalled" ||
        (!lead.owner && lead.status !== "Won") ||
        getTier(lead) === "High",
    )
    .slice(0, 5);

  function exportReport() {
    const headers = [
      "Lead ID",
      "Contact",
      "Organization",
      "Product",
      "Territory",
      "Owner",
      "Status",
      "AI Score",
      "Potential Value",
    ];

    const rows = leads.map((lead) => [
      lead.id,
      lead.name,
      lead.organization,
      lead.productInterest,
      lead.territory,
      lead.owner || "Unassigned",
      lead.status,
      scoreOf(lead),
      lead.potentialValue,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "PharmaLead-Command-Center.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Command Center
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor your commercial pipeline and lead activity across all territories.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportReport}
            disabled={leads.length === 0}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download size={16} />
            Export report
          </button>

          <Link
            href="/leads"
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus size={16} />
            Add lead
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">{item.label}</p>
                <div className={`rounded-lg p-2 ${item.bg} ${item.color}`}>
                  <Icon size={19} />
                </div>
              </div>
              <p className="mt-4 text-2xl font-bold text-slate-900">
                {item.value}
              </p>
              <p className="mt-2 text-xs text-slate-500">{item.detail}</p>
            </div>
          );
        })}
      </div>

      {/* Acquisition and qualification */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <h2 className="font-semibold text-slate-900">
            Lead Acquisition & Conversion
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Saved lead creation and won opportunities by month.
          </p>

          {monthlyData.length ? (
            <div className="mt-8 flex h-56 items-end justify-around gap-3 border-b border-l border-slate-200 px-3 pb-2">
              {monthlyData.map((item) => (
                <div key={item.month} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <div className="flex h-full w-full items-end justify-center gap-1">
                    <div
                      title={`${item.leads} leads`}
                      className="w-1/3 max-w-10 rounded-t-md bg-indigo-600"
                      style={{ height: `${(item.leads / maxMonthly) * 100}%` }}
                    />
                    <div
                      title={`${item.won} won`}
                      className="w-1/3 max-w-10 rounded-t-md bg-teal-500"
                      style={{ height: `${(item.won / maxMonthly) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-slate-500">{item.month}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-slate-500">
              No valid lead creation dates available yet.
            </p>
          )}
          <div className="mt-4 flex gap-5 text-xs text-slate-500">
            <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded bg-indigo-600" /> Leads</span>
            <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded bg-teal-500" /> Won</span>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">
            Lead Qualification Distribution
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Saved leads grouped by qualification score.
          </p>

          <div className="mt-8 flex h-5 overflow-hidden rounded-full bg-slate-100">
            {tiers.map((tier) => (
              <div
                key={tier.name}
                className={tier.color}
                style={{
                  width: `${total ? (tier.count / total) * 100 : 0}%`,
                }}
                title={`${tier.name}: ${tier.count}`}
              />
            ))}
          </div>

          <div className="mt-7 space-y-5">
            {tiers.map((tier) => (
              <div key={tier.name} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`h-3 w-3 rounded-full ${tier.color}`} />
                  <span className="text-sm font-medium text-slate-700">
                    {tier.name} Potential
                  </span>
                </div>
                <span className="text-sm font-semibold text-slate-900">
                  {tier.count} · {total ? Math.round((tier.count / total) * 100) : 0}%
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Territory and insights */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
          <h2 className="font-semibold text-slate-900">
            Territory Performance
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Lead volume and won rate from saved records.
          </p>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[500px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Territory</th>
                  <th className="px-4 py-3">Leads</th>
                  <th className="px-4 py-3">Won Rate</th>
                  <th className="px-4 py-3">Lead Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {territories.map((item) => (
                  <tr key={item.name}>
                    <td className="px-4 py-4 font-medium text-slate-800">{item.name}</td>
                    <td className="px-4 py-4">{item.count}</td>
                    <td className="px-4 py-4 font-semibold text-emerald-600">{item.conversion}%</td>
                    <td className="px-4 py-4">
                      <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600"
                          style={{
                            width: `${total ? (item.count / total) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!territories.length && (
              <p className="p-8 text-center text-sm text-slate-500">
                No territory records available.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">AI Insights</h2>
            <Activity className="text-violet-600" size={19} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Rule-based insights from saved lead records.
          </p>

          <div className="mt-5 space-y-4">
            <div className="rounded-lg bg-indigo-50 p-4">
              <p className="text-sm font-semibold text-indigo-900">
                High-potential accounts
              </p>
              <p className="mt-1 text-xs leading-5 text-indigo-800">
                {highPriority} saved leads have scores of 78 or above. Review these accounts for priority follow-up.
              </p>
            </div>

            <div className="rounded-lg bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-900">
                Assignment attention
              </p>
              <p className="mt-1 text-xs leading-5 text-amber-800">
                {unassigned} leads are currently unassigned. Review Smart Assignment to allocate owners.
              </p>
            </div>

            <div className="rounded-lg bg-red-50 p-4">
              <p className="text-sm font-semibold text-red-900">
                Stalled opportunities
              </p>
              <p className="mt-1 text-xs leading-5 text-red-800">
                {stalled} leads are marked stalled and may need re-engagement.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Recent activity */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Recent Activity</h2>
            <p className="mt-1 text-xs text-slate-500">
              Activities recorded against your saved leads.
            </p>
          </div>
          <Link href="/notifications" className="flex items-center gap-1 text-xs font-semibold text-indigo-600">
            Notifications <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="mt-4 divide-y divide-slate-100">
          {recentActivities.map((activity) => (
            <div key={`${activity.leadId}-${activity.id}`} className="flex flex-wrap items-start justify-between gap-3 py-4">
              <div>
                <p className="text-sm font-medium text-slate-800">
                  {activity.title}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {activity.leadName} · {activity.organization}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {activity.detail}
                </p>
              </div>
              <span className="text-xs text-slate-400">{activity.time}</span>
            </div>
          ))}
          {!recentActivities.length && (
            <p className="py-8 text-center text-sm text-slate-500">
              No activity history is available yet.
            </p>
          )}
        </div>
      </section>

      {/* Priority leads */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
          <div>
            <h2 className="font-semibold text-slate-900">
              Leads Requiring Attention
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              High-potential, stalled or unassigned accounts.
            </p>
          </div>
          <Link href="/leads" className="text-xs font-semibold text-indigo-600">
            View all leads <ArrowUpRight className="inline" size={14} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Contact / Organization</th>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Territory</th>
                <th className="px-5 py-3">AI Score</th>
                <th className="px-5 py-3">Owner</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attentionLeads.map((lead) => (
                <tr key={lead.id}>
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-800">{lead.name}</p>
                    <p className="mt-1 text-xs text-slate-400">{lead.organization}</p>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{lead.productInterest}</td>
                  <td className="px-5 py-4 text-slate-600">{lead.territory}</td>
                  <td className="px-5 py-4 font-semibold text-slate-800">{scoreOf(lead)}/100</td>
                  <td className="px-5 py-4 text-slate-600">{lead.owner || "Unassigned"}</td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle(lead.status)}`}>
                      {lead.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!attentionLeads.length && (
            <p className="p-8 text-center text-sm text-slate-500">
              No leads currently require attention.
            </p>
          )}
        </div>
      </section>

      <p className="text-center text-xs text-slate-400">
        PharmaLead AI · Command Center · Local demonstration data
      </p>
    </div>
  );
}
