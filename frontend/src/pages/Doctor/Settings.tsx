import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  FiBell,
  FiClock,
  FiGlobe,
  FiLock,
  FiMonitor,
  FiShield,
  FiTrash2,
  FiUser,
  FiActivity,
} from "react-icons/fi";
import { toast } from "sonner";
import Button from "../../components/ui/Button";
import Field, { inputClass } from "../../components/ui/Field";
import {
  getDoctorSettings,
  saveDoctorSettings,
  type DoctorSettingsPreferences,
} from "../../utils/doctorSettings";

const SettingSection = ({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
    <div className="mb-5 flex items-start gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
        {icon}
      </span>
      <div>
        <h2 className="font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm leading-5 text-slate-500">{description}</p>
      </div>
    </div>
    {children}
  </section>
);
const defaults = getDoctorSettings();
const Toggle = ({
  label,
  detail,
  checked,
  onChange,
}: {
  label: string;
  detail?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) => (
  <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-100 px-4 py-3 hover:border-blue-100 hover:bg-blue-50/30">
    <span>
      <span className="block text-sm font-medium text-slate-800">{label}</span>
      {detail && (
        <span className="mt-0.5 block text-xs text-slate-500">{detail}</span>
      )}
    </span>
    <input
      type="checkbox"
      role="switch"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="h-5 w-9 cursor-pointer accent-blue-600"
    />
  </label>
);
const DoctorSettings = () => {
  const [preferences, setPreferences] =
    useState<DoctorSettingsPreferences>(defaults);
  const [password, setPassword] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [dialog, setDialog] = useState<"deactivate" | "delete" | null>(null);
  const [appearance, setAppearance] = useState<"light" | "dark">(
    defaults.appearance,
  );
  useEffect(() => {
    const stored = getDoctorSettings();
    setPreferences(stored);
    setAppearance(stored.appearance);
  }, []);
  const update = <K extends keyof DoctorSettingsPreferences>(
    key: K,
    value: DoctorSettingsPreferences[K],
  ) => {
    const next = { ...preferences, [key]: value };
    setPreferences(next);
    const persisted = saveDoctorSettings(next);
    if (persisted) toast.success("Preference saved on this browser.");
    else toast.error("Could not save this preference in browser storage.");
    if (key === "appearance") {
      const theme = value as "light" | "dark";
      setAppearance(theme);
      document.documentElement.dataset.doctorTheme = theme;
    }
  };
  const updatePassword = (event: FormEvent) => {
    event.preventDefault();
    toast.error(
      "Password changes are not available yet because this portal has no password update API.",
    );
  };
  const unavailable = (action: string) => {
    setDialog(null);
    toast.error(
      `${action} is not available yet because this portal has no account management API.`,
    );
  };
  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <header className="rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50 via-white to-white p-6 sm:p-8">
        <p className="text-sm font-semibold text-violet-700">
          Doctor workspace / Settings
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Settings
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          Manage your preferences and account security in one place.
        </p>
        <p className="mt-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs leading-5 text-blue-800">
          Notification, appearance, and regional preferences are saved on this
          browser only. Account-wide settings will be available when the portal
          provides a settings API.
        </p>
      </header>
      <SettingSection
        icon={<FiLock />}
        title="Account settings"
        description="Keep your sign-in credentials secure."
      >
        <form onSubmit={updatePassword} className="grid gap-4 sm:grid-cols-2">
          <Field label="Current password">
            <input
              type="password"
              autoComplete="current-password"
              required
              className={inputClass}
              value={password.current}
              onChange={(e) =>
                setPassword({ ...password, current: e.target.value })
              }
            />
          </Field>
          <span className="hidden sm:block" />
          <Field label="New password">
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              className={inputClass}
              value={password.next}
              onChange={(e) =>
                setPassword({ ...password, next: e.target.value })
              }
            />
          </Field>
          <Field label="Confirm new password">
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              className={inputClass}
              value={password.confirm}
              onChange={(e) =>
                setPassword({ ...password, confirm: e.target.value })
              }
            />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit">Update password</Button>
            <p className="mt-2 text-xs text-amber-700">
              Password update is currently unavailable. Your password will not
              be changed.
            </p>
          </div>
        </form>
      </SettingSection>
      <SettingSection
        icon={<FiBell />}
        title="Notification preferences"
        description="Choose which alerts this browser should remember for your account."
      >
        <div className="grid gap-3 md:grid-cols-2">
          <Toggle
            label="Email notifications"
            checked={preferences.emailNotifications}
            onChange={(v) => update("emailNotifications", v)}
          />
          <Toggle
            label="Appointment reminders"
            checked={preferences.appointmentReminders}
            onChange={(v) => update("appointmentReminders", v)}
          />
          <Toggle
            label="New patient notifications"
            checked={preferences.newPatientNotifications}
            onChange={(v) => update("newPatientNotifications", v)}
          />
          <Toggle
            label="Cancellation notifications"
            checked={preferences.cancellationNotifications}
            onChange={(v) => update("cancellationNotifications", v)}
          />
          <Toggle
            label="SMS notifications"
            detail="Preference only; SMS delivery is not configured."
            checked={preferences.smsNotifications}
            onChange={(v) => update("smsNotifications", v)}
          />
        </div>
      </SettingSection>
      <SettingSection
        icon={<FiShield />}
        title="Privacy & security"
        description="Review the available security controls for your account."
      >
        <div className="space-y-3">
          <Toggle
            label="Two-factor authentication"
            detail="This portal does not currently provide two-factor authentication."
            checked={preferences.twoFactorEnabled}
            onChange={() =>
              toast.error(
                "Two-factor authentication is not configured for this portal.",
              )
            }
          />
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-slate-100 p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <FiActivity className="text-blue-600" />
                Login activity
              </div>
              <p className="mt-2 text-sm text-slate-600">
                Current browser session
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Detailed login history is not available.
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <FiMonitor className="text-blue-600" />
                Active sessions
              </div>
              <p className="mt-2 text-sm text-slate-600">This device</p>
              <p className="mt-1 text-xs text-slate-400">
                Session management is not available.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() =>
              toast.error(
                "Signing out all devices is not available because sessions cannot currently be revoked.",
              )
            }
          >
            Logout from all devices
          </Button>
        </div>
      </SettingSection>
      <SettingSection
        icon={<FiMonitor />}
        title="Appearance"
        description="Choose how this dashboard looks on this browser."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {(["light", "dark"] as const).map((mode) => (
            <button
              type="button"
              key={mode}
              onClick={() => update("appearance", mode)}
              className={`rounded-xl border p-4 text-left transition hover:border-blue-300 ${appearance === mode ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100" : "border-slate-200"}`}
            >
              <span className="block text-sm font-semibold capitalize text-slate-900">
                {mode} mode
              </span>
              <span className="mt-1 block text-xs text-slate-500">
                {mode === "light"
                  ? "Bright, high contrast workspace"
                  : "Reduced brightness workspace"}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Theme choice is stored locally. Dark mode styling will apply as
          supported by the dashboard.
        </p>
      </SettingSection>
      <SettingSection
        icon={<FiGlobe />}
        title="Language & regional settings"
        description="Set display preferences for dates, times, and regional language."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Language">
            <select
              className={inputClass}
              value={preferences.language}
              onChange={(e) => update("language", e.target.value)}
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="es">Spanish</option>
              <option value="fr">French</option>
            </select>
          </Field>
          <Field label="Time zone">
            <select
              className={inputClass}
              value={preferences.timeZone}
              onChange={(e) => update("timeZone", e.target.value)}
            >
              {[
                "Asia/Kolkata",
                "UTC",
                "America/New_York",
                "Europe/London",
                "Asia/Dubai",
              ].map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date format">
            <select
              className={inputClass}
              value={preferences.dateFormat}
              onChange={(e) => update("dateFormat", e.target.value)}
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </Field>
          <Field label="Time format">
            <select
              className={inputClass}
              value={preferences.timeFormat}
              onChange={(e) => update("timeFormat", e.target.value as "12h" | "24h")}
            >
              <option value="12h">12-hour</option>
              <option value="24h">24-hour</option>
            </select>
          </Field>
        </div>
        <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <FiClock />
          Preferences are stored on this browser and do not change appointment
          data.
        </p>
      </SettingSection>
      <SettingSection
        icon={<FiUser />}
        title="Account management"
        description="Account status changes require a secure server-side action."
      >
        <div className="flex flex-col gap-4 rounded-xl border border-amber-100 bg-amber-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Deactivate account
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Temporarily disable your account and access.
            </p>
          </div>
          <Button variant="outline" onClick={() => setDialog("deactivate")}>
            Deactivate account
          </Button>
        </div>
        <div className="mt-3 flex flex-col gap-4 rounded-xl border border-red-100 bg-red-50/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Delete account
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Permanently remove your doctor account and related data.
            </p>
          </div>
          <Button variant="danger" onClick={() => setDialog("delete")}>
            <span className="inline-flex items-center gap-2">
              <FiTrash2 />
              Delete account
            </span>
          </Button>
        </div>
        <p className="mt-3 text-xs text-amber-700">
          These actions are not connected to a backend and will not change your
          account.
        </p>
      </SettingSection>
      {dialog && (
        <div
          role="presentation"
          className="fixed inset-0 z-[90] grid place-items-center bg-slate-950/50 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDialog(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-action-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h2
              id="account-action-title"
              className="text-lg font-semibold text-slate-900"
            >
              {dialog === "delete"
                ? "Delete your account?"
                : "Deactivate your account?"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {dialog === "delete"
                ? "Account deletion cannot be completed because the portal has no account deletion API."
                : "Account deactivation cannot be completed because the portal has no account status API."}{" "}
              No changes will be made.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() =>
                  unavailable(
                    dialog === "delete"
                      ? "Account deletion"
                      : "Account deactivation",
                  )
                }
              >
                Understood
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default DoctorSettings;
