
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  TrendingUp,
  Target,
  IndianRupee,
  Users,
  AlertTriangle,
  Download,
  CalendarDays,
} from "lucide-react";
import type { ManagedLead } from "@/lib/lead-management-data";

const STORAGE_KEY = "pharmalead-managed-leads";

type RiskLevel = "High" | "Medium" | "Low";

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
        typeof lead.productInterest === "string" &&
        typeof lead.territory === "string" &&
        typeof lead.status === "string" &&
        typeof lead.potentialValue === "number"
      );
    });
  } catch (error) {
    console.error("Unable to load PharmaLead records:", error);
    return [];
  }
}

const money = (value: number) =>
  "₹" + (value / 100000).toFixed(2) + "L";

function conversionProbability(status: string): number {
  const probabilities: Record<string, number> = {
    New: 10,
    Contacted: 20,
    Qualified: 40,
    Proposal: 65,
    Negotiation: 85,
    Won: 100,
    Stalled: 10,
  };

  return probabilities[status] ?? 10;
}

function getRisk(lead: ManagedLead): RiskLevel {
  if (lead.status === "Stalled") return "High";
  if (lead.status === "New") return "Medium";
  if (lead.status === "Won") return "Low";
  if (lead.status === "Negotiation" || lead.status === "Proposal") {
    return "Low";
  }
  return "Medium";
}

function getMonth(value: string | undefined): string | null {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleString("en-US", { month: "short" });
}

