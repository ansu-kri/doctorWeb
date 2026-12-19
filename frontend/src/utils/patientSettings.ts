export interface PatientSettingsPreferences {
  appointmentConfirmations: boolean; appointmentReminders: boolean; appointmentCancellations: boolean;
  doctorMessages: boolean; emailNotifications: boolean; smsNotifications: boolean; pushNotifications: boolean;
  sharePersonalData: boolean; medicalRecordVisibility: boolean; twoFactor: boolean;
  theme: "light" | "dark" | "system"; language: string; timeZone: string; dateFormat: string; timeFormat: "12h" | "24h";
}
const storageKey = "medicare-patient-settings-v1";
const defaults: PatientSettingsPreferences = {
  appointmentConfirmations: true, appointmentReminders: true, appointmentCancellations: true, doctorMessages: true,
  emailNotifications: true, smsNotifications: false, pushNotifications: true,
  sharePersonalData: true, medicalRecordVisibility: true, twoFactor: false,
  theme: "system", language: "en", timeZone: "Asia/Kolkata", dateFormat: "DD/MM/YYYY", timeFormat: "12h",
};
export const getPatientSettings = (): PatientSettingsPreferences => {
  if (typeof window === "undefined") return defaults;
  try { const value = window.localStorage.getItem(storageKey); return value ? { ...defaults, ...JSON.parse(value) } : defaults; }
  catch { return defaults; }
};
export const savePatientSettings = (value: PatientSettingsPreferences): boolean => {
  try { window.localStorage.setItem(storageKey, JSON.stringify(value)); return true; }
  catch { return false; }
};
