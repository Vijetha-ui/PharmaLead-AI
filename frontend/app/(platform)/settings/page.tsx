
"use client";

import { useState, useEffect } from "react";
import type { ElementType } from "react";
import {
  User,
  Users,
  BrainCircuit,
  Bell,
  ShieldCheck,
  MapPin,
  Database,
  Save,
  CheckCircle2,
} from "lucide-react";

type Profile = {
  name: string;
  email: string;
  designation: string;
  phone: string;
};

type Weight = {
  name: string;
  value: number;
};

type NotificationPreferences = {
  critical: boolean;
  assignments: boolean;
  aiInsights: boolean;
  reminders: boolean;
  email: boolean;
  weeklyReport: boolean;
};

type Territory = {
  name: string;
  active: boolean;
};

const STORAGE_KEY = "pharmalead-settings";

const defaultProfile: Profile = {
  name: "Jordan Ellis",
  email: "jordan.ellis@pharmalead.ai",
  designation: "VP, Commercial Operations",
  phone: "+91 98765 43210",
};

const defaultWeights: Weight[] = [
  { name: "Business Potential", value: 25 },
  { name: "Product Interest", value: 20 },
  { name: "Organization Type", value: 15 },
  { name: "Engagement Level", value: 15 },
  { name: "Purchase Intent", value: 15 },
  { name: "Geographic Relevance", value: 10 },
];

const defaultNotifications: NotificationPreferences = {
  critical: true,
  assignments: true,
  aiInsights: true,
  reminders: true,
  email: false,
  weeklyReport: true,
};

const defaultTerritories: Territory[] = [
  { name: "Bengaluru", active: true },
  { name: "Mangaluru", active: true },
  { name: "Mysuru", active: true },
  { name: "Hubballi", active: true },
  { name: "Shivamogga", active: false },
];

