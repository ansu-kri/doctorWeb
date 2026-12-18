import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { FiAward, FiBriefcase, FiCheck, FiEdit2, FiMapPin, FiUser } from "react-icons/fi";
import { toast } from "sonner";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Field, { inputClass } from "../../components/ui/Field";
import ProfileImageUpload from "../../components/ProfileImageUpload";
import Skeleton from "../../components/ui/Skeleton";
import { useGetMeQuery, useUpdateDoctorProfileMutation, type User } from "../../app/auth/authApi";
import { getToken, saveSession } from "../../utils/auth";

interface ProfileForm {
  fullName: string; email: string; phone: string; gender: string;
  specialization: string; qualifications: string; medicalLicenseNumber: string;
  yearsExperience: string; hospital: string; location: string;
  ticketPrice: string; bio: string;
}
const emptyForm: ProfileForm = {
  fullName: "", email: "", phone: "", gender: "other", specialization: "",
  qualifications: "", medicalLicenseNumber: "", yearsExperience: "",
  hospital: "", location: "", ticketPrice: "", bio: "",
};
const inputClassFor = (editing: boolean) => `${inputClass} ${editing ? "" : "cursor-default bg-slate-50 text-slate-600"}`;

const Section = ({ icon, title, description, children }: { icon: ReactNode; title: string; description: string; children: ReactNode }) => (
  <section className="border-t border-slate-100 px-5 py-6 sm:px-7">
    <div className="mb-5 flex items-start gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">{icon}</span>
      <div><h2 className="font-semibold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">{description}</p></div>
    </div>
    {children}
  </section>
);