function getMonthKey(value: string | undefined): string | null {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export default function AnalyticsPage() {
  const [leads, setLeads] = useState<ManagedLead[]>([]);
  const [period, setPeriod] = useState("6");
  const [territory, setTerritory] = useState("All");
  const [segment, setSegment] = useState("All");
  const [riskFilter, setRiskFilter] = useState("All");

  useEffect(() => {
    const syncLeads = () => setLeads(loadSavedLeads());

    syncLeads();

    window.addEventListener("storage", syncLeads);
    window.addEventListener("focus", syncLeads);

    return () => {
      window.removeEventListener("storage", syncLeads);
      window.removeEventListener("focus", syncLeads);
    };
  }, []);

  const territories = useMemo(
    () => [...new Set(leads.map((lead) => lead.territory).filter(Boolean))].sort(),
    [leads],
  );

  const products = useMemo(
    () =>
      [...new Set(leads.map((lead) => lead.productInterest).filter(Boolean))].sort(),
    [leads],
  );

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const territoryMatch =
        territory === "All" || lead.territory === territory;

      const productMatch =
        segment === "All" || lead.productInterest === segment;

      return territoryMatch && productMatch;
    });
  }, [leads, territory, segment]);

  const filteredOpportunities = useMemo(() => {
    return filteredLeads.filter((lead) => {
      const risk = getRisk(lead);
      return riskFilter === "All" || risk === riskFilter;
    });
  }, [filteredLeads, riskFilter]);

  // KPI calculations from saved leads.
  const totalLeads = filteredLeads.length;

  const wonLeads = filteredLeads.filter(
    (lead) => lead.status === "Won",
  ).length;

  const conversionRate =
    totalLeads > 0 ? Math.round((wonLeads / totalLeads) * 100) : 0;

  const pipelineValue = filteredLeads.reduce(
    (sum, lead) =>
      sum + (lead.status === "Won" ? 0 : lead.potentialValue),
    0,
  );

  const weightedValue = filteredLeads.reduce(
    (sum, lead) =>
      sum +
      (lead.status === "Won"
        ? 0
        : lead.potentialValue * conversionProbability(lead.status) / 100),
    0,
  );

  const kpis = [
    {
      label: "Total Leads",
      value: totalLeads.toLocaleString("en-IN"),
      detail: "Saved Lead Management records",
      icon: Users,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
    },
    {
      label: "Conversion Rate",
      value: `${conversionRate}%`,
      detail: `${wonLeads} won opportunities`,
      icon: Target,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      label: "Pipeline Value",
      value: money(pipelineValue),
      detail: "Open opportunity value",
      icon: IndianRupee,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      label: "Weighted Forecast",
      value: money(weightedValue),
      detail: "Illustrative stage-weighted estimate",
      icon: TrendingUp,
      color: "text-violet-600",
      bg: "bg-violet-50",
    },
  ];

  // Group lead creation and wins by month.
  const monthlyData = useMemo(() => {
    const grouped: Record<
      string,
      { month: string; leads: number; converted: number }
    > = {};

    filteredLeads.forEach((lead) => {
      const key = getMonthKey(lead.createdAt);
      const month = getMonth(lead.createdAt);

      if (!key || !month) return;

      if (!grouped[key]) {
        grouped[key] = { month, leads: 0, converted: 0 };
      }

      grouped[key].leads += 1;

      if (lead.status === "Won") {
        grouped[key].converted += 1;
      }
    });

    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-Number(period))
      .map(([, value]) => value);
  }, [filteredLeads, period]);

  const maxMonthlyLeads = Math.max(
    1,
    ...monthlyData.map((item) => item.leads),
  );

  // Pipeline stage distribution.
  const pipelineStages = [
    "New",
    "Contacted",
    "Qualified",
    "Proposal",
    "Negotiation",
    "Won",
    "Stalled",
  ];

  const pipeline = pipelineStages.map((stage) => {
    const stageLeads = filteredLeads.filter(
      (lead) => lead.status === stage,
    );

    return {
      stage,
      count: stageLeads.length,
      amount: stageLeads.reduce(
        (sum, lead) => sum + lead.potentialValue,
        0,
      ),
    };
  });

  const maxPipelineCount = Math.max(
    1,
    ...pipeline.map((item) => item.count),
  );

  // Product distribution.
  const productDistribution = products.map((product) => {
    const count = filteredLeads.filter(
      (lead) => lead.productInterest === product,
    ).length;

    return {
      name: product,
      count,
      percentage:
        totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0,
    };
  });

  // Territory performance.
  const territoryPerformance = territories
    .map((name) => {
      const group = filteredLeads.filter(
        (lead) => lead.territory === name,
      );

      const won = group.filter((lead) => lead.status === "Won").length;

      const revenue = group
        .filter((lead) => lead.status === "Won")
        .reduce((sum, lead) => sum + lead.potentialValue, 0);

      return {
        name,
        leads: group.length,
        conversion:
          group.length > 0 ? Math.round((won / group.length) * 100) : 0,
        revenue,
      };
    })
    .filter((item) => item.leads > 0);

  // Representative performance.
  const representatives = useMemo(() => {
    const grouped: Record<
      string,
      { name: string; leads: number; won: number }
    > = {};

    filteredLeads.forEach((lead) => {
      const name = lead.owner?.trim() || "Unassigned";

      if (!grouped[name]) {
        grouped[name] = { name, leads: 0, won: 0 };
      }

      grouped[name].leads += 1;

      if (lead.status === "Won") {
        grouped[name].won += 1;
      }
    });

    return Object.values(grouped)
      .map((rep) => ({
        ...rep,
        conversion:
          rep.leads > 0 ? Math.round((rep.won / rep.leads) * 100) : 0,
      }))
      .sort((a, b) => b.leads - a.leads);
  }, [filteredLeads]);

  function exportReport() {
    const headers = [
      "Lead ID",
      "Contact",
      "Organization",
      "Product",
      "Territory",
      "Owner",
      "Status",
      "Potential Value",
      "Conversion Probability",
      "Risk",
    ];

    const rows = filteredOpportunities.map((lead) => [
      lead.id,
      lead.name,
      lead.organization,
      lead.productInterest,
      lead.territory,
      lead.owner || "Unassigned",
      lead.status,
      lead.potentialValue,
      `${conversionProbability(lead.status)}%`,
      getRisk(lead),
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "PharmaLead-Opportunity-Analytics.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Opportunity Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor sales performance, forecast opportunities and identify
            business risks using your saved leads.
          </p>
        </div>

        <button
          onClick={exportReport}
          disabled={filteredOpportunities.length === 0}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download size={17} />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <section className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <CalendarDays size={17} />
          Filters
        </div>

        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="3">Last 3 months</option>
          <option value="6">Last 6 months</option>
          <option value="12">Last 12 months</option>
        </select>

        <select
          value={territory}
          onChange={(e) => setTerritory(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="All">All Territories</option>
          {territories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          value={segment}
          onChange={(e) => setSegment(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="All">All Products</option>
          {products.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </section>

      {/* KPI Cards */}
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

              <p className="mt-4 text-3xl font-bold text-slate-900">
                {item.value}
              </p>

              <p className="mt-2 text-xs text-slate-500">{item.detail}</p>
            </div>
          );
        })}
      </div>

      {/* Monthly chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-900">
              Lead Acquisition & Conversion Trends
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Lead creation and won opportunities grouped by creation month.
            </p>
          </div>

          <div className="flex gap-4 text-xs">
            <span className="flex items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" />
              Leads
            </span>
            <span className="flex items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-sm bg-teal-500" />
              Won
            </span>
          </div>
        </div>

        {monthlyData.length > 0 ? (
          <div className="mt-8 flex h-64 items-end justify-around gap-3 border-b border-l border-slate-200 px-3 pb-2">
            {monthlyData.map((item) => (
              <div
                key={item.month}
                className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <div className="flex h-full w-full items-end justify-center gap-1">
                  <div
                    title={`${item.leads} leads`}
                    className="w-1/3 max-w-10 rounded-t-md bg-indigo-600 transition-all"
                    style={{
                      height: `${(item.leads / maxMonthlyLeads) * 100}%`,
                    }}
                  />
                  <div
                    title={`${item.converted} won`}
                    className="w-1/3 max-w-10 rounded-t-md bg-teal-500 transition-all"
                    style={{
                      height: `${(item.converted / maxMonthlyLeads) * 100}%`,
                    }}
                  />
                </div>
                <span className="text-xs text-slate-500">{item.month}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-16 text-center text-sm text-slate-500">
            No saved leads have valid creation dates for this chart.
          </p>
        )}
      </section>

      {/* Pipeline and product charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">
            Sales Pipeline Funnel
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Saved leads grouped by their current sales stage.
          </p>

          <div className="mt-6 space-y-5">
            {pipeline.map((item, index) => (
              <div key={item.stage}>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="font-medium text-slate-700">
                    {item.stage}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {item.count.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all"
                    style={{
                      width: `${(item.count / maxPipelineCount) * 100}%`,
                      opacity: 1 - index * 0.07,
                    }}
                  />
                </div>

                <p className="mt-1 text-xs text-slate-400">
                  Potential value: {money(item.amount)}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900">
            Product-wise Opportunity Distribution
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Share of saved leads by product interest.
          </p>

          {productDistribution.length > 0 ? (
            <>
              <div className="mt-8 flex h-5 overflow-hidden rounded-full bg-slate-100">
                {productDistribution.map((item, index) => (
                  <div
                    key={item.name}
                    className={
                      index % 4 === 0
                        ? "bg-indigo-600"
                        : index % 4 === 1
                          ? "bg-teal-500"
                          : index % 4 === 2
                            ? "bg-amber-500"
                            : "bg-violet-500"
                    }
                    style={{ width: `${item.percentage}%` }}
                    title={`${item.name}: ${item.percentage}%`}
                  />
                ))}
              </div>

              <div className="mt-7 space-y-5">
                {productDistribution.map((item, index) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`h-3 w-3 rounded-full ${
                          index % 4 === 0
                            ? "bg-indigo-600"
                            : index % 4 === 1
                              ? "bg-teal-500"
                              : index % 4 === 2
                                ? "bg-amber-500"
                                : "bg-violet-500"
                        }`}
                      />
                      <span className="text-sm font-medium text-slate-700">
                        {item.name}
                      </span>
                    </div>

                    <span className="text-sm font-semibold text-slate-900">
                      {item.count} leads · {item.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="py-16 text-center text-sm text-slate-500">
              No product records available.
            </p>
          )}
        </section>
      </div>

      {/* Territory performance */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900">
          Territory Performance
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Compare saved lead volumes, won rates and won opportunity value.
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="rounded-l-lg px-4 py-3">Territory</th>
                <th className="px-4 py-3">Total Leads</th>
                <th className="px-4 py-3">Won Rate</th>
                <th className="px-4 py-3">Won Value</th>
                <th className="rounded-r-lg px-4 py-3">Performance</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {territoryPerformance.map((item) => (
                <tr key={item.name}>
                  <td className="px-4 py-4 font-medium text-slate-800">
                    {item.name}
                  </td>
                  <td className="px-4 py-4 text-slate-600">
                    {item.leads}
                  </td>
                  <td className="px-4 py-4 font-semibold text-emerald-600">
                    {item.conversion}%
                  </td>
                  <td className="px-4 py-4 text-slate-700">
                    {money(item.revenue)}
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${item.conversion}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {territoryPerformance.length === 0 && (
          <p className="p-8 text-center text-sm text-slate-500">
            No territory records available.
          </p>
        )}
      </section>

      {/* Representative performance */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900">
          Sales Representative Performance
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Compare lead allocation and won rates by assigned representative.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {representatives.map((rep, index) => (
            <div
              key={rep.name}
              className="rounded-xl border border-slate-200 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
                    {rep.name
                      .split(" ")
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)}
                  </div>

                  <div>
                    <p className="font-semibold text-slate-900">
                      {rep.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      Assigned lead portfolio
                    </p>
                  </div>
                </div>

                {index === 0 && rep.name !== "Unassigned" && (
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-700">
                    Most assigned
                  </span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-slate-500">Managed Leads</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    {rep.leads}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Won Rate</p>
                  <p className="mt-1 text-xl font-bold text-emerald-600">
                    {rep.conversion}%
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {representatives.length === 0 && (
          <p className="py-8 text-center text-sm text-slate-500">
            No representative records available.
          </p>
        )}
      </section>

      {/* At-risk opportunities */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="text-amber-600" size={20} />
            <div>
              <h2 className="font-semibold text-slate-900">
                At-Risk Opportunities
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Review saved leads using their current pipeline status.
              </p>
            </div>
          </div>

          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="All">All Risk Levels</option>
            <option value="High">High Risk</option>
            <option value="Medium">Medium Risk</option>
            <option value="Low">Low Risk</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Opportunity</th>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Value</th>
                <th className="px-5 py-3">Stage Probability</th>
                <th className="px-5 py-3">Owner</th>
                <th className="px-5 py-3">Risk</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredOpportunities.map((item) => {
                const risk = getRisk(item);

                return (
                  <tr key={item.id}>
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-800">
                        {item.organization}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {item.name} · {item.id}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {item.productInterest}
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      {money(item.potentialValue)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800">
                          {conversionProbability(item.status)}%
                        </span>
                        <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-indigo-600"
                            style={{
                              width: `${conversionProbability(item.status)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {item.owner || "Unassigned"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          risk === "High"
                            ? "bg-red-50 text-red-700"
                            : risk === "Medium"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {risk}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredOpportunities.length === 0 && (
          <p className="p-8 text-center text-sm text-slate-500">
            No opportunities match the selected filters.
          </p>
        )}
      </section>

      {/* Data notice */}
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-semibold text-amber-900">
          Analytics Methodology
        </p>
        <p className="mt-1 text-xs leading-5 text-amber-800">
          Dashboard metrics are calculated from saved Lead Management records.
          Conversion probability is an illustrative stage-based estimate:
          New 10%, Contacted 20%, Qualified 40%, Proposal 65%, Negotiation
          85%, Won 100% and Stalled 10%. These are demonstration calculations,
          not validated sales predictions or actual revenue.
        </p>
      </div>

      <p className="text-center text-xs text-slate-400">
        PharmaLead AI · Opportunity Analytics · Local demonstration data
      </p>
    </div>
  );
}