type SettingsData = {
  profile: Profile;
  role: string;
  weights: Weight[];
  notifications: NotificationPreferences;
  territories: Territory[];
  twoFactor: boolean;
};

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [role, setRole] = useState("Administrator");
  const [weights, setWeights] = useState<Weight[]>(defaultWeights);
  const [notifications, setNotifications] =
    useState<NotificationPreferences>(defaultNotifications);
  const [territories, setTerritories] =
    useState<Territory[]>(defaultTerritories);
  const [twoFactor, setTwoFactor] = useState(true);

  const [saved, setSaved] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // LOAD SETTINGS FROM LOCAL STORAGE
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);

      if (stored) {
        const data = JSON.parse(stored) as Partial<SettingsData>;

        if (data.profile) {
          setProfile({ ...defaultProfile, ...data.profile });
        }

        if (typeof data.role === "string") {
          setRole(data.role);
        }

        if (
          Array.isArray(data.weights) &&
          data.weights.length === defaultWeights.length &&
          data.weights.every(
            (item) =>
              typeof item.name === "string" &&
              typeof item.value === "number" &&
              Number.isFinite(item.value)
          )
        ) {
          setWeights(data.weights);
        }

        if (data.notifications) {
          setNotifications({
            ...defaultNotifications,
            ...data.notifications,
          });
        }

        if (
          Array.isArray(data.territories) &&
          data.territories.every(
            (item) =>
              typeof item.name === "string" &&
              typeof item.active === "boolean"
          )
        ) {
          setTerritories(data.territories);
        }

        if (typeof data.twoFactor === "boolean") {
          setTwoFactor(data.twoFactor);
        }
      }
    } catch (error) {
      console.error("Error loading settings:", error);
    } finally {
      setLoaded(true);
    }
  }, []);

  const totalWeight = weights.reduce(
    (sum, item) => sum + item.value,
    0
  );

  // SAVE SETTINGS TO LOCAL STORAGE
  function saveSettings() {
    if (!loaded) return;

    if (totalWeight !== 100) {
      alert(
        `Your AI scoring weights currently total ${totalWeight}%. They must equal 100% before saving.`
      );
      return;
    }

    const settingsData: SettingsData = {
      profile,
      role,
      weights,
      notifications,
      territories,
      twoFactor,
    };

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(settingsData)
      );

      setSaved(true);
    } catch (error) {
      console.error("Error saving settings:", error);
      alert("Unable to save settings. Please try again.");
    }
  }

  function updateProfile(key: keyof Profile, value: string) {
    setProfile((previous) => ({
      ...previous,
      [key]: value,
    }));
    setSaved(false);
  }

  function updateWeight(index: number, value: number) {
    setWeights((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, value } : item
      )
    );
    setSaved(false);
  }

  function toggleNotification(
    key: keyof NotificationPreferences
  ) {
    setNotifications((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
    setSaved(false);
  }

  function toggleTerritory(index: number) {
    setTerritories((previous) =>
      previous.map((item, i) =>
        i === index
          ? { ...item, active: !item.active }
          : item
      )
    );
    setSaved(false);
  }

  function Toggle({
    checked,
    onChange,
  }: {
    checked: boolean;
    onChange: () => void;
  }) {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked ? "bg-indigo-600" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    );
  }

  function SectionTitle({
    icon: Icon,
    title,
    description,
  }: {
    icon: ElementType;
    title: string;
    description: string;
  }) {
    return (
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
          <Icon size={20} />
        </div>
        <div>
          <h2 className="font-semibold text-slate-900">
            {title}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {description}
          </p>
        </div>
      </div>
    );
  }

  function PreferenceRow({
    title,
    description,
    checked,
    onChange,
  }: {
    title: string;
    description: string;
    checked: boolean;
    onChange: () => void;
  }) {
    return (
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-4 last:border-0">
        <div>
          <p className="text-sm font-medium text-slate-800">
            {title}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {description}
          </p>
        </div>
        <Toggle checked={checked} onChange={onChange} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your account, AI scoring, territories and platform preferences.
          </p>
        </div>

        <button
          onClick={saveSettings}
          disabled={!loaded}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <Save size={17} />
          Save changes
        </button>
      </div>

      {/* SAVE STATUS */}
      {saved && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
          <CheckCircle2 size={18} />
          Settings successfully saved! Your changes will remain after refreshing the page.
        </div>
      )}

      {/* PROFILE */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <SectionTitle
          icon={User}
          title="Profile Information"
          description="Manage your personal account details."
        />

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {[
            { label: "Full Name", key: "name" as const },
            { label: "Email Address", key: "email" as const },
            { label: "Designation", key: "designation" as const },
            { label: "Phone Number", key: "phone" as const },
          ].map((field) => (
            <label key={field.key}>
              <span className="mb-2 block text-sm font-medium text-slate-700">
                {field.label}
              </span>
              <input
                value={profile[field.key]}
                onChange={(e) =>
                  updateProfile(field.key, e.target.value)
                }
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>
          ))}
        </div>
      </section>

      {/* USER MANAGEMENT */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <SectionTitle
          icon={Users}
          title="User & Role Management"
          description="Configure the current user's platform access role."
        />

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Current User Role
            </label>
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setSaved(false);
              }}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm"
            >
              <option>Administrator</option>
              <option>Sales Manager</option>
              <option>Sales Representative</option>
              <option>Analyst</option>
            </select>
          </div>

          <div className="rounded-lg bg-indigo-50 p-4">
            <p className="text-sm font-semibold text-indigo-900">
              Selected role: {role}
            </p>
            <p className="mt-1 text-xs leading-5 text-indigo-700">
              This is a frontend role preference. Actual access
              restrictions must be enforced by the backend.
            </p>
          </div>
        </div>
      </section>

      {/* AI SCORING */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <SectionTitle
          icon={BrainCircuit}
          title="AI Qualification Configuration"
          description="Adjust the factors used in the lead qualification scoring model."
        />

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-4">
          <div>
            <p className="text-sm font-medium text-slate-800">
              Total scoring weight
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Combined weights must equal 100%.
            </p>
          </div>

          <span
            className={`text-xl font-bold ${
              totalWeight === 100
                ? "text-emerald-600"
                : "text-red-600"
            }`}
          >
            {totalWeight}%
          </span>
        </div>

        <div className="space-y-6">
          {weights.map((item, index) => (
            <div key={item.name}>
              <div className="mb-2 flex justify-between">
                <span className="text-sm font-medium text-slate-700">
                  {item.name}
                </span>
                <span className="text-sm font-semibold text-indigo-600">
                  {item.value}%
                </span>
              </div>

              <input
                type="range"
                min="0"
                max="50"
                step="5"
                value={item.value}
                onChange={(e) =>
                  updateWeight(index, Number(e.target.value))
                }
                className="w-full accent-indigo-600"
              />
            </div>
          ))}
        </div>

        {totalWeight !== 100 && (
          <p className="mt-5 text-sm text-red-600">
            Scoring weights currently total {totalWeight}%. Adjust them to 100% before saving.
          </p>
        )}

        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-900">
            AI configuration notice
          </p>
          <p className="mt-1 text-xs leading-5 text-amber-800">
            These settings are saved locally. The AI qualification
            engine must be connected to use the updated weights.
          </p>
        </div>
      </section>

      {/* TERRITORY MANAGEMENT */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <SectionTitle
          icon={MapPin}
          title="Territory Management"
          description="Enable or disable sales territories."
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {territories.map((item, index) => (
            <div
              key={item.name}
              className="flex items-center justify-between rounded-lg border border-slate-200 p-4"
            >
              <div className="flex items-center gap-3">
                <MapPin size={18} className="text-indigo-600" />
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    {item.name}
                  </p>
                  <p
                    className={`mt-1 text-xs ${
                      item.active
                        ? "text-emerald-600"
                        : "text-slate-400"
                    }`}
                  >
                    {item.active ? "Active territory" : "Inactive territory"}
                  </p>
                </div>
              </div>

              <Toggle
                checked={item.active}
                onChange={() => toggleTerritory(index)}
              />
            </div>
          ))}
        </div>
      </section>

      {/* NOTIFICATION PREFERENCES */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <SectionTitle
          icon={Bell}
          title="Notification Preferences"
          description="Choose which platform alerts you want to receive."
        />

        <PreferenceRow
          title="Critical lead alerts"
          description="Receive alerts for high-priority leads."
          checked={notifications.critical}
          onChange={() => toggleNotification("critical")}
        />

        <PreferenceRow
          title="Assignment notifications"
          description="Receive updates when leads are assigned."
          checked={notifications.assignments}
          onChange={() => toggleNotification("assignments")}
        />

        <PreferenceRow
          title="AI insights"
          description="Receive AI-generated opportunity and risk insights."
          checked={notifications.aiInsights}
          onChange={() => toggleNotification("aiInsights")}
        />

        <PreferenceRow
          title="Follow-up reminders"
          description="Receive reminders for upcoming sales activities."
          checked={notifications.reminders}
          onChange={() => toggleNotification("reminders")}
        />

        <PreferenceRow
          title="Email notifications"
          description="Enable email delivery of platform alerts."
          checked={notifications.email}
          onChange={() => toggleNotification("email")}
        />

        <PreferenceRow
          title="Weekly performance report"
          description="Receive a weekly commercial performance summary."
          checked={notifications.weeklyReport}
          onChange={() => toggleNotification("weeklyReport")}
        />
      </section>

      {/* INTEGRATIONS */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <SectionTitle
          icon={Database}
          title="CRM & Data Integrations"
          description="View external integration options."
        />

        <div className="space-y-3">
          {[
            {
              name: "CRM Data Source",
              description: "External customer relationship management data.",
              status: "Not connected",
            },
            {
              name: "Email Service",
              description: "Email communication and outreach integration.",
              status: "Not connected",
            },
            {
              name: "Analytics Data",
              description: "External commercial analytics and reporting.",
              status: "Demo data",
            },
          ].map((item) => (
            <div
              key={item.name}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-4"
            >
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {item.name}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {item.description}
                </p>
              </div>

              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* SECURITY */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <SectionTitle
          icon={ShieldCheck}
          title="Security & Account"
          description="Manage account security preferences."
        />

        <PreferenceRow
          title="Two-factor authentication"
          description="Enable an additional authentication step when signing in."
          checked={twoFactor}
          onChange={() => {
            setTwoFactor((previous) => !previous);
            setSaved(false);
          }}
        />

        <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-slate-50 p-4">
          <div>
            <p className="text-sm font-medium text-slate-800">
              Account security status
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Frontend security preference demonstration.
            </p>
          </div>

          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            Preferences configured
          </span>
        </div>
      </section>

      {/* FINAL SAVE */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Save your configuration
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Your changes will be stored in this browser.
          </p>
        </div>

        <button
          onClick={saveSettings}
          disabled={!loaded}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <Save size={17} />
          Save settings
        </button>
      </div>

      <p className="text-center text-xs text-slate-400">
        PharmaLead AI · Administration & Configuration
      </p>
    </div>
  );
}
