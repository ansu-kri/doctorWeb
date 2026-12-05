import { Link, useNavigate } from "react-router-dom";
import {
  FiArrowRight,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiFileText,
  FiPlus,
  FiSearch,
  FiUser,
  FiXCircle,
} from "react-icons/fi";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import AppointmentStatusBadge from "../../components/patient/AppointmentStatusBadge";
import { useGetMeQuery, useGetPatientDashboardQuery } from "../../app/auth/authApi";
import { formatCurrency, formatDate, mediaUrl } from "../../utils/assets";

const PatientDashboard = () => {
  const navigate = useNavigate();
  const { data: userResponse } = useGetMeQuery();
  const {
    data: dashboardResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetPatientDashboardQuery();
  const data = dashboardResponse?.data;
  const totals = data?.totals;

  if (isLoading) {
    return (
      <div className="space-y-6" aria-label="Loading dashboard">
        <Skeleton className="h-52 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[1, 2, 3, 4, 5].map((item) => <Skeleton key={item} className="h-28 rounded-2xl" />)}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }
  if (isError || !data || !totals) {
    const message =
      typeof error === "object" && error !== null && "data" in error &&
      typeof error.data === "object" && error.data !== null &&
      "message" in error.data && typeof error.data.message === "string"
        ? error.data.message
        : "Your dashboard could not be loaded.";
    return (
      <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
        <p className="font-medium text-red-700">{message}</p>
        <Button className="mt-4" variant="outline" onClick={() => void refetch()}>Try again</Button>
      </div>
    );
  }

  const cards = [
    { title: "Total appointments", value: totals.total, icon: <FiCalendar />, tone: "bg-blue-50 text-blue-700" },
    { title: "Upcoming", value: totals.upcoming, icon: <FiClock />, tone: "bg-sky-50 text-sky-700" },
    { title: "Pending", value: totals.pending, icon: <FiPlus />, tone: "bg-amber-50 text-amber-700" },
    { title: "Completed", value: totals.completed, icon: <FiCheckCircle />, tone: "bg-emerald-50 text-emerald-700" },
    { title: "Cancelled", value: totals.cancelled, icon: <FiXCircle />, tone: "bg-slate-100 text-slate-600" },
  ];
  const recentAppointments = data.recentAppointments ?? [];
  const nextAppointment = data.nextAppointment;
  const patientName = userResponse?.data.fullName?.trim() || "there";

  return (
    <div className="mx-auto max-w-[1440px] space-y-7">
      <section className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-[0_8px_28px_rgba(16,54,102,0.06)]">
        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.72fr)] lg:items-center lg:p-8">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">Your patient portal</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#142744] sm:text-[30px]">
              Welcome, {patientName}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
              Manage your care, stay on top of appointments, and find the right specialist for you.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/doctors"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#1769d2] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1258b8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                <FiSearch aria-hidden="true" /> Find a doctor
              </Link>
              <Link
                to="/appointments"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-[#233854] transition-colors hover:border-blue-200 hover:bg-blue-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                <FiCalendar aria-hidden="true" /> My appointments
              </Link>
            </div>
          </div>
          {nextAppointment && (
            <div className="rounded-xl border border-blue-100 bg-[#f4f8ff] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-blue-700">Next appointment</p>
                <AppointmentStatusBadge status={nextAppointment.status} />
              </div>
              <p className="mt-3 truncate text-base font-semibold text-[#172a46]">
                {nextAppointment.doctor?.fullName || "Doctor"}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {formatDate(nextAppointment.appointmentDate)} · {nextAppointment.timeSlot}
              </p>
              {nextAppointment.doctor?.specialization && (
                <p className="mt-1 text-sm text-slate-500">{nextAppointment.doctor.specialization}</p>
              )}
              <Link
                to="/appointments"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 focus-visible:outline-none focus-visible:underline"
              >
                View appointment <FiArrowRight aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </section>

      <section aria-label="Appointment statistics">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#172a46]">Appointments overview</h2>
            <p className="mt-1 text-sm text-slate-500">A snapshot of your visit history.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {cards.map(({ title, value, icon, tone }) => (
            <Card key={title} className="flex min-h-[112px] items-center gap-4 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-blue-100 hover:shadow-[0_12px_30px_rgba(15,35,65,0.08)] sm:p-5">
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl [&>svg]:h-[19px] [&>svg]:w-[19px] ${tone}`} aria-hidden="true">
                {icon}
              </span>
              <div className="min-w-0">
                <p className="text-[13px] leading-5 text-slate-500">{title}</p>
                <p className="mt-0.5 text-[25px] font-semibold tracking-tight text-[#172a46]">{value}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-[#172a46]">Recent appointment activity</h2>
            <p className="mt-1 text-sm text-slate-500">The latest updates from your booking history.</p>
          </div>
          <Link to="/appointments" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-800 focus-visible:outline-none focus-visible:underline">
            View all <FiArrowRight aria-hidden="true" />
          </Link>
        </div>
        {recentAppointments.length === 0 ? (
          <div className="px-5 py-7 sm:px-6">
            <EmptyState
              title="No appointments yet"
              description="Your appointment activity will appear here after you book a visit."
              actionLabel="Find a doctor"
              onAction={() => navigate("/doctors")}
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentAppointments.map((appointment) => {
              const doctorName = appointment.doctor?.fullName || "Doctor";
              const doctorImage = mediaUrl(appointment.doctor?.profilePic);
              return (
                <article key={appointment._id} className="flex flex-col gap-4 px-5 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:px-6">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {doctorImage ? (
                      <img src={doctorImage} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-base font-semibold text-blue-700" aria-hidden="true">
                        {doctorName.charAt(0)}
                      </span>
                    )}
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#172a46]">{doctorName}</h3>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {appointment.doctor?.specialization || "Consultation"}
                      </p>
                    </div>
                  </div>
                  <div className="grid min-w-0 grid-cols-2 gap-3 text-sm sm:min-w-[280px]">
                    <div>
                      <p className="text-xs text-slate-400">Date &amp; time</p>
                      <p className="mt-1 font-medium text-slate-700">{formatDate(appointment.appointmentDate)} · {appointment.timeSlot}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Consultation fee</p>
                      <p className="mt-1 font-medium text-slate-700">{formatCurrency(appointment.ticketPrice)}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:ml-auto sm:justify-end">
                    <AppointmentStatusBadge status={appointment.status} />
                    <Link
                      to="/appointments"
                      className="inline-flex min-h-9 items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      View details <FiArrowRight aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Card>

      <section aria-label="Quick actions">
        <div className="mb-3">
          <h2 className="text-base font-semibold text-[#172a46]">Quick actions</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Find a doctor", description: "Explore specialists", to: "/doctors", icon: <FiSearch /> },
            { label: "Book appointment", description: "Schedule a new visit", to: "/book", icon: <FiPlus /> },
            { label: "View appointments", description: "Manage your visits", to: "/appointments", icon: <FiFileText /> },
            { label: "Manage profile", description: "Update your details", to: "/profile", icon: <FiUser /> },
          ].map((action) => (
            <Link
              key={action.label}
              to={action.to}
              className="group flex min-h-[82px] items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_10px_26px_rgba(15,35,65,0.07)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700 [&>svg]:h-[18px] [&>svg]:w-[18px]" aria-hidden="true">
                {action.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-[#172a46]">{action.label}</span>
                <span className="mt-0.5 block text-xs text-slate-500">{action.description}</span>
              </span>
              <FiArrowRight className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-700" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};

export default PatientDashboard;