const DoctorProfile = () => {
  const { data, isLoading, isError, refetch } = useGetMeQuery();
  const [updateDoctorProfile, { isLoading: saving }] = useUpdateDoctorProfileMutation();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const user = data?.data as User | undefined;

  useEffect(() => {
    if (!user) return;
    setForm({
      fullName: user.fullName || "", email: user.email || "", phone: user.phone || "",
      gender: user.gender || "other", specialization: user.specialization || "",
      qualifications: Array.isArray(user.qualifications) ? user.qualifications.join(", ") : "",
      medicalLicenseNumber: typeof user.medicalLicenseNumber === "string" ? user.medicalLicenseNumber : "",
      yearsExperience: typeof user.yearsExperience === "number" ? String(user.yearsExperience) : "",
      hospital: user.hospital || "", location: user.location || "",
      ticketPrice: typeof user.ticketPrice === "number" ? String(user.ticketPrice) : "",
      bio: typeof user.bio === "string" ? user.bio : "",
    });
  }, [user]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => formData.append(key, value));
    try {
      const result = await updateDoctorProfile(formData).unwrap();
      saveSession({ ...result.data, token: getToken() ?? undefined });
      if (result.warning) toast.warning(result.warning);
      else toast.success("Doctor profile saved.");
      setEditing(false);
      await refetch();
    } catch (error) {
      const message = typeof error === "object" && error !== null && "data" in error && typeof error.data === "object" && error.data !== null && "message" in error.data && typeof error.data.message === "string" ? error.data.message : "Unable to save doctor profile.";
      toast.error(message);
    }
  };

  if (isLoading) return <div className="space-y-5"><Skeleton className="h-28" /><Skeleton className="h-96" /></div>;
  if (isError || !user) return <Card className="p-6 text-center"><p className="text-red-600">Unable to load your doctor profile.</p><Button className="mt-4" variant="outline" onClick={() => refetch()}>Retry</Button></Card>;

  const set = (key: keyof ProfileForm, value: string) => setForm((current) => ({ ...current, [key]: value }));
  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-6 sm:flex-row sm:items-center sm:p-8">
        <div><p className="text-sm font-semibold text-blue-700">Doctor workspace / Profile</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Professional profile</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Keep your credentials and practice information accurate for the patients you care for.</p></div>
        {!editing && <Button onClick={() => setEditing(true)}><span className="inline-flex items-center gap-2"><FiEdit2 />Edit profile</span></Button>}
      </header>
      <form onSubmit={submit} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-5 bg-slate-50/70 p-5 sm:flex-row sm:items-center sm:p-7">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-blue-100 text-blue-700"><FiUser size={25} /></div>
          <div className="flex-1"><h2 className="font-semibold text-slate-900">Profile photo</h2><p className="mt-1 text-sm text-slate-500">A clear photo helps patients recognize you.</p></div>
          <ProfileImageUpload profilePic={user.profilePic} onUploaded={(updated) => saveSession({ ...updated, token: getToken() ?? undefined })} />
        </div>
        <Section icon={<FiUser />} title="Personal information" description="Your contact details and identity.">
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Full name"><input required disabled={!editing} className={inputClassFor(editing)} value={form.fullName} onChange={(e) => set("fullName", e.target.value)} /></Field>
            <Field label="Email address"><input required type="email" disabled={!editing} className={inputClassFor(editing)} value={form.email} onChange={(e) => set("email", e.target.value)} /></Field>
            <Field label="Phone number"><input disabled={!editing} className={inputClassFor(editing)} value={form.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field label="Gender"><select disabled={!editing} className={inputClassFor(editing)} value={form.gender} onChange={(e) => set("gender", e.target.value)}><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></Field>
          </div>
        </Section>
        <Section icon={<FiAward />} title="Credentials & experience" description="Professional credentials shown on your doctor profile.">
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Medical specialization"><input disabled={!editing} className={inputClassFor(editing)} value={form.specialization} onChange={(e) => set("specialization", e.target.value)} placeholder="e.g. Cardiology" /></Field>
            <Field label="Medical registration / license number"><input disabled={!editing} className={inputClassFor(editing)} value={form.medicalLicenseNumber} onChange={(e) => set("medicalLicenseNumber", e.target.value)} placeholder="Registration number" /></Field>
            <Field label="Qualifications and degrees (comma separated)"><input disabled={!editing} className={inputClassFor(editing)} value={form.qualifications} onChange={(e) => set("qualifications", e.target.value)} placeholder="MBBS, MD" /></Field>
            <Field label="Years of experience"><input type="number" min="0" step="1" disabled={!editing} className={inputClassFor(editing)} value={form.yearsExperience} onChange={(e) => set("yearsExperience", e.target.value)} /></Field>
          </div>
        </Section>
        <Section icon={<FiBriefcase />} title="Practice details" description="Where you see patients and your consultation fee.">
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Hospital or clinic name"><input disabled={!editing} className={inputClassFor(editing)} value={form.hospital} onChange={(e) => set("hospital", e.target.value)} /></Field>
            <Field label="Clinic address"><input disabled={!editing} className={inputClassFor(editing)} value={form.location} onChange={(e) => set("location", e.target.value)} /></Field>
            <Field label="Consultation fee"><input type="number" min="0" disabled={!editing} className={inputClassFor(editing)} value={form.ticketPrice} onChange={(e) => set("ticketPrice", e.target.value)} /></Field>
          </div>
        </Section>
        <Section icon={<FiMapPin />} title="Professional biography" description="Introduce your care approach and areas of expertise.">
          <Field label="Short biography"><textarea rows={5} maxLength={2000} disabled={!editing} className={`${inputClassFor(editing)} resize-y`} value={form.bio} onChange={(e) => set("bio", e.target.value)} placeholder="Share a short introduction for your patients." /></Field>
          <p className="mt-2 text-right text-xs text-slate-400">{form.bio.length}/2000</p>
        </Section>
        {editing && <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-5 sm:flex-row sm:justify-end sm:px-7"><Button type="button" variant="outline" disabled={saving} onClick={() => { setEditing(false); setForm({ ...emptyForm, fullName: user.fullName || "", email: user.email || "", phone: user.phone || "", gender: user.gender || "other", specialization: user.specialization || "", qualifications: Array.isArray(user.qualifications) ? user.qualifications.join(", ") : "", medicalLicenseNumber: typeof user.medicalLicenseNumber === "string" ? user.medicalLicenseNumber : "", yearsExperience: typeof user.yearsExperience === "number" ? String(user.yearsExperience) : "", hospital: user.hospital || "", location: user.location || "", ticketPrice: typeof user.ticketPrice === "number" ? String(user.ticketPrice) : "", bio: typeof user.bio === "string" ? user.bio : "" }); }}>Cancel</Button><Button type="submit" disabled={saving}><span className="inline-flex items-center gap-2"><FiCheck />{saving ? "Saving profile…" : "Save profile"}</span></Button></div>}
      </form>
    </div>
  );
};
export default DoctorProfile;
