import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import {
  FiActivity,
  FiCalendar,
  FiCheck,
  FiCheckCircle,
  FiLock,
  FiMail,
  FiPhone,
  FiShield,
  FiUser,
} from "react-icons/fi";
import Button from "../components/ui/Button";
import { useSignupMutation } from "../app/auth/authApi";
import { saveSession } from "../utils/auth";
import {
  uploadFormDataWithProgress,
  validateImageFile,
} from "../utils/imageUpload";
import type { AuthResponse } from "../app/auth/authApi";
import "./Signup.css";

interface SignupForm {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: "patient" | "doctor";
  gender: string;
  phone: string;
}
type FormErrors = Partial<Record<keyof SignupForm | "terms", string>>;

const initialForm: SignupForm = {
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
  role: "patient",
  gender: "female",
  phone: "",
};
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+?[\d\s().-]{7,20}$/;
const passwordRules = [
  {
    label: "At least 8 characters",
    test: (value: string) => value.length >= 8,
  },
  {
    label: "One uppercase letter",
    test: (value: string) => /[A-Z]/.test(value),
  },
  { label: "One number", test: (value: string) => /\d/.test(value) },
  {
    label: "One special character",
    test: (value: string) => /[^A-Za-z0-9]/.test(value),
  },
];

const getErrorMessage = (error: unknown): string => {
  if (typeof error === "object" && error !== null && "data" in error) {
    const data = error.data;
    if (
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
    ) {
      const message = data.message;
      if (/email already exists|duplicate/i.test(message))
        return "An account with this email already exists. Try logging in.";
      if (/failed to fetch|network/i.test(message))
        return "We couldn�t reach the server. Check your connection and try again.";
      return message;
    }
  }
  if (
    error instanceof Error &&
    /failed to fetch|network/i.test(error.message)
  ) {
    return "We couldn�t reach the server. Check your connection and try again.";
  }
  return "We couldn�t create your account right now. Please try again.";
};

function BrandMark() {
  return (
    <span className="signup-brand-mark" aria-hidden="true">
      <FiActivity />
    </span>
  );
}

