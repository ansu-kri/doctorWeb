import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { FiSearch } from "react-icons/fi";
import { toast } from "sonner";
import AppointmentStatusBadge from "../../components/patient/AppointmentStatusBadge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Field, { inputClass } from "../../components/ui/Field";
import Modal from "../../components/ui/Modal";
import Skeleton from "../../components/ui/Skeleton";
import {
  useGetAppointmentsQuery,
  useGetAvailabilityQuery,
  useUpdateAppointmentMutation,
} from "../../app/auth/authApi";
import type { Appointment } from "../../app/auth/authApi";
import { formatCurrency, formatDate, mediaUrl } from "../../utils/assets";

const pageSize = 10;
const todayIso = () => new Date().toISOString().slice(0, 10);
const isFuture = (appointment: Appointment) =>
  new Date(`${appointment.appointmentDate.slice(0, 10)}T${appointment.timeSlot}:00`) > new Date();

const getErrorMessage = (error: unknown, fallback: string) => {
  if (
    typeof error === "object" && error !== null && "data" in error &&
    typeof error.data === "object" && error.data !== null &&
    "message" in error.data && typeof error.data.message === "string"
  ) return error.data.message;
  return fallback;
};

const AppointmentList = () => {
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [reschedule, setReschedule] = useState<Appointment | null>(null);
  const [newDate, setNewDate] = useState("");
  const { data, isLoading, isError, error, refetch } = useGetAppointmentsQuery({
    page,
    limit: pageSize,
    ...(filter === "upcoming"
      ? { category: "upcoming" }
      : filter === "all" ? {} : { status: filter }),
  });
  const [updateAppointment, { isLoading: updating }] = useUpdateAppointmentMutation();
  const doctorId = reschedule?.doctor?._id;
  const {
    currentData: availableSlots,
    isFetching: slotsLoading,
    isError: slotsError,
  } = useGetAvailabilityQuery(
    { id: doctorId || "", date: newDate },
    { skip: !doctorId || !newDate },
  );
  const appointments = data?.data || [];
  const visible = appointments.filter((appointment) => {
    const query = search.trim().toLowerCase();
    return !query || [
      appointment.doctor?.fullName,
      appointment.doctor?.specialization,
      appointment.status,
      appointment.appointmentDate.slice(0, 10),
    ].some((value) => value?.toLowerCase().includes(query));
  });
  const pagination = data?.pagination;

  const selectFilter = (value: string) => {
    setFilter(value);
    setPage(1);
  };
  const cancel = async (appointment: Appointment) => {
    if (!window.confirm("Cancel this appointment?")) return;
    try {
      await updateAppointment({ id: appointment._id, status: "cancelled" }).unwrap();
      toast.success("Appointment cancelled");
    } catch (updateError: unknown) {
      toast.error(getErrorMessage(updateError, "Unable to cancel appointment"));
    }
  };
  const submitReschedule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reschedule || !newDate || !selectedSlot) {
      toast.error("Choose an available date and time");
      return;
    }
    try {
      await updateAppointment({
        id: reschedule._id,
        appointmentDate: newDate,
        timeSlot: selectedSlot,
      }).unwrap();
      toast.success("Appointment rescheduled");
      setReschedule(null);
      setSelectedSlot("");
    } catch (updateError: unknown) {
      toast.error(getErrorMessage(updateError, "Unable to reschedule appointment"));
    }
  };
  const [selectedSlot, setSelectedSlot] = useState("");

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-blue-700">Your care</p>
        <h1 className="mt-1 text-3xl font-semibold text-slate-900">My appointments</h1>
        <p className="mt-2 text-slate-500">Review appointment details and manage eligible visits.</p>
      </div>
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter appointments">
            {["all", "upcoming", "pending", "confirmed", "completed", "cancelled"].map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={filter === item}
                onClick={() => selectFilter(item)}
                className={`rounded-full px-3 py-2 text-sm capitalize ${
                  filter === item ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <label className="relative block w-full lg:max-w-xs">
            <FiSearch className="absolute left-3 top-3.5 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search this page"
              aria-label="Search appointments on this page"
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 outline-none focus:border-blue-500"
            />
          </label>
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-36" />)}</div>
      ) : isError ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
          <p className="text-red-700">{getErrorMessage(error, "Appointments could not be loaded.")}</p>
          <Button className="mt-4" variant="outline" onClick={() => void refetch()}>Try again</Button>
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          title={search ? "No appointments match your search" : "No appointments in this section"}
          description={search ? "Try another doctor, date, or status." : "Your booked visits will appear here."}
        />
      ) : (
        <div className="space-y-3">
          {visible.map((appointment) => {
            const active = ["pending", "confirmed"].includes(appointment.status) && isFuture(appointment);
            return (
              <Card key={appointment._id} className="p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  {appointment.doctor?.profilePic ? (
                    <img
                      src={mediaUrl(appointment.doctor.profilePic)}
                      alt=""
                      className="h-14 w-14 rounded-2xl object-cover"
                    />
                  ) : (
                    <span className="grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-lg font-semibold text-blue-700">
                      {appointment.doctor?.fullName?.charAt(0) || "D"}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-slate-900">{appointment.doctor?.fullName || "Doctor"}</h2>
                      <AppointmentStatusBadge status={appointment.status} />
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {appointment.doctor?.specialization || "Consultation"} · {appointment.consultationType}
                    </p>
                    <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                      <p><span className="font-medium text-slate-800">Date & time:</span> {formatDate(appointment.appointmentDate)} · {appointment.timeSlot}</p>
                      <p><span className="font-medium text-slate-800">Consultation fee:</span> {formatCurrency(appointment.ticketPrice)}</p>
                    </div>
                    {appointment.notes && <p className="mt-2 text-sm text-slate-500">Your note: {appointment.notes}</p>}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {appointment.doctor?._id && (
                        <Link
                          to={`/doctors/${appointment.doctor._id}`}
                          className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Doctor details
                        </Link>
                      )}
                      {active && appointment.status === "confirmed" && appointment.doctor?._id && (
                        <Button
                          variant="outline"
                          onClick={() => {
                            setReschedule(appointment);
                            setNewDate("");
                            setSelectedSlot("");
                          }}
                        >
                          Reschedule
                        </Button>
                      )}
                      {active && (
                        <Button variant="danger" onClick={() => void cancel(appointment)}>Cancel appointment</Button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</Button>
          <span className="text-sm text-slate-500">Page {pagination.page} of {pagination.pages}</span>
          <Button variant="outline" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)}>Next</Button>
        </div>
      )}

      <Modal
        open={!!reschedule}
        title="Reschedule appointment"
        onClose={() => {
          setReschedule(null);
          setSelectedSlot("");
        }}
      >
        {reschedule && (
          <form onSubmit={submitReschedule} className="space-y-4">
            <p className="text-sm text-slate-600">
              Select an open time with {reschedule.doctor?.fullName}. Availability is checked live.
            </p>
            <Field label="New date">
              <input
                type="date"
                required
                min={todayIso()}
                className={inputClass}
                value={newDate}
                onChange={(event) => {
                  setNewDate(event.target.value);
                  setSelectedSlot("");
                }}
              />
            </Field>
            {slotsLoading && <p className="text-sm text-slate-500">Checking available times…</p>}
            {slotsError && <p className="text-sm text-red-600">Availability could not be checked. Try selecting the date again.</p>}
            {newDate && !slotsLoading && !slotsError && (
              <div>
                <p className="mb-2 text-sm font-medium text-slate-700">Available times</p>
                {availableSlots?.data.length ? (
                  <div className="flex flex-wrap gap-2">
                    {availableSlots.data.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        aria-pressed={selectedSlot === slot}
                        onClick={() => setSelectedSlot(slot)}
                        className={`rounded-xl border px-3 py-2 text-sm ${
                          selectedSlot === slot ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200"
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No open times on this date.</p>
                )}
              </div>
            )}
            <Button type="submit" disabled={updating || !selectedSlot}>
              {updating ? "Saving…" : "Confirm new time"}
            </Button>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default AppointmentList;
