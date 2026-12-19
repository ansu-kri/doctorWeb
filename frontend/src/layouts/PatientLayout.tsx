import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import {
  FiActivity,
  FiBell,
  FiCalendar,
  FiChevronDown,
  FiFileText,
  FiGrid,
  FiLogOut,
  FiMenu,
  FiSearch,
  FiSettings,
  FiUser,
  FiX,
} from "react-icons/fi";
import { toast } from "sonner";
import {
  useGetMeQuery,
  useGetNotificationsQuery,
  useLogoutMutation,
} from "../app/auth/authApi";
import { clearSession, getToken } from "../utils/auth";
import { mediaUrl } from "../utils/assets";

const navigation = [
  { label: "Dashboard", to: "/dashboard", icon: <FiGrid />, end: true },
  { label: "Find Doctors", to: "/doctors", icon: <FiSearch /> },
  { label: "My Appointments", to: "/appointments", icon: <FiCalendar /> },
  { label: "Medical Records", to: "/medical-records", icon: <FiFileText /> },
  { label: "Notifications", to: "/notifications", icon: <FiBell /> },
  { label: "My Profile", to: "/profile", icon: <FiUser /> },
  { label: "Settings", to: "/settings", icon: <FiSettings /> },
];

const pageDetails: Record<string, { title: string; description: string }> = {
  "/dashboard": {
    title: "Dashboard",
    description: "Your care, all in one place",
  },
  "/appointments": {
    title: "My appointments",
    description: "Review and manage your visits",
  },
  "/medical-records": {
    title: "Medical records",
    description: "Your health information and visit history",
  },
  "/notifications": {
    title: "Notifications",
    description: "Updates about your care",
  },
  "/profile": {
    title: "My profile",
    description: "Your personal and contact information",
  },
  "/patient/profile": {
    title: "My profile",
    description: "Your personal and contact information",
  },
  "/settings": {
    title: "Settings",
    description: "Manage your patient account",
  },
  "/patient/settings": {
    title: "Settings",
    description: "Manage your patient account",
  },
  "/doctors": {
    title: "Find doctors",
    description: "Explore care from trusted specialists",
  },
  "/book": {
    title: "Book an appointment",
    description: "Choose a doctor and a time that works for you",
  },
};

const homeForRole = (role: string) =>
  role === "admin"
    ? "/admin"
    : role === "doctor" || role === "doctors"
      ? "/doctor/dashboard"
      : "/unauthorized";