export default function Signup() {
  const [signup, { isLoading }] = useSignupMutation();
  const navigate = useNavigate();
  const [form, setForm] = useState<SignupForm>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<
    Partial<Record<keyof SignupForm, boolean>>
  >({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [profilePic, setProfilePic] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const busy = submitting || isLoading;

  useEffect(
    () => () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const strength = useMemo(
    () => passwordRules.filter((rule) => rule.test(form.password)).length,
    [form.password],
  );

  const validate = (values: SignupForm, terms: boolean): FormErrors => {
    const next: FormErrors = {};
    if (!values.fullName.trim()) next.fullName = "Please enter your full name.";
    else if (values.fullName.trim().length > 100)
      next.fullName = "Name must be 100 characters or fewer.";
    if (!values.email.trim()) next.email = "Please enter your email address.";
    else if (!emailPattern.test(values.email.trim()))
      next.email = "Enter a valid email address.";
    if (!values.phone.trim()) next.phone = "Please enter your phone number.";
    else if (
      !phonePattern.test(values.phone.trim()) ||
      values.phone.replace(/\D/g, "").length < 7
    )
      next.phone = "Enter a valid phone number.";
    if (!values.password) next.password = "Please create a password.";
    else if (strengthFor(values.password) !== 4)
      next.password = "Please meet all password requirements.";
    if (!values.confirmPassword)
      next.confirmPassword = "Please confirm your password.";
    else if (values.password !== values.confirmPassword)
      next.confirmPassword = "Passwords don�t match.";
    if (!terms)
      next.terms = "Please accept the Terms and Conditions to continue.";
    return next;
  };
  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target;
    const updated = { ...form, [name]: value };
    setForm(updated);
    if (touched[name as keyof SignupForm])
      setErrors(validate(updated, acceptedTerms));
  };
  const handleBlur = (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const name = event.target.name as keyof SignupForm;
    const newTouched = { ...touched, [name]: true };
    setTouched(newTouched);
    setErrors(validate(form, acceptedTerms));
  };
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(form, acceptedTerms);
    setErrors(nextErrors);
    setTouched({
      fullName: true,
      email: true,
      phone: true,
      password: true,
      confirmPassword: true,
      gender: true,
      role: true,
    });
    if (Object.keys(nextErrors).length) {
      toast.error("Please check the highlighted fields.");
      return;
    }
    const payload = new FormData();
    payload.append("fullName", form.fullName.trim());
    payload.append("email", form.email.trim().toLowerCase());
    payload.append("password", form.password);
    payload.append("role", form.role);
    payload.append("gender", form.gender);
    payload.append("phone", form.phone.trim());
    if (profilePic) payload.append("profilePic", profilePic);
    try {
      setSubmitting(true);
      const response = profilePic
        ? await uploadFormDataWithProgress<AuthResponse>(
            "/api/signup",
            payload,
            setUploadProgress,
          )
        : await signup(payload).unwrap();
      saveSession(response);
      toast.success("Your Medicare account is ready.");
      navigate(
        response.role === "doctor" || response.role === "doctors"
          ? "/doctor/dashboard"
          : "/dashboard",
      );
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };
  const handleProfilePic = (file?: File) => {
    if (!file) return;
    const error = validateImageFile(file);
    if (error) {
      toast.error(error);
      return;
    }
    setProfilePic(file);
    setPreview(URL.createObjectURL(file));
  };
  const errorFor = (name: keyof SignupForm) =>
    touched[name] ? errors[name] : undefined;
  const inputClass = (name: keyof SignupForm) =>
    `signup-input${errorFor(name) ? " has-error" : ""}`;

  return (
    <main className="signup-page">
      <section className="signup-shell" aria-label="Create a Medicare account">
        <aside className="signup-story">
          <div className="signup-story-top">
            <Link to="/" className="signup-brand" aria-label="Medicare home">
              <BrandMark />
              <span>
                medicare<span className="signup-brand-dot">.</span>
              </span>
            </Link>
            <span className="signup-trust-label">
              <FiShield /> Care you can count on
            </span>
          </div>
          <div className="signup-story-copy">
            <p className="signup-eyebrow">A healthier you, starts here</p>
            <h1>
              Your Health Journey <span>Starts Here.</span>
            </h1>
            <p className="signup-story-description">
              Connect with trusted healthcare professionals and make every step
              of your care feel a little easier.
            </p>
          </div>
          <div className="signup-illustration" aria-hidden="true">
            <div className="signup-orbit orbit-one" />
            <div className="signup-orbit orbit-two" />
            <div className="signup-illustration-glow" />
            <div className="signup-doctor-card">
              <div className="signup-doctor-art">
                <div className="doctor-hair" />
                <div className="doctor-face">
                  <i />
                  <i />
                  <b />
                </div>
                <div className="doctor-neck" />
                <div className="doctor-coat">
                  <span className="coat-cross">+</span>
                </div>
                <div className="doctor-stethoscope" />
              </div>
              <div className="doctor-card-info">
                <span className="doctor-online">
                  <i /> Available today
                </span>
                <strong>Your care team</strong>
                <small>Here when you need us</small>
              </div>
            </div>
            <div className="signup-float-card float-appointment">
              <span className="float-icon">
                <FiCalendar />
              </span>
              <span>
                <strong>Care, made simple</strong>
                <small>Book your next visit</small>
              </span>
              <FiCheckCircle className="float-check" />
            </div>
            <div className="signup-float-card float-protected">
              <span className="float-shield">
                <FiShield />
              </span>
              <span>
                <strong>Private & secure</strong>
                <small>Your information is protected</small>
              </span>
            </div>
            <div className="signup-decor decor-cross">+</div>
            <div className="signup-decor decor-dot" />
          </div>
          <div className="signup-benefits">
            <div>
              <span>
                <FiCheck />
              </span>{" "}
              Verified healthcare professionals
            </div>
            <div>
              <span>
                <FiCheck />
              </span>{" "}
              Easy appointment booking
            </div>
            <div>
              <span>
                <FiCheck />
              </span>{" "}
              Secure patient information
            </div>
          </div>
          <p className="signup-story-footer">
            Thoughtful care, for every chapter of life.
          </p>
        </aside>

        <section className="signup-form-panel">
          <div className="signup-mobile-brand">
            <Link to="/" className="signup-brand">
              <BrandMark />
              <span>
                medicare<span className="signup-brand-dot">.</span>
              </span>
            </Link>
            <span>
              <FiShield /> Secure signup
            </span>
          </div>
          <div className="signup-form-wrap">
            <div className="signup-form-heading">
              <span className="signup-step">GET STARTED</span>
              <h2>Create your account</h2>
              <p>Join Medicare for a more connected care experience.</p>
            </div>
            <form className="signup-form" onSubmit={handleSubmit} noValidate>
              <div className="signup-field">
                <label htmlFor="signup-name">Full name</label>
                <div className="signup-control">
                  <FiUser />
                  <input
                    id="signup-name"
                    name="fullName"
                    autoComplete="name"
                    placeholder="e.g. Alex Morgan"
                    value={form.fullName}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={inputClass("fullName")}
                    aria-invalid={!!errorFor("fullName")}
                    aria-describedby={
                      errorFor("fullName") ? "signup-name-error" : undefined
                    }
                  />
                </div>
                {errorFor("fullName") && (
                  <span className="signup-error" id="signup-name-error">
                    {errorFor("fullName")}
                  </span>
                )}
              </div>
              <div className="signup-field-row">
                <div className="signup-field">
                  <label htmlFor="signup-email">Email address</label>
                  <div className="signup-control">
                    <FiMail />
                    <input
                      id="signup-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={inputClass("email")}
                      aria-invalid={!!errorFor("email")}
                      aria-describedby={
                        errorFor("email") ? "signup-email-error" : undefined
                      }
                    />
                  </div>
                  {errorFor("email") && (
                    <span className="signup-error" id="signup-email-error">
                      {errorFor("email")}
                    </span>
                  )}
                </div>
                <div className="signup-field">
                  <label htmlFor="signup-phone">Phone number</label>
                  <div className="signup-control">
                    <FiPhone />
                    <input
                      id="signup-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+1 (555) 000-0000"
                      value={form.phone}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={inputClass("phone")}
                      aria-invalid={!!errorFor("phone")}
                      aria-describedby={
                        errorFor("phone") ? "signup-phone-error" : undefined
                      }
                    />
                  </div>
                  {errorFor("phone") && (
                    <span className="signup-error" id="signup-phone-error">
                      {errorFor("phone")}
                    </span>
                  )}
                </div>
              </div>
              <div className="signup-field-row">
                <div className="signup-field">
                  <label htmlFor="signup-role">I�m joining as</label>
                  <div className="signup-control select-control">
                    <FiActivity />
                    <select
                      id="signup-role"
                      name="role"
                      value={form.role}
                      onChange={handleChange}
                      className={inputClass("role")}
                    >
                      <option value="patient">Patient</option>
                      <option value="doctor">Doctor</option>
                    </select>
                  </div>
                </div>
                <div className="signup-field">
                  <label htmlFor="signup-gender">Gender</label>
                  <div className="signup-control select-control">
                    <FiUser />
                    <select
                      id="signup-gender"
                      name="gender"
                      value={form.gender}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={inputClass("gender")}
                    >
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="signup-field">
                <label htmlFor="signup-password">Password</label>
                <div className="signup-control">
                  <FiLock />
                  <input
                    id="signup-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Create a secure password"
                    value={form.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={inputClass("password")}
                    aria-invalid={!!errorFor("password")}
                    aria-describedby="signup-password-rules"
                  />
                  <button
                    type="button"
                    className="signup-eye"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <AiOutlineEyeInvisible />
                    ) : (
                      <AiOutlineEye />
                    )}
                  </button>
                </div>
                {form.password && (
                  <div
                    className="signup-strength"
                    aria-label={`Password strength ${strength} of 4`}
                  >
                    <div className="signup-strength-bars">
                      {passwordRules.map((rule, index) => (
                        <i
                          key={rule.label}
                          className={
                            index < strength ? `strength-${strength}` : ""
                          }
                        />
                      ))}
                    </div>
                    <span>
                      {["", "Weak", "Fair", "Good", "Strong"][strength]}
                    </span>
                  </div>
                )}
                <div
                  className="signup-password-rules"
                  id="signup-password-rules"
                >
                  {passwordRules.map((rule) => (
                    <span
                      className={rule.test(form.password) ? "rule-met" : ""}
                      key={rule.label}
                    >
                      <FiCheck />
                      {rule.label}
                    </span>
                  ))}
                </div>
                {errorFor("password") && (
                  <span className="signup-error">{errorFor("password")}</span>
                )}
              </div>
              <div className="signup-field">
                <label htmlFor="signup-confirm">Confirm password</label>
                <div className="signup-control">
                  <FiLock />
                  <input
                    id="signup-confirm"
                    name="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Enter your password again"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={inputClass("confirmPassword")}
                    aria-invalid={!!errorFor("confirmPassword")}
                    aria-describedby={
                      errorFor("confirmPassword")
                        ? "signup-confirm-error"
                        : undefined
                    }
                  />
                  <button
                    type="button"
                    className="signup-eye"
                    onClick={() => setShowConfirm(!showConfirm)}
                    aria-label={
                      showConfirm
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                  >
                    {showConfirm ? <AiOutlineEyeInvisible /> : <AiOutlineEye />}
                  </button>
                </div>
                {errorFor("confirmPassword") && (
                  <span className="signup-error" id="signup-confirm-error">
                    {errorFor("confirmPassword")}
                  </span>
                )}
              </div>
              <div className="signup-profile-upload">
                <div className="signup-avatar">
                  {preview ? (
                    <img src={preview} alt="Profile preview" />
                  ) : (
                    <FiUser />
                  )}
                </div>
                <div>
                  <strong>
                    Add a profile photo <span>(optional)</span>
                  </strong>
                  <small>JPG, PNG, GIF or WebP</small>
                </div>
                <label className="signup-upload-button">
                  Choose photo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    disabled={busy}
                    onChange={(event) => {
                      handleProfilePic(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </label>
              </div>
              {busy && profilePic && (
                <div
                  className="signup-upload-progress"
                  role="progressbar"
                  aria-label="Profile photo upload progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={uploadProgress}
                >
                  <i style={{ width: `${uploadProgress}%` }} />
                </div>
              )}
              <div className="signup-terms">
                <label>
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(event) => {
                      setAcceptedTerms(event.target.checked);
                      setErrors((previous) => ({
                        ...previous,
                        terms: event.target.checked
                          ? undefined
                          : "Please accept the Terms and Conditions to continue.",
                      }));
                    }}
                  />
                  <span className="signup-checkbox">
                    <FiCheck />
                  </span>
                  <span>
                    I agree to the{" "}
                    <a href="/terms" target="_blank" rel="noreferrer">
                      Terms and Conditions
                    </a>{" "}
                    and{" "}
                    <a href="/privacy" target="_blank" rel="noreferrer">
                      Privacy Policy
                    </a>
                    .
                  </span>
                </label>
                {errors.terms && (
                  <span className="signup-error">{errors.terms}</span>
                )}
              </div>
              <Button type="submit" className="signup-submit" disabled={busy}>
                {busy ? (
                  <>
                    <span className="signup-spinner" />
                    Creating your account�
                  </>
                ) : (
                  <>
                    Create account <span aria-hidden="true">?</span>
                  </>
                )}
              </Button>
              <p className="signup-login">
                Already have an account? <Link to="/login">Log in</Link>
              </p>
            </form>
            <div className="signup-secure-note">
              <FiShield />
              <span>Your information is encrypted and securely protected.</span>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}

function strengthFor(value: string) {
  return passwordRules.filter((rule) => rule.test(value)).length;
}
