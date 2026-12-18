export interface DoctorSettingsPreferences {
  emailNotifications: boolean;
  appointmentReminders: boolean;
  newPatientNotifications: boolean;
  cancellationNotifications: boolean;
  smsNotifications: boolean;
  twoFactorEnabled: boolean;
  appearance: "light" | "dark";
  language: string;
  timeZone: string;
  dateFormat: string;
  timeFormat: "12h" | "24h";
}
const storageKey = "medicare-doctor-settings-v1";
const defaults: DoctorSettingsPreferences = {
  emailNotifications: true,
  appointmentReminders: true,
  newPatientNotifications: true,
  cancellationNotifications: true,
  smsNotifications: false,
  twoFactorEnabled: false,
  appearance: "light",
  language: "en",
  timeZone: "Asia/Kolkata",
  dateFormat: "DD/MM/YYYY",
  timeFormat: "12h",
};
export const getDoctorSettings = (): DoctorSettingsPreferences => {
  if (typeof window === "undefined") return defaults;
  try {
    const stored = window.localStorage.getItem(storageKey);
    return stored ? { ...defaults, ...JSON.parse(stored) } : defaults;
  } catch {
    return defaults;
  }
};
export const saveDoctorSettings = (
  preferences: DoctorSettingsPreferences,
): boolean => {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(preferences));
    return true;
  } catch {
    return false;
  }
};