const PatientLayout = () => {
  const location = useLocation();
  const token = getToken();
  const { data, isLoading, isError, error } = useGetMeQuery(undefined, {
    skip: !token,
  });
  const { data: notificationsResponse } = useGetNotificationsQuery(undefined, {
    skip: !token,
  });
  const [logout, { isLoading: loggingOut }] = useLogoutMutation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [, refreshAuthState] = useState(0);

  useEffect(() => {
    const handleAuthChange = () => refreshAuthState((current) => current + 1);
    window.addEventListener("medicare-auth", handleAuthChange);
    return () => window.removeEventListener("medicare-auth", handleAuthChange);
  }, []);

  useEffect(() => {
    setProfileMenuOpen(false);
  }, [location.pathname]);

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
    return (
      <div className="grid min-h-screen place-items-center text-slate-500">
        Checking patient access…
      </div>
    );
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
  const unreadCount =
    notificationsResponse?.data.filter((notification) => !notification.isRead)
      .length ?? 0;
  const page =
    pageDetails[location.pathname] ??
    (location.pathname.startsWith("/doctors/")
      ? {
          title: "Doctor details",
          description: "Learn more about your care provider",
        }
      : location.pathname.startsWith("/book")
        ? {
            title: "Book an appointment",
            description: "Choose a doctor and a time that works for you",
          }
        : {
            title: "Patient portal",
            description: "Appointments and care information",
          });
  const avatarSrc = mediaUrl(user.profilePic);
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
    <div className="patient-shell bg-[#f6f9fc]">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation drawer"
          className="fixed inset-0 z-[60] bg-slate-950/45 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        id="patient-navigation"
        className={`patient-sidebar flex flex-col border-r border-slate-200/80 bg-white px-4 py-5 shadow-[8px_0_24px_rgba(15,35,65,0.04)] ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="mb-8 flex shrink-0 items-center justify-between px-1">
          <Link
            to="/dashboard"
            className="flex items-center gap-3"
            onClick={() => setMobileOpen(false)}
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#1769d2] text-white shadow-sm shadow-blue-900/15">
              <FiActivity size={21} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[16px] font-bold leading-5 tracking-tight text-[#12233f]">
                Medicare
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                Patient care
              </span>
            </span>
          </Link>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close patient navigation"
          >
            <FiX size={20} />
          </button>
        </div>
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          Menu
        </p>
        <nav
          className="min-h-0 flex-1 space-y-1 overflow-y-auto pb-5"
          aria-label="Patient navigation"
        >
          {navigation.map(({ label, to, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `group flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  isActive || location.pathname === `/patient${to}`
                    ? "bg-[#edf5ff] text-[#1769d2]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-[#12233f]"
                }`
              }
            >
              <span
                className="shrink-0 [&>svg]:h-[18px] [&>svg]:w-[18px]"
                aria-hidden="true"
              >
                {icon}
              </span>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto shrink-0 border-t border-slate-100 pt-4">
          <Link
            to="/profile"
            onClick={() => setMobileOpen(false)}
            className="mb-2 flex min-w-0 items-center gap-3 rounded-xl p-2 transition-colors hover:bg-slate-50"
          >
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt=""
                className="h-10 w-10 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#edf5ff] text-sm font-semibold text-[#1769d2]">
                {initials}
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-[#182b48]">
                {name}
              </span>
              <span className="block truncate text-xs text-slate-500">
                Patient account
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 disabled:opacity-60"
          >
            <FiLogOut size={17} aria-hidden="true" />
            {loggingOut ? "Signing out…" : "Logout"}
          </button>
          <div className="mt-4 border-t border-slate-100 px-2 pt-4">
            <p className="text-[11px] leading-5 text-slate-400">
              Your health journey, supported at every step.
            </p>
          </div>
        </div>
      </aside>
      <div className="patient-main-panel min-w-0 lg:ml-[260px]">
        <header className="sticky top-0 z-30 flex min-h-[72px] items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open patient navigation"
              aria-expanded={mobileOpen}
              aria-controls="patient-navigation"
            >
              <FiMenu size={21} />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-semibold tracking-tight text-[#172a46] sm:text-base">
                {page.title}
              </h1>
              <p className="hidden truncate text-xs text-slate-500 sm:block">
                {page.description}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/notifications"
              className="relative rounded-xl p-2.5 text-slate-500 transition-colors hover:bg-slate-50 hover:text-[#1769d2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label={
                unreadCount
                  ? `Notifications, ${unreadCount} unread`
                  : "Notifications"
              }
            >
              <FiBell size={19} />
              {unreadCount > 0 && (
                <span
                  className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white"
                  aria-hidden="true"
                />
              )}
            </Link>
            <div className="relative">
              <button
                type="button"
                aria-expanded={profileMenuOpen}
                aria-controls="patient-profile-menu"
                aria-label="Open profile options"
                onClick={() => setProfileMenuOpen((open) => !open)}
                className="flex items-center gap-2 rounded-xl p-1.5 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt=""
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-[#edf5ff] text-xs font-semibold text-[#1769d2]">
                    {initials}
                  </span>
                )}
                <span className="hidden max-w-36 truncate text-[13px] font-medium text-slate-700 sm:block">
                  {name}
                </span>
                <span className="sr-only">Open profile menu</span>
                <FiChevronDown
                  className={`hidden text-slate-400 transition-transform sm:block ${profileMenuOpen ? "rotate-180" : ""}`}
                  size={14}
                  aria-hidden="true"
                />
              </button>
              {profileMenuOpen && (
                <div
                  id="patient-profile-menu"
                  className="absolute right-0 top-full z-40 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/10"
                >
                  <Link
                    to="/profile"
                    className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    My profile
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60"
                  >
                    {loggingOut ? "Signing out…" : "Logout"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="patient-main-scroll min-w-0 p-4 sm:p-6 lg:px-8 lg:py-7">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default PatientLayout;
