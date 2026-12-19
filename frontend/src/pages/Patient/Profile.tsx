import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { FiActivity, FiHeart, FiUser } from "react-icons/fi";
import { toast } from "sonner";
import ProfileImageUpload from "../../components/ProfileImageUpload";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Field, { inputClass } from "../../components/ui/Field";
import Skeleton from "../../components/ui/Skeleton";
import { useGetMeQuery, useUpdateMeMutation } from "../../app/auth/authApi";
import type { UpdateProfileRequest, User } from "../../app/auth/authApi";
import { getToken, saveSession } from "../../utils/auth";

type PatientProfileForm = Required<Pick<UpdateProfileRequest, "fullName" | "phone" | "gender" | "bloodType">> & {
  dateOfBirth: string;
  address: string;
  emergencyContact: { name: string; phone: string };
  allergies: string;
  medicalConditions: string;
  currentMedications: string;
  pastMedicalHistory: string;
  medicalNotes: string;
};
const formFromUser = (user: User): PatientProfileForm => ({
  fullName: user.fullName || "", phone: user.phone || "", gender: user.gender || "",
  bloodType: user.bloodType || "", dateOfBirth: user.dateOfBirth?.slice(0, 10) || "",
  address: user.address || "", emergencyContact: { name: user.emergencyContact?.name || "", phone: user.emergencyContact?.phone || "" },
  allergies: user.allergies || "", medicalConditions: user.medicalConditions || "",
  currentMedications: user.currentMedications || "", pastMedicalHistory: user.pastMedicalHistory || "",
  medicalNotes: user.medicalNotes || "",
});
const PatientProfile = () => {
  const { data, isLoading, isError, refetch } = useGetMeQuery();
  const [updateMe, { isLoading: saving }] = useUpdateMeMutation();
  const [formState, setFormState] = useState<PatientProfileForm | null>(null);
  const [editing, setEditing] = useState(false);
  const user = data?.data;
  const form = formState ?? (user ? formFromUser(user) : null);
  const change = (key: keyof Omit<PatientProfileForm, "emergencyContact">, value: string) => {
    if (!form) return;
    setFormState({ ...form, [key]: value });
  };
  const changeEmergency = (key: keyof PatientProfileForm["emergencyContact"], value: string) => {
    if (!form) return;
    setFormState({ ...form, emergencyContact: { ...form.emergencyContact, [key]: value } });
  };
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form || !form.fullName.trim()) { toast.error("Enter your full name."); return; }
    try {
      const result = await updateMe({ ...form, fullName: form.fullName.trim(), phone: form.phone.trim(), address: form.address.trim(), emergencyContact: { name: form.emergencyContact.name.trim(), phone: form.emergencyContact.phone.trim() } }).unwrap();
      saveSession({ ...result.data, token: getToken() ?? undefined });
      if (result.warning) toast.warning(result.warning); else toast.success("Profile changes saved.");
      setFormState(null);
      setEditing(false);
      await refetch();
    } catch (error) {
      const message = typeof error === "object" && error !== null && "data" in error && typeof error.data === "object" && error.data !== null && "message" in error.data && typeof error.data.message === "string" ? error.data.message : "Unable to save profile changes.";
      toast.error(message);
    }
  };
  if (isLoading) return <div className="space-y-5"><Skeleton className="h-28" /><Skeleton className="h-[540px]" /></div>;
  if (isError || !user || !form) return <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center"><p className="text-red-700">Profile information could not be loaded.</p><Button className="mt-4" variant="outline" onClick={() => void refetch()}>Try again</Button></div>;
  const textInput = (value: string, onChange: (event: ChangeEvent<HTMLInputElement>) => void, type = "text") => <input type={type} disabled={!editing} className={`${inputClass} disabled:cursor-default disabled:bg-slate-50 disabled:text-slate-600`} value={value} onChange={onChange} />;
  return <div className="mx-auto max-w-5xl space-y-6 pb-10">
    <header className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-6 sm:flex-row sm:items-center sm:p-8"><div><p className="text-sm font-semibold text-[#1769d2]">Patient account / Profile</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">My profile</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Manage your personal details and keep important health information up to date.</p></div>{!editing && <Button onClick={() => setEditing(true)}><span className="inline-flex items-center gap-2"><FiUser />Edit profile</span></Button>}</header>
    <form onSubmit={(event) => void save(event)} className="space-y-6">
      <Card className="overflow-hidden p-0"><div className="flex flex-col gap-5 bg-slate-50/70 p-5 sm:flex-row sm:items-center sm:p-7"><div className="min-w-0 flex-1"><p className="font-semibold text-slate-900">Profile photo</p><p className="mt-1 text-sm text-slate-500">Upload a photo to personalize your patient account.</p></div><ProfileImageUpload profilePic={user.profilePic} onUploaded={(updated: User) => saveSession({ ...updated, token: getToken() ?? undefined })} /></div><div className="border-t border-slate-100 p-5 sm:p-7"><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><FiUser /></span><div><h2 className="font-semibold text-slate-900">Personal information</h2><p className="mt-1 text-sm text-slate-500">Your identity and emergency contact information.</p></div></div><div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">{textInput(form.fullName, (e) => change("fullName", e.target.value))}</Field>
        <Field label="Email address"><input type="email" className={`${inputClass} cursor-default bg-slate-50 text-slate-600`} value={user.email || ""} readOnly /><span className="mt-1 block text-xs text-slate-500">Email changes are not supported by this account API.</span></Field>
        <Field label="Phone number">{textInput(form.phone, (e) => change("phone", e.target.value), "tel")}</Field>
        <Field label="Date of birth">{textInput(form.dateOfBirth, (e) => change("dateOfBirth", e.target.value), "date")}</Field>
        <Field label="Gender"><select disabled={!editing} className={`${inputClass} disabled:cursor-default disabled:bg-slate-50`} value={form.gender} onChange={(e) => change("gender", e.target.value)}><option value="">Select</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></Field>
        <Field label="Blood type">{textInput(form.bloodType, (e) => change("bloodType", e.target.value))}</Field>
        <Field label="Address"><textarea rows={2} disabled={!editing} className={`${inputClass} disabled:cursor-default disabled:bg-slate-50`} value={form.address} onChange={(e) => change("address", e.target.value)} /></Field>
        <Field label="Emergency contact name">{textInput(form.emergencyContact.name, (e) => changeEmergency("name", e.target.value))}</Field>
        <Field label="Emergency contact phone">{textInput(form.emergencyContact.phone, (e) => changeEmergency("phone", e.target.value), "tel")}</Field>
      </div></div></Card>
      <Card className="p-5 sm:p-7"><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-rose-600"><FiHeart /></span><div><h2 className="font-semibold text-slate-900">Medical information</h2><p className="mt-1 text-sm text-slate-500">Details you choose to share with your care team.</p></div></div><div className="grid gap-4 md:grid-cols-2">
        <Field label="Allergies"><textarea rows={3} disabled={!editing} className={`${inputClass} disabled:cursor-default disabled:bg-slate-50`} value={form.allergies} onChange={(e) => change("allergies", e.target.value)} placeholder="List known allergies" /></Field>
        <Field label="Existing medical conditions"><textarea rows={3} disabled={!editing} className={`${inputClass} disabled:cursor-default disabled:bg-slate-50`} value={form.medicalConditions} onChange={(e) => change("medicalConditions", e.target.value)} placeholder="List current conditions" /></Field>
        <Field label="Current medications"><textarea rows={3} disabled={!editing} className={`${inputClass} disabled:cursor-default disabled:bg-slate-50`} value={form.currentMedications} onChange={(e) => change("currentMedications", e.target.value)} placeholder="List medications and doses" /></Field>
        <Field label="Past medical history"><textarea rows={3} disabled={!editing} className={`${inputClass} disabled:cursor-default disabled:bg-slate-50`} value={form.pastMedicalHistory} onChange={(e) => change("pastMedicalHistory", e.target.value)} placeholder="Relevant previous diagnoses or procedures" /></Field>
        <div className="md:col-span-2"><Field label="Additional medical notes"><textarea rows={4} disabled={!editing} className={`${inputClass} disabled:cursor-default disabled:bg-slate-50`} value={form.medicalNotes} onChange={(e) => change("medicalNotes", e.target.value)} placeholder="Anything else your care team should know" /></Field></div>
      </div><p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500"><FiActivity className="mt-0.5 shrink-0" />Medical details are private account data. Only share information you want associated with your patient record.</p></Card>
      {editing && <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><Button type="button" variant="outline" disabled={saving} onClick={() => { setFormState(null); setEditing(false); }}>Cancel changes</Button><Button type="submit" disabled={saving}>{saving ? "Saving changes…" : "Save changes"}</Button></div>}
    </form>
  </div>;
};
export default PatientProfile;
