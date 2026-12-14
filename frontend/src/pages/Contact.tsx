import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { FaArrowRight, FaRegEnvelope, FaRegCommentDots } from "react-icons/fa";
import { FiMessageCircle, FiShield } from "react-icons/fi";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Field, { inputClass } from "../components/ui/Field";
import { useSendContactMutation } from "../app/auth/authApi";
interface ContactForm {
  name: string;
  email: string;
  subject: string;
  message: string;
}
interface Errors {
  email?: string;
  subject?: string;
  message?: string;
}
const getErrorMessage = (
  error: unknown,
  fallback = "Something went wrong",
): string => {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "data" in error) {
    const data = error.data;
    if (
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
    )
      return data.message;
  }
  return fallback;
};
const Contact = () => {
  const [form, setForm] = useState<ContactForm>({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [sendContact, { isLoading }] = useSendContactMutation();
  const validate = () => {
    const next: Errors = {};
    if (!form.email.includes("@")) next.email = "Enter a valid email";
    if (!form.subject.trim()) next.subject = "Subject is required";
    if (form.message.trim().length < 10)
      next.message = "Please add a bit more detail";
    setErrors(next);
    return Object.keys(next).length === 0;
  };
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      await sendContact(form).unwrap();
      toast.success("Message sent. Our team will reply shortly.");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
    }
  };
  return (
    <div className="min-h-[75vh] bg-[#f5f8fc] pb-16">
      <section className="bg-[#123b64] text-white">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-200">
            Medicare support
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            How can we help?
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-blue-100">
            Send our team a message about appointments, records, or specialist
            questions. We’ll follow up through the email address you provide.
          </p>
        </div>
      </section>
      <main className="mx-auto -mt-5 grid max-w-7xl gap-5 px-4 sm:px-8 lg:grid-cols-[.78fr_1.22fr]">
        <aside className="rounded-3xl bg-[#0d2d4d] p-7 text-white shadow-[0_18px_42px_rgba(18,44,75,.16)] sm:p-9">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-blue-200">
            <FiMessageCircle className="h-6 w-6" />
          </div>
          <h2 className="mt-7 text-2xl font-semibold">Talk to our care team</h2>
          <p className="mt-3 text-sm leading-6 text-blue-100">
            Use the contact form to reach Medicare support. Please avoid
            including sensitive medical details in your message.
          </p>
          <div className="mt-8 space-y-4 border-t border-white/15 pt-6">
            <div className="flex gap-3">
              <FaRegEnvelope className="mt-1 text-blue-200" />
              <div>
                <p className="text-sm font-semibold">Email support</p>
                <p className="mt-1 text-sm text-blue-100">
                  Send a message through this page
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <FaRegCommentDots className="mt-1 text-blue-200" />
              <div>
                <p className="text-sm font-semibold">
                  Appointments and records
                </p>
                <p className="mt-1 text-sm text-blue-100">
                  Tell us what you need help with
                </p>
              </div>
            </div>
          </div>
          <div className="mt-8 flex gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
            <FiShield className="mt-0.5 shrink-0 text-blue-200" />
            <p className="text-xs leading-5 text-blue-100">
              Your message is sent to the Medicare support team for follow-up.
            </p>
          </div>
          <Link
            to="/doctors"
            className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-blue-200"
          >
            Browse doctors <FaArrowRight />
          </Link>
        </aside>
        <Card className="rounded-3xl border-slate-200 p-5 shadow-[0_18px_48px_rgba(18,44,75,.08)] sm:p-8 lg:p-10">
          <div className="mb-7">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-blue-700">
              Contact form
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#142744]">
              Send us a message
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Fields marked required must be completed.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Name">
                <input
                  autoComplete="name"
                  className={inputClass}
                  placeholder="Your name"
                  value={form.name}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setForm({ ...form, name: e.target.value })
                  }
                />
              </Field>
              <Field label="Email" error={errors.email}>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  className={inputClass}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setForm({ ...form, email: e.target.value })
                  }
                />
              </Field>
            </div>
            <Field label="Subject" error={errors.subject}>
              <input
                required
                className={inputClass}
                placeholder="What can we help with?"
                value={form.subject}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setForm({ ...form, subject: e.target.value })
                }
              />
            </Field>
            <Field label="Message" error={errors.message}>
              <textarea
                required
                rows={6}
                className={inputClass + " resize-y"}
                placeholder="Share a few details so we can direct your message to the right team."
                value={form.message}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                  setForm({ ...form, message: e.target.value })
                }
              />
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
              <p className="max-w-xs text-xs leading-5 text-slate-400">
                We’ll use your email to respond to this message.
              </p>
              <Button
                type="submit"
                disabled={isLoading}
                className="min-h-12 rounded-xl px-6"
              >
                {isLoading ? "Sending..." : "Send message"}{" "}
                {!isLoading && <FaArrowRight />}
              </Button>
            </div>
          </form>
        </Card>
      </main>
    </div>
  );
};
export default Contact;
