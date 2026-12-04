import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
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
};

const blankForm: PatientProfileForm = {
  fullName: "",
  phone: "",
  gender: "",
  bloodType: "",
  dateOfBirth: "",
  address: "",
  emergencyContact: { name: "", phone: "" },
};

const formFromUser = (user: User): PatientProfileForm => ({
  fullName: user.fullName || "",
  phone: user.phone || "",
  gender: user.gender || "",
  bloodType: user.bloodType || "",
  dateOfBirth: user.dateOfBirth?.slice(0, 10) || "",
  address: user.address || "",
  emergencyContact: {
    name: user.emergencyContact?.name || "",
    phone: user.emergencyContact?.phone || "",
  },
});

const PatientProfile = () => {
  const { data, isLoading, isError, refetch } = useGetMeQuery();
  const [updateMe, { isLoading: saving }] = useUpdateMeMutation();
  const user = data?.data;
  const [formState, setFormState] = useState<PatientProfileForm | null>(null);
  const form = formState ?? (user ? formFromUser(user) : blankForm);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.fullName.trim()) {
      toast.error("Enter your full name");
      return;
    }
    try {
      const response = await updateMe({
        ...form,
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        emergencyContact: {
          name: form.emergencyContact.name.trim(),
          phone: form.emergencyContact.phone.trim(),
        },
      }).unwrap();
      saveSession({ ...response.data, token: getToken() ?? undefined });
      toast.success("Profile updated");
    } catch (error: unknown) {
      const message =
        typeof error === "object" && error !== null && "data" in error &&
        typeof error.data === "object" && error.data !== null &&
        "message" in error.data && typeof error.data.message === "string"
          ? error.data.message
          : "Unable to update profile";
      toast.error(message);
    }
  };

  const setField = (field: keyof Omit<PatientProfileForm, "emergencyContact">, value: string) =>
    setFormState((current) => ({ ...(current ?? (user ? formFromUser(user) : blankForm)), [field]: value }));
  const setEmergency = (field: keyof PatientProfileForm["emergencyContact"], value: string) =>
    setFormState((current) => {
      const currentForm = current ?? (user ? formFromUser(user) : blankForm);
      return {
        ...currentForm,
        emergencyContact: { ...currentForm.emergencyContact, [field]: value },
      };
    });

  if (isLoading) return <Skeleton className="h-[600px]" />;
  if (isError || !user) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
        <p className="text-red-700">Profile information could not be loaded.</p>
        <Button className="mt-4" variant="outline" onClick={() => void refetch()}>Try again</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-sm font-medium text-blue-700">Account</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-900">My profile</h1>
        <p className="mt-2 text-slate-500">Keep your contact and personal details up to date.</p>
      </div>
      <Card className="p-5 sm:p-7">
        <div className="border-b border-slate-100 pb-6">
          <h2 className="mb-4 font-semibold text-slate-900">Profile photo</h2>
          <ProfileImageUpload
            profilePic={user.profilePic}
            onUploaded={(updated: User) => saveSession({ ...updated, token: getToken() ?? undefined })}
          />
        </div>
        <form onSubmit={save} className="space-y-5 pt-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name">
              <input required maxLength={100} className={inputClass} value={form.fullName}
                onChange={(event: ChangeEvent<HTMLInputElement>) => setField("fullName", event.target.value)} />
            </Field>
            <Field label="Email address">
              <input type="email" className={`${inputClass} bg-slate-50`} value={user.email || ""} readOnly />
              <span className="mt-1 block text-xs text-slate-500">Email changes are not currently supported.</span>
            </Field>
            <Field label="Phone number">
              <input type="tel" maxLength={30} className={inputClass} value={form.phone}
                onChange={(event: ChangeEvent<HTMLInputElement>) => setField("phone", event.target.value)} />
            </Field>
            <Field label="Date of birth">
              <input type="date" max={new Date().toISOString().slice(0, 10)} className={inputClass} value={form.dateOfBirth}
                onChange={(event: ChangeEvent<HTMLInputElement>) => setField("dateOfBirth", event.target.value)} />
            </Field>
            <Field label="Gender">
              <select className={inputClass} value={form.gender}
                onChange={(event: ChangeEvent<HTMLSelectElement>) => setField("gender", event.target.value)}>
                <option value="">Select</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Field label="Blood type">
              <input maxLength={20} className={inputClass} value={form.bloodType}
                onChange={(event: ChangeEvent<HTMLInputElement>) => setField("bloodType", event.target.value)} />
            </Field>
            <Field label="Address">
              <textarea rows={2} maxLength={500} className={inputClass} value={form.address}
                onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setField("address", event.target.value)} />
            </Field>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4 sm:p-5">
            <h2 className="font-semibold text-slate-900">Emergency contact</h2>
            <p className="mt-1 text-sm text-slate-500">Optional contact details for your account.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Contact name">
                <input maxLength={100} className={inputClass} value={form.emergencyContact.name}
                  onChange={(event: ChangeEvent<HTMLInputElement>) => setEmergency("name", event.target.value)} />
              </Field>
              <Field label="Contact phone">
                <input type="tel" maxLength={30} className={inputClass} value={form.emergencyContact.phone}
                  onChange={(event: ChangeEvent<HTMLInputElement>) => setEmergency("phone", event.target.value)} />
              </Field>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <p className="text-xs text-slate-500">Your account role and access permissions cannot be changed here.</p>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save profile"}</Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default PatientProfile;
