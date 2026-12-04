import { Link } from "react-router-dom";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { useGetAppointmentsQuery, useGetMeQuery } from "../../app/auth/authApi";
import Button from "../../components/ui/Button";
import { formatDate } from "../../utils/assets";

const PatientMedicalRecords = () => {
  const { data: userResponse, isLoading: userLoading, isError: userError, refetch: refetchUser } = useGetMeQuery();
  const { data: appointmentResponse, isLoading: appointmentsLoading, isError: appointmentsError, refetch: refetchAppointments } =
    useGetAppointmentsQuery({ page: 1, limit: 100 });
  const history = userResponse?.data.medicalHistory || [];
  const appointments = appointmentResponse?.data || [];

  if (userLoading || appointmentsLoading) return <Skeleton className="h-96" />;
  if (userError || appointmentsError || !userResponse || !appointmentResponse) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
        <p className="text-red-700">Your records could not be loaded.</p>
        <Button className="mt-4" variant="outline" onClick={() => {
          void refetchUser();
          void refetchAppointments();
        }}>Try again</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-blue-700">Health information</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-900">Medical records</h1>
        <p className="mt-2 text-slate-500">Your appointment history and personal medical-history entries.</p>
      </div>
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
        Prescriptions, doctor-issued consultation notes, and medical document storage are not supported by the current backend. No clinical records are generated here.
      </div>
      <Card className="p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Appointment history</h2>
        {appointments.length === 0 ? (
          <div className="mt-4"><EmptyState title="No appointment history" description="Your visits will be listed here." /></div>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {appointments.map((appointment) => (
              <div key={appointment._id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-medium text-slate-900">{appointment.doctor?.fullName || "Doctor"}</p>
                  <p className="mt-1 text-sm text-slate-500">{formatDate(appointment.appointmentDate)} · {appointment.timeSlot}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-700">{appointment.status}</span>
              </div>
            ))}
          </div>
        )}
        {appointmentResponse?.pagination.total && appointmentResponse.pagination.total > appointments.length ? (
          <p className="mt-3 text-xs text-slate-500">
            Showing the most recent 100 records. <Link className="font-medium text-blue-700" to="/appointments">View appointment management</Link> for paginated history.
          </p>
        ) : null}
      </Card>
      <Card className="p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Personal medical history</h2>
        <p className="mt-1 text-sm text-slate-500">Entries saved to your patient profile.</p>
        {history.length === 0 ? (
          <div className="mt-4"><EmptyState title="No personal history entries" description="There are no medical-history entries saved on your profile." /></div>
        ) : (
          <div className="mt-4 space-y-3">
            {history.map((entry, index) => (
              <div key={`${entry.title}-${index}`} className="rounded-xl border border-slate-100 p-4">
                <p className="font-medium text-slate-900">{entry.title}</p>
                <p className="mt-1 text-sm text-slate-500">{entry.date ? formatDate(entry.date) : "Date not provided"}</p>
                {entry.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{entry.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default PatientMedicalRecords;
