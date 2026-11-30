
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  AlertTriangle,
  UserCheck,
  BrainCircuit,
  Clock,
  Check,
  CheckCheck,
  Trash2,
  Filter,
  Mail,
  Search,
} from "lucide-react";
import type { ManagedLead, Activity } from "@/lib/lead-management-data";

const LEADS_STORAGE_KEY = "pharmalead-managed-leads";
const NOTIFICATIONS_STORAGE_KEY = "pharmalead-notification-preferences";

type Category = "Critical" | "Assignment" | "AI Insight" | "Reminder";
type Priority = "High" | "Medium" | "Low";

type Notification = {
  id: string;
  title: string;
  description: string;
  category: Category;
  time: string;
  priority: Priority;
  leadId?: string;
};

type NotificationPreferences = {
  readIds: string[];
  dismissedIds: string[];
};

const categories = [
  "All",
  "Critical",
  "Assignment",
  "AI Insight",
  "Reminder",
];

const emptyPreferences: NotificationPreferences = {
  readIds: [],
  dismissedIds: [],
};

function loadSavedLeads(): ManagedLead[] {
  try {
    const saved = localStorage.getItem(LEADS_STORAGE_KEY);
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
        typeof lead.productInterest === "string"
      );
    });
  } catch (error) {
    console.error("Unable to load saved leads:", error);
    return [];
  }
}

function loadPreferences(): NotificationPreferences {
  try {
    const saved = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!saved) return emptyPreferences;

    const parsed = JSON.parse(saved) as Partial<NotificationPreferences>;

    return {
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
      dismissedIds: Array.isArray(parsed.dismissedIds)
        ? parsed.dismissedIds
        : [],
    };
  } catch (error) {
    console.error("Unable to load notification preferences:", error);
    return emptyPreferences;
  }
}

function savePreferences(preferences: NotificationPreferences) {
  try {
    localStorage.setItem(
      NOTIFICATIONS_STORAGE_KEY,
      JSON.stringify(preferences),
    );
  } catch (error) {
    console.error("Unable to save notification preferences:", error);
  }
}

