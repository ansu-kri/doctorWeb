import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import {
  FiBell,
  FiCalendar,
  FiFileText,
  FiGrid,
  FiHeart,
  FiLogOut,
  FiMenu,
  FiSearch,
  FiSettings,
  FiUser,
  FiX,
} from "react-icons/fi";
import { toast } from "sonner";
import { useGetMeQuery, useLogoutMutation } from "../app/auth/authApi";
import { clearSession, getToken } from "../utils/auth";

const navigation = [
  { label: "Dashboard", to: "/dashboard", icon: <FiGrid />, end: true },
  { label: "Find doctors", to: "/doctors", icon: <FiSearch /> },
  { label: "My appointments", to: "/appointments", icon: <FiCalendar /> },
  { label: "Medical records", to: "/medical-records", icon: <FiFileText /> },
  { label: "Notifications", to: "/notifications", icon: <FiBell /> },
  { label: "My profile", to: "/profile", icon: <FiUser /> },
  { label: "Settings", to: "/settings", icon: <FiSettings /> },
];

const homeForRole = (role: string) =>
  role === "admin"
    ? "/admin"
    : role === "doctor" || role === "doctors"
      ? "/doctor/dashboard"
      : "/unauthorized";

const PatientLayout = () => {
  const location = useLocation();
  const token = getToken();
  const { data, isLoading, isError, error } = useGetMeQuery(undefined, { skip: !token });
  const [logout, { isLoading: loggingOut }] = useLogoutMutation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [, refreshAuthState] = useState(0);

  useEffect(() => {
    const handleAuthChange = () => refreshAuthState((current) => current + 1);
    window.addEventListener("medicare-auth", handleAuthChange);
    return () => window.removeEventListener("medicare-auth", handleAuthChange);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileOpen]);

  if (!token) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }
  if (isLoading) {
    return <div className="grid min-h-screen place-items-center text-slate-500">Checking patient access…</div>;
  }
  if (isError) {
    const status =
      typeof error === "object" && error !== null && "status" in error
        ? error.status
        : undefined;
    if (status === 401) {
      return (
        <Navigate
          to="/login"
          replace
          state={{ from: `${location.pathname}${location.search}` }}
        />
      );
    }
    return <Navigate to="/unauthorized" replace />;
  }
  const user = data?.data;
  if (!user || user.role !== "patient") {
    return <Navigate to={homeForRole(String(user?.role ?? ""))} replace />;
  }

  const name = user.fullName || "Patient";
  const initials = name.trim().charAt(0).toUpperCase() || "P";
  const handleLogout = async () => {
    try {
      await logout().unwrap();
    } catch {
      toast.error("Could not reach the server; signing out locally.");
    } finally {
      clearSession();
      window.location.assign("/");
    }
  };

  return (
    <div className="patient-shell bg-slate-50">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation drawer"
          className="fixed inset-0 z-[60] bg-slate-950/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={`patient-sidebar border-r border-slate-200 bg-white p-4 shadow-sm ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="mb-8 flex h-12 items-center justify-between px-1">
          <Link to="/dashboard" className="flex items-center gap-3" onClick={() => setMobileOpen(false)}>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#2563EB] text-sm font-bold text-white">
              M
            </span>
            <span>
              <span className="block font-bold leading-5 text-slate-900">Medicare</span>
              <span className="block text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
                Patient portal
              </span>
            </span>
          </Link>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close patient navigation"
          >
            <FiX size={20} />
          </button>
        </div>
        <nav className="space-y-1" aria-label="Patient navigation">
          {navigation.map(({ label, to, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-blue-50 text-[#2563EB]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              <span className="shrink-0 [&>svg]:h-[18px] [&>svg]:w-[18px]" aria-hidden="true">{icon}</span>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-8 border-t border-slate-100 pt-4">
          <div className="mb-3 flex items-center gap-3 px-1">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-blue-100 text-sm font-semibold text-[#2563EB]">
              {initials}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-slate-800">{name}</span>
              <span className="block text-xs text-slate-500">Patient</span>
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
          >
            <FiLogOut size={18} aria-hidden="true" />
            {loggingOut ? "Signing out…" : "Log out"}
          </button>
        </div>
        <div className="mt-5 rounded-2xl bg-blue-50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-900">
            <FiHeart aria-hidden="true" /> Your care, connected
          </div>
          <p className="mt-1 text-xs leading-5 text-blue-800">
            Browse specialists and manage your upcoming visits.
          </p>
        </div>
      </aside>
      <div className="patient-main-panel min-w-0 lg:ml-[260px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open patient navigation"
              aria-expanded={mobileOpen}
            >
              <FiMenu size={21} />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">Patient portal</p>
              <p className="hidden text-xs text-slate-400 sm:block">Appointments and care information</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/notifications"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-[#2563EB]"
              aria-label="Notifications"
            >
              <FiBell size={19} />
            </Link>
            <Link to="/profile" className="flex items-center gap-2 rounded-xl p-1.5 pr-2 hover:bg-slate-50">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-blue-100 text-sm font-semibold text-[#2563EB]">
                {initials}
              </span>
              <span className="hidden max-w-36 truncate text-sm font-medium text-slate-700 sm:block">
                {name}
              </span>
            </Link>
          </div>
        </header>
        <main className="patient-main-scroll min-w-0 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default PatientLayout;
