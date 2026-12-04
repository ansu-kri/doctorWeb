import { Link, useNavigate } from "react-router-dom";
import { FiArrowRight, FiCalendar, FiCheckCircle, FiClock, FiPlus, FiSearch, FiXCircle } from "react-icons/fi";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import AppointmentStatusBadge from "../../components/patient/AppointmentStatusBadge";
import { useGetMeQuery, useGetPatientDashboardQuery } from "../../app/auth/authApi";
import { formatCurrency, formatDate } from "../../utils/assets";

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
      <div className="space-y-6">
        <Skeleton className="h-40" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[1, 2, 3, 4, 5].map((item) => <Skeleton key={item} className="h-28" />)}
        </div>
        <Skeleton className="h-72" />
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
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
        <p className="font-medium text-red-700">{message}</p>
        <Button className="mt-4" variant="outline" onClick={() => void refetch()}>Try again</Button>
      </div>
    );
  }

  const cards = [
    { title: "Total appointments", value: totals.total, icon: <FiCalendar />, tone: "text-blue-600 bg-blue-50" },
    { title: "Upcoming", value: totals.upcoming, icon: <FiClock />, tone: "text-indigo-600 bg-indigo-50" },
    { title: "Pending", value: totals.pending, icon: <FiPlus />, tone: "text-amber-600 bg-amber-50" },
    { title: "Completed", value: totals.completed, icon: <FiCheckCircle />, tone: "text-emerald-600 bg-emerald-50" },
    { title: "Cancelled", value: totals.cancelled, icon: <FiXCircle />, tone: "text-slate-600 bg-slate-100" },
  ];

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 to-blue-500 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-blue-100">Your patient portal</p>
        <h1 className="mt-2 text-3xl font-semibold">Welcome, {userResponse?.data.fullName || "Patient"}</h1>
        <p className="mt-2 max-w-xl text-blue-100">
          Keep track of visits, find a specialist, and manage your care in one place.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/doctors"><Button className="bg-white text-blue-700 hover:bg-blue-50"><FiSearch className="mr-2" />Find a doctor</Button></Link>
          <Link to="/book"><Button variant="outline" className="border-white/60 text-white hover:bg-white/10"><FiPlus className="mr-2" />Book appointment</Button></Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="Appointment statistics">
        {cards.map(({ title, value, icon, tone }) => (
          <Card key={title} className="flex items-center gap-4 p-5">
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl [&>svg]:h-5 [&>svg]:w-5 ${tone}`}>{icon}</span>
            <div>
              <p className="text-sm text-slate-500">{title}</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
            </div>
          </Card>
        ))}
      </section>

      {data.nextAppointment && (
        <Card className="flex flex-col justify-between gap-5 border-blue-100 bg-blue-50/60 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-blue-700">Next appointment</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">
              {data.nextAppointment.doctor?.fullName || "Doctor"}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {formatDate(data.nextAppointment.appointmentDate)} at {data.nextAppointment.timeSlot}
              {data.nextAppointment.doctor?.specialization ? ` · ${data.nextAppointment.doctor.specialization}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <AppointmentStatusBadge status={data.nextAppointment.status} />
            <Link to="/appointments"><Button variant="outline">View details <FiArrowRight className="ml-2" /></Button></Link>
          </div>
        </Card>
      )}

      <Card className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Recent appointment activity</h2>
            <p className="mt-1 text-sm text-slate-500">The latest updates from your booking history.</p>
          </div>
          <Link to="/appointments" className="shrink-0 text-sm font-semibold text-blue-700 hover:underline">View all</Link>
        </div>
        {data.recentAppointments.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              title="No appointments yet"
              description="Your appointment activity will appear here after you book a visit."
              actionLabel="Find a doctor"
              onAction={() => navigate("/doctors")}
            />
          </div>
        ) : (
          <div className="mt-5 divide-y divide-slate-100">
            {data.recentAppointments.map((appointment) => (
              <div key={appointment._id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-slate-900">{appointment.doctor?.fullName || "Doctor"}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {formatDate(appointment.appointmentDate)} · {appointment.timeSlot} · {formatCurrency(appointment.ticketPrice)}
                  </p>
                </div>
                <AppointmentStatusBadge status={appointment.status} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default PatientDashboard;