function relativeTime(value?: string): string {
  if (!value) return "Recently";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    // Existing activity records may contain labels such as "1 week ago".
    return value;
  }

  const elapsed = Math.max(0, Date.now() - date.getTime());
  const minutes = Math.floor(elapsed / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} minutes ago`;
  if (hours < 24) return `${hours} hours ago`;
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;

  return date.toLocaleDateString();
}

function activityCategory(type: Activity["type"]): Category {
  switch (type) {
    case "assignment":
      return "Assignment";
    case "ai":
      return "AI Insight";
    case "status":
      return "Critical";
    case "created":
    case "email":
    case "call":
    case "meeting":
    default:
      return "Reminder";
  }
}

function activityPriority(type: Activity["type"]): Priority {
  if (type === "status") return "High";
  if (type === "assignment" || type === "ai") return "Medium";
  return "Low";
}

function buildNotifications(leads: ManagedLead[]): Notification[] {
  const result: Notification[] = [];

  leads.forEach((lead) => {
    const activities = Array.isArray(lead.activities) ? lead.activities : [];

    // Notifications from actual lead activity records.
    activities.forEach((activity) => {
      const category = activityCategory(activity.type);

      result.push({
        id: `activity-${lead.id}-${activity.id}`,
        title: activity.title,
        description: `${lead.organization} · ${activity.detail}`,
        category,
        time: relativeTime(activity.time),
        priority: activityPriority(activity.type),
        leadId: lead.id,
      });
    });

    // Follow-up alert for leads that are currently stalled.
    if (lead.status === "Stalled") {
      result.push({
        id: `stalled-${lead.id}`,
        title: "Stalled opportunity needs attention",
        description: `${lead.organization} has a stalled ${lead.productInterest} opportunity. Review the account and plan a follow-up.`,
        category: "Critical",
        time: relativeTime(lead.lastActivity),
        priority: "High",
        leadId: lead.id,
      });
    }

    // Reminder for leads without an assigned owner.
    if (!lead.owner && lead.status !== "Won") {
      result.push({
        id: `unassigned-${lead.id}`,
        title: "Lead awaiting assignment",
        description: `${lead.name} at ${lead.organization} has no assigned account owner. Review Smart Assignment.`,
        category: "Reminder",
        time: relativeTime(lead.createdAt),
        priority: "High",
        leadId: lead.id,
      });
    }

    // High-priority alert based on the saved lead score.
    if (typeof lead.aiScore === "number" && lead.aiScore >= 85) {
      result.push({
        id: `high-score-${lead.id}`,
        title: "High-potential lead detected",
        description: `${lead.organization} has a qualification score of ${lead.aiScore}. Consider prioritizing follow-up.`,
        category: "AI Insight",
        time: relativeTime(lead.lastActivity || lead.createdAt),
        priority: "High",
        leadId: lead.id,
      });
    }
  });

  // Keep the latest generated activity near the top.
  return result.reverse();
}

export default function NotificationsPage() {
  const [leads, setLeads] = useState<ManagedLead[]>([]);
  const [preferences, setPreferences] =
    useState<NotificationPreferences>(emptyPreferences);

  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [showConfirmClear, setShowConfirmClear] = useState(false);

  // Load leads and saved notification preferences.
  useEffect(() => {
    const syncData = () => {
      setLeads(loadSavedLeads());
      setPreferences(loadPreferences());
    };

    syncData();

    window.addEventListener("storage", syncData);
    window.addEventListener("focus", syncData);

    return () => {
      window.removeEventListener("storage", syncData);
      window.removeEventListener("focus", syncData);
    };
  }, []);

  const allNotifications = useMemo(
    () => buildNotifications(leads),
    [leads],
  );

  const notifications = useMemo(() => {
    const dismissed = new Set(preferences.dismissedIds);
    const read = new Set(preferences.readIds);

    return allNotifications
      .filter((item) => !dismissed.has(item.id))
      .map((item) => ({
        ...item,
        read: read.has(item.id),
      }));
  }, [allNotifications, preferences]);

  const unreadCount = notifications.filter((item) => !item.read).length;

  const criticalCount = notifications.filter(
    (item) => item.category === "Critical" && !item.read,
  ).length;

  const filteredNotifications = useMemo(() => {
    const query = search.trim().toLowerCase();

    return notifications.filter((item) => {
      const matchesCategory =
        activeFilter === "All" || item.category === activeFilter;

      const matchesSearch =
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query);

      const matchesRead = !showUnreadOnly || !item.read;

      return matchesCategory && matchesSearch && matchesRead;
    });
  }, [notifications, activeFilter, search, showUnreadOnly]);

  const updatePreferences = useCallback(
    (next: NotificationPreferences) => {
      setPreferences(next);
      savePreferences(next);
    },
    [],
  );

  function toggleRead(id: string) {
    const readIds = new Set(preferences.readIds);

    if (readIds.has(id)) {
      readIds.delete(id);
    } else {
      readIds.add(id);
    }

    updatePreferences({
      ...preferences,
      readIds: [...readIds],
    });
  }

  function markAllRead() {
    const readIds = new Set(preferences.readIds);

    notifications.forEach((item) => readIds.add(item.id));

    updatePreferences({
      ...preferences,
      readIds: [...readIds],
    });
  }

  function clearAll() {
    const dismissedIds = new Set(preferences.dismissedIds);

    notifications.forEach((item) => dismissedIds.add(item.id));

    updatePreferences({
      ...preferences,
      dismissedIds: [...dismissedIds],
    });

    setShowConfirmClear(false);
  }

  function getIcon(category: Category) {
    switch (category) {
      case "Critical":
        return AlertTriangle;
      case "Assignment":
        return UserCheck;
      case "AI Insight":
        return BrainCircuit;
      default:
        return Clock;
    }
  }

  function getColors(category: Category) {
    switch (category) {
      case "Critical":
        return "bg-red-50 text-red-600";
      case "Assignment":
        return "bg-indigo-50 text-indigo-600";
      case "AI Insight":
        return "bg-violet-50 text-violet-600";
      default:
        return "bg-amber-50 text-amber-600";
    }
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">
              Notifications
            </h1>

            <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
              {unreadCount} Unread
            </span>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Stay informed about lead activity, assignments, AI insights and
            follow-ups.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={markAllRead}
            disabled={unreadCount === 0}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <CheckCheck size={16} />
            Mark all read
          </button>

          <button
            onClick={() => setShowConfirmClear(true)}
            disabled={notifications.length === 0}
            className="flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-40"
          >
            <Trash2 size={16} />
            Clear all
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: "Total Notifications",
            value: notifications.length,
            icon: Bell,
            color: "text-indigo-600",
            bg: "bg-indigo-50",
          },
          {
            label: "Unread Notifications",
            value: unreadCount,
            icon: Mail,
            color: "text-amber-600",
            bg: "bg-amber-50",
          },
          {
            label: "Critical Alerts",
            value: criticalCount,
            icon: AlertTriangle,
            color: "text-red-600",
            bg: "bg-red-50",
          },
        ].map((item) => {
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

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Filter size={17} className="text-slate-500" />

            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setActiveFilter(category)}
                className={`rounded-full px-4 py-2 text-xs font-medium transition ${
                  activeFilter === category
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowUnreadOnly(!showUnreadOnly)}
            className={`rounded-lg border px-3 py-2 text-xs font-medium ${
              showUnreadOnly
                ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                : "border-slate-200 text-slate-600"
            }`}
          >
            {showUnreadOnly ? "Showing unread only" : "Show unread only"}
          </button>
        </div>

        <div className="relative mt-4">
          <Search
            size={17}
            className="absolute left-3 top-3 text-slate-400"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search notifications..."
            className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
          />
        </div>
      </section>

      {/* Notification list */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 p-5">
          <div>
            <h2 className="font-semibold text-slate-900">
              Activity & Alerts
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {filteredNotifications.length} notifications displayed
            </p>
          </div>

          <span className="text-xs text-slate-400">
            Generated from saved lead records
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredNotifications.map((item) => {
            const Icon = getIcon(item.category);

            return (
              <div
                key={item.id}
                className={`flex flex-col gap-4 p-5 transition hover:bg-slate-50 sm:flex-row ${
                  !item.read ? "bg-indigo-50/30" : ""
                }`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${getColors(item.category)}`}
                >
                  <Icon size={20} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={`text-sm ${
                        item.read
                          ? "font-medium text-slate-700"
                          : "font-bold text-slate-900"
                      }`}
                    >
                      {item.title}
                    </h3>

                    {!item.read && (
                      <span className="h-2 w-2 rounded-full bg-indigo-600" />
                    )}

                    <span
                      className={`rounded-full px-2 py-1 text-xs ${
                        item.priority === "High"
                          ? "bg-red-50 text-red-700"
                          : item.priority === "Medium"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {item.priority} Priority
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {item.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span>{item.time}</span>
                    <span>•</span>
                    <span>{item.category}</span>
                    {item.leadId && (
                      <>
                        <span>•</span>
                        <span>Lead ID: {item.leadId}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center">
                  <button
                    onClick={() => toggleRead(item.id)}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    {item.read ? (
                      <>
                        <Mail size={15} />
                        Mark unread
                      </>
                    ) : (
                      <>
                        <Check size={15} />
                        Mark read
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filteredNotifications.length === 0 && (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <div className="rounded-full bg-slate-100 p-4">
              <Bell size={25} className="text-slate-400" />
            </div>

            <h3 className="font-semibold text-slate-800">
              No notifications found
            </h3>

            <p className="text-sm text-slate-500">
              Try changing your filters or search terms.
            </p>

            <button
              onClick={() => {
                setActiveFilter("All");
                setSearch("");
                setShowUnreadOnly(false);
              }}
              className="text-sm font-semibold text-indigo-600"
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      {/* Clear confirmation */}
      {showConfirmClear && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Trash2 size={22} />
            </div>

            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Clear all notifications?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              This hides the current notifications. New lead activity can
              generate new notifications later.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowConfirmClear(false)}
                className="flex-1 rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>

              <button
                onClick={clearAll}
                className="flex-1 rounded-lg bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700"
              >
                Clear all
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Data notice */}
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-semibold text-amber-900">
          Notification Data Notice
        </p>
        <p className="mt-1 text-xs leading-5 text-amber-800">
          Notifications are derived from saved lead activities and current
          lead status in this browser. Read and dismissed preferences are
          stored locally. This demonstration does not yet send push alerts,
          emails or server-side notifications.
        </p>
      </div>

      <p className="text-center text-xs text-slate-400">
        PharmaLead AI · Notification Center
      </p>
    </div>
  );
}
