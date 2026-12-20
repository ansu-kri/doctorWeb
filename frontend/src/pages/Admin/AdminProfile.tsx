import { createElement, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Edit3,
  Eye,
  HeartPulse,
  Mail,
  Plus,
  Search,
  Stethoscope,
  Trash2,
  UserRound,
  UsersRound,
  XCircle,
} from "lucide-react";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Field, { inputClass } from "../../components/ui/Field";
import Modal from "../../components/ui/Modal";
import Skeleton from "../../components/ui/Skeleton";
import {
  useCreateAdminUserMutation,
  useDeleteAdminServiceMutation,
  useDeleteAdminSpecialtyMutation,
  useDeleteAdminUserMutation,
  useGetAdminAppointmentsQuery,
  useGetAdminServicesQuery,
  useGetAdminSpecialtiesQuery,
  useGetAdminStatsQuery,
  useGetAdminUsersQuery,
  useSaveAdminServiceMutation,
  useSaveAdminSpecialtyMutation,
  useUpdateAdminAppointmentMutation,
  useUpdateAdminUserMutation,
  type Appointment,
  type User,
} from "../../app/auth/authApi";
import { formatCurrency, formatDate, mediaUrl } from "../../utils/assets";

interface CatalogItem {
  _id?: string;
  name: string;
  description?: string;
  icon?: string;
  kind: "specialty" | "service";
  category?: string;
  isActive?: boolean;
}

interface ConfirmAction {
  label: string;
  run: () => Promise<void>;
}

const emptyCatalog: Omit<CatalogItem, "kind"> = {
  name: "",
  description: "",
  icon: "stethoscope",
  category: "clinic",
  isActive: true,
};

const emptyUser: User = {
  fullName: "",
  email: "",
  password: "",
  role: "doctor",
  gender: "other",
  specialization: "",
  hospital: "",
  location: "",
  ticketPrice: 800,
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (
    typeof error === "object" &&
    error !== null &&
    "data" in error &&
    typeof error.data === "object" &&
    error.data !== null &&
    "message" in error.data &&
    typeof error.data.message === "string"
  ) return error.data.message;
  return fallback;
};

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-600/10",
  confirmed: "bg-blue-50 text-blue-700 ring-blue-600/10",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
  cancelled: "bg-red-50 text-red-700 ring-red-600/10",
  active: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
  inactive: "bg-slate-100 text-slate-600 ring-slate-500/10",
};

const StatusBadge = ({ status }: { status: string }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${statusStyles[status.toLowerCase()] || "bg-slate-100 text-slate-600 ring-slate-500/10"}`}>
    {status}
  </span>
);

const Avatar = ({ name, image, size = "md" }: { name?: string; image?: string; size?: "sm" | "md" | "lg" }) => {
  const dimensions = size === "lg" ? "h-14 w-14 text-lg" : size === "sm" ? "h-8 w-8 text-xs" : "h-10 w-10 text-sm";
  if (image) return <img className={`${dimensions} shrink-0 rounded-full object-cover ring-2 ring-white`} src={mediaUrl(image)} alt="" />;
  const initial = String(name || "User").trim().charAt(0).toUpperCase();
  return <span className={`${dimensions} grid shrink-0 place-items-center rounded-full bg-blue-100 font-bold text-blue-700`}>{initial}</span>;
};

const PageHeader = ({ title, description, action }: { title: string; description: string; action?: ReactNode }) => (
  <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Healthcare administration</p>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{title}</h1>
      <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>
    </div>
    {action}
  </div>
);

const AdminDashboard = () => {
  const { pathname } = useLocation();
  const section = pathname.split("/")[2] || "dashboard";
  const [userSearch, setUserSearch] = useState("");
  const [userActive, setUserActive] = useState<"true" | "false" | "">("");
  const [userPage, setUserPage] = useState(1);
  const [appointmentSearch, setAppointmentSearch] = useState("");
  const [appointmentStatus, setAppointmentStatus] = useState("");
  const [appointmentPage, setAppointmentPage] = useState(1);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [userModal, setUserModal] = useState<User | null>(null);
  const [userView, setUserView] = useState<User | null>(null);
  const [catalogModal, setCatalogModal] = useState<CatalogItem | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [appointmentDetails, setAppointmentDetails] = useState<Appointment | null>(null);

  const { data: statsData, isLoading: statsLoading, isError: statsError, refetch: refetchStats } =
    useGetAdminStatsQuery(undefined, { pollingInterval: 15000, skip: section !== "dashboard" && section !== "appointments" });
  const { data: usersData, isLoading: usersLoading, isError: usersError, refetch: refetchUsers } =
    useGetAdminUsersQuery({
      search: userSearch || undefined,
      role: section === "doctors" ? "doctor" : "patient",
      isActive: userActive || undefined,
      page: userPage,
      limit: 20,
    }, { skip: section !== "doctors" && section !== "patients" });
  const { data: appointmentsData, isLoading: appointmentsLoading, isError: appointmentsError, refetch: refetchAppointments } =
    useGetAdminAppointmentsQuery({
      search: appointmentSearch || undefined,
      status: appointmentStatus || undefined,
      page: appointmentPage,
      limit: 20,
    }, { skip: section !== "appointments" });
  const { data: specialtiesData, isLoading: specialtiesLoading, isError: specialtiesError, refetch: refetchSpecialties } =
    useGetAdminSpecialtiesQuery(undefined, { skip: section !== "specialties" });
  const { data: servicesData, isLoading: servicesLoading, isError: servicesError, refetch: refetchServices } =
    useGetAdminServicesQuery(undefined, { skip: section !== "services" });

  const [createUser, { isLoading: creatingUser }] = useCreateAdminUserMutation();
  const [updateUser, { isLoading: updatingUser }] = useUpdateAdminUserMutation();
  const [deleteUser, { isLoading: deletingUser }] = useDeleteAdminUserMutation();
  const [updateAppointment, { isLoading: updatingAppointment }] = useUpdateAdminAppointmentMutation();
  const [saveSpecialty, { isLoading: savingSpecialty }] = useSaveAdminSpecialtyMutation();
  const [deleteSpecialty, { isLoading: deletingSpecialty }] = useDeleteAdminSpecialtyMutation();
  const [saveService, { isLoading: savingService }] = useSaveAdminServiceMutation();
  const [deleteService, { isLoading: deletingService }] = useDeleteAdminServiceMutation();

  const stats = statsData?.data;
  const users = usersData?.data || [];
  const appointments = appointmentsData?.data || [];
  const userPagination = usersData?.pagination;
  const appointmentPagination = appointmentsData?.pagination;
  const specialties = (specialtiesData?.data || []).filter((item) => item.name.toLowerCase().includes(catalogSearch.toLowerCase()));
  const services = (servicesData?.data || []).filter((item) => item.name.toLowerCase().includes(catalogSearch.toLowerCase()));
  const maxTrend = Math.max(1, ...(stats?.trend || []).map((point) => point.count));

  const saveUser = async (event: FormEvent) => {
    event.preventDefault();
    if (!userModal) return;
    if (!userModal.fullName || !userModal.email) {
      toast.error("Name and email are required");
      return;
    }
    if (!userModal._id && (!userModal.password || String(userModal.password).length < 6)) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    try {
      if (userModal._id) {
        const response = await updateUser({ id: userModal._id, ...userModal }).unwrap();
        if (response.warning) toast.warning(response.warning);
        else toast.success("User updated");
      } else {
        await createUser(userModal).unwrap();
        toast.success("User created");
      }
      setUserModal(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to save user"));
    }
  };

  const toggleUserActive = (user: User) => {
    if (!user._id) return;
    const nextActive = user.isActive === false;
    setConfirmAction({
      label: `${nextActive ? "Activate" : "Deactivate"} ${String(user.fullName || "this user")}?`,
      run: async () => {
        await updateUser({ id: user._id as string, isActive: nextActive }).unwrap();
        toast.success(nextActive ? "User activated" : "User deactivated");
      },
    });
  };

  const confirmDeleteUser = (user: User) => {
    if (!user._id) return;
    setConfirmAction({
      label: `Delete ${String(user.fullName || "this user")} and associated appointments? This cannot be undone.`,
      run: async () => {
        const response = await deleteUser(user._id as string).unwrap();
        if (response.warning) toast.warning(response.warning);
        else toast.success("User deleted");
      },
    });
  };

  const statCards = [
    { label: "Patients", value: stats?.patients ?? 0, icon: UsersRound, tone: "blue" },
    { label: "Doctors", value: stats?.doctors ?? 0, icon: Stethoscope, tone: "teal" },
    { label: "Appointments", value: stats?.appointments ?? 0, icon: CalendarDays, tone: "violet" },
    { label: "Pending", value: stats?.status?.pending ?? 0, icon: Clock3, tone: "amber" },
    { label: "Completed", value: stats?.status?.completed ?? 0, icon: CheckCircle2, tone: "emerald" },
    { label: "Cancelled", value: stats?.status?.cancelled ?? 0, icon: XCircle, tone: "red" },
  ];

  const statTone: Record<string, string> = {
    blue: "bg-blue-50 text-blue-700",
    teal: "bg-teal-50 text-teal-700",
    violet: "bg-violet-50 text-violet-700",
    amber: "bg-amber-50 text-amber-700",
    emerald: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-700",
  };

  return (
    <div className="page-enter space-y-6">
      {section === "dashboard" && (
        <>
          <PageHeader title="Dashboard" description="A real-time overview of patients, clinical staff, and appointment activity." />
          {statsLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((item) => <Skeleton key={item} className="h-32" />)}
            </div>
          ) : statsError ? (
            <Card className="p-8 text-center">
              <p className="font-medium text-red-600">Unable to load dashboard statistics.</p>
              <Button className="mt-4" variant="outline" onClick={() => refetchStats()}>Retry</Button>
            </Card>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {statCards.map(({ label, value, icon, tone }) => (
                  <Card key={label} className="group p-5 transition-shadow hover:shadow-[0_12px_35px_rgba(15,23,42,0.08)]">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-500">{label}</p>
                        <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
                      </div>
                      <span className={`grid h-11 w-11 place-items-center rounded-xl ${statTone[tone]}`}>{createElement(icon, { size: 20 })}</span>
                    </div>
                  </Card>
                ))}
              </div>

              <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
                <Card className="p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div><h2 className="font-bold text-slate-900">Appointment trends</h2><p className="mt-1 text-xs text-slate-500">Last 14 days</p></div>
                    <Activity className="text-blue-600" size={20} />
                  </div>
                  <div className="mt-6 flex h-52 items-end gap-2 border-b border-slate-100 pb-1">
                    {(stats?.trend || []).map((point) => (
                      <div key={point._id} className="group flex h-full flex-1 items-end justify-center" title={`${point._id}: ${point.count}`}>
                        <div className="relative w-full max-w-9 rounded-t-md bg-blue-600 transition-colors group-hover:bg-blue-500" style={{ height: `${Math.max(6, (point.count / maxTrend) * 190)}px` }}>
                          <span className="absolute -top-6 left-1/2 hidden -translate-x-1/2 rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-white group-hover:block">{point.count}</span>
                        </div>
                      </div>
                    ))}
                    {(stats?.trend || []).length === 0 && <p className="m-auto self-center text-sm text-slate-400">No appointment activity in this period</p>}
                  </div>
                  {(stats?.trend || []).length > 0 && (
                    <div className="mt-2 flex justify-between text-[10px] text-slate-400">
                      <span>{(stats?.trend || []).at(0)?._id.slice(5)}</span>
                      <span>{(stats?.trend || []).at(-1)?._id.slice(5)}</span>
                    </div>
                  )}
                </Card>
                <Card className="p-5 sm:p-6">
                  <h2 className="font-bold text-slate-900">Appointment status</h2>
                  <p className="mt-1 text-xs text-slate-500">Current distribution</p>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    {Object.entries(stats?.status || {}).map(([status, count]) => (
                      <div key={status} className="rounded-xl bg-slate-50 p-4">
                        <p className="text-xs font-medium capitalize text-slate-500">{status}</p>
                        <p className="mt-2 text-2xl font-bold text-slate-900">{count}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <Card className="overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <h2 className="font-bold text-slate-900">Recent appointments</h2>
                    <CalendarDays size={18} className="text-slate-400" />
                  </div>
                  {(stats?.recentAppointments || []).map((item) => (
                    <div key={item._id} className="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5 last:border-0">
                      <Avatar name={item.patientName} size="sm" />
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">{item.patientName || "Patient"}</p><p className="truncate text-xs text-slate-500">Dr. {item.doctor?.fullName || "Unassigned"}</p></div>
                      <StatusBadge status={item.status} />
                    </div>
                  ))}
                  {(stats?.recentAppointments || []).length === 0 && <p className="px-5 py-10 text-center text-sm text-slate-500">No recent appointments</p>}
                </Card>
                <Card className="overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <h2 className="font-bold text-slate-900">Recent users</h2>
                    <UsersRound size={18} className="text-slate-400" />
                  </div>
                  {(stats?.recentUsers || []).map((item) => (
                    <div key={item._id} className="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5 last:border-0">
                      <Avatar name={item.fullName} image={item.profilePic} />
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">{item.fullName}</p><p className="truncate text-xs text-slate-500">{item.email}</p></div>
                      <StatusBadge status={String(item.role || "user")} />
                    </div>
                  ))}
                  {(stats?.recentUsers || []).length === 0 && <p className="px-5 py-10 text-center text-sm text-slate-500">No recent users</p>}
                </Card>
              </div>
            </>
          )}
        </>
      )}

      {(section === "doctors" || section === "patients") && (
        <>
          <PageHeader
            title={section === "doctors" ? "Doctors" : "Users"}
            description={section === "doctors" ? "Manage doctor profiles, availability, and account access." : "Manage patient accounts and existing user information."}
            action={<Button onClick={() => setUserModal({ ...emptyUser, role: section === "doctors" ? "doctor" : "patient" })}><Plus size={17} />Add {section === "doctors" ? "doctor" : "user"}</Button>}
          />
          <Card className="overflow-hidden">
            <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-[minmax(220px,1fr)_180px] sm:p-5">
              <div className="relative">
                <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input className={`${inputClass} pl-9`} placeholder="Search name, email, or specialty" value={userSearch} onChange={(event) => { setUserSearch(event.target.value); setUserPage(1); }} />
              </div>
              <select className={inputClass} value={userActive} onChange={(event) => { setUserActive(event.target.value as "true" | "false" | ""); setUserPage(1); }}>
                <option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option>
              </select>
            </div>
            {usersLoading ? <div className="p-5"><Skeleton className="h-72" /></div> : usersError ? (
              <div className="py-12 text-center"><p className="font-medium text-red-600">Unable to load users.</p><Button className="mt-4" variant="outline" onClick={() => refetchUsers()}>Retry</Button></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead><tr className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3.5">Name</th><th>Email</th><th>Role</th><th>{section === "doctors" ? "Specialization" : "Location"}</th><th>Status</th><th className="px-5 text-right">Actions</th>
                  </tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.filter((user) => section === "doctors" ? user.role === "doctor" || user.role === "doctors" : user.role === "patient").map((user) => (
                      <tr key={user._id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-4"><div className="flex items-center gap-3"><Avatar name={user.fullName} image={user.profilePic} /><div><p className="font-semibold text-slate-800">{user.fullName}</p><p className="text-xs text-slate-400">#{String(user._id).slice(-6)}</p></div></div></td>
                        <td><span className="flex items-center gap-1.5 text-slate-600"><Mail size={14} className="text-slate-400" />{user.email}</span></td>
                        <td><span className="capitalize text-slate-600">{user.role}</span></td>
                        <td className="text-slate-600">{String(user.specialization || user.location || "—")}</td>
                        <td><StatusBadge status={user.isActive === false ? "inactive" : "active"} /></td>
                        <td className="px-5 py-4"><div className="flex justify-end gap-1">
                          <button type="button" title="View" onClick={() => setUserView(user)} className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Eye size={16} /></button>
                          <button type="button" title="Edit" onClick={() => setUserModal(user)} className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Edit3 size={16} /></button>
                          <button type="button" title={user.isActive === false ? "Activate" : "Deactivate"} onClick={() => toggleUserActive(user)} className="rounded-lg p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-700"><Activity size={16} /></button>
                          <button type="button" title="Delete" disabled={deletingUser} onClick={() => confirmDeleteUser(user)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
                        </div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {users.filter((user) => section === "doctors" ? user.role === "doctor" || user.role === "doctors" : user.role === "patient").length === 0 && <p className="py-14 text-center text-sm text-slate-500">No users found</p>}
              </div>
            )}
            {userPagination && userPagination.pages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-sm">
                <span className="text-slate-500">Page {userPagination.page} of {userPagination.pages}</span>
                <div className="flex gap-2"><Button variant="outline" disabled={userPage <= 1} onClick={() => setUserPage((page) => Math.max(1, page - 1))}>Previous</Button><Button variant="outline" disabled={userPage >= userPagination.pages} onClick={() => setUserPage((page) => Math.min(userPagination.pages, page + 1))}>Next</Button></div>
              </div>
            )}
          </Card>
        </>
      )}

      {section === "appointments" && (
        <>
          <PageHeader
            title="Appointments"
            description="Review patient bookings and update the status of scheduled care."
          />
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {["pending", "confirmed", "completed", "cancelled"].map((status) => (
              <Card key={status} className="p-4">
                <p className="text-xs font-medium capitalize text-slate-500">{status}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{Object.entries(stats?.status || {}).find(([key]) => key === status)?.[1] ?? "—"}</p>
              </Card>
            ))}
          </div>
          <Card className="overflow-hidden">
            <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-[minmax(220px,1fr)_180px] sm:p-5">
              <div className="relative"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className={`${inputClass} pl-9`} placeholder="Search patient or doctor" value={appointmentSearch} onChange={(event) => { setAppointmentSearch(event.target.value); setAppointmentPage(1); }} /></div>
              <select className={inputClass} value={appointmentStatus} onChange={(event) => { setAppointmentStatus(event.target.value); setAppointmentPage(1); }}>
                <option value="">All statuses</option>{["pending", "confirmed", "completed", "cancelled"].map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>
            {appointmentsLoading ? <div className="p-5"><Skeleton className="h-72" /></div> : appointmentsError ? (
              <div className="py-12 text-center"><p className="font-medium text-red-600">Unable to load appointments.</p><Button className="mt-4" variant="outline" onClick={() => refetchAppointments()}>Retry</Button></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead><tr className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500"><th className="px-5 py-3.5">Patient</th><th>Doctor</th><th>Date & time</th><th>Fee</th><th>Status</th><th className="px-5 text-right">Action</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {appointments.map((item) => (
                      <tr key={item._id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-4"><div className="flex items-center gap-3"><Avatar name={item.patientName} size="sm" /><div><p className="font-semibold text-slate-800">{item.patientName || "—"}</p><p className="text-xs text-slate-400">{item.phone || "No phone"}</p></div></div></td>
                        <td><p className="font-medium text-slate-700">{item.doctor?.fullName || "—"}</p><p className="text-xs text-slate-400">{item.doctor?.specialization || ""}</p></td>
                        <td><p className="font-medium text-slate-700">{formatDate(item.appointmentDate)}</p><p className="text-xs text-slate-400">{item.timeSlot}</p></td>
                        <td className="text-slate-600">{formatCurrency(item.ticketPrice)}</td>
                        <td><select aria-label="Appointment status" className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold capitalize" value={item.status} disabled={updatingAppointment} onChange={async (event) => {
                          try { await updateAppointment({ id: item._id, status: event.target.value }).unwrap(); toast.success("Appointment status updated"); }
                          catch (error) { toast.error(getErrorMessage(error, "Unable to update appointment")); }
                        }}>{["pending", "confirmed", "completed", "cancelled"].map((status) => <option key={status} value={status}>{status}</option>)}</select></td>
                        <td className="px-5 py-4 text-right"><button type="button" title="View appointment" onClick={() => setAppointmentDetails(item)} className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Eye size={16} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {appointments.length === 0 && <p className="py-14 text-center text-sm text-slate-500">No appointments found</p>}
              </div>
            )}
            {appointmentPagination && appointmentPagination.pages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-sm"><span className="text-slate-500">Page {appointmentPagination.page} of {appointmentPagination.pages}</span><div className="flex gap-2"><Button variant="outline" disabled={appointmentPage <= 1} onClick={() => setAppointmentPage((page) => Math.max(1, page - 1))}>Previous</Button><Button variant="outline" disabled={appointmentPage >= appointmentPagination.pages} onClick={() => setAppointmentPage((page) => Math.min(appointmentPagination.pages, page + 1))}>Next</Button></div></div>
            )}
          </Card>
        </>
      )}

      {(section === "specialties" || section === "services") && (
        <>
          <PageHeader
            title={section === "specialties" ? "Specialties" : "Services"}
            description={section === "specialties" ? "Organize the clinical specialties available across the practice." : "Manage the healthcare services offered to patients."}
            action={<Button onClick={() => setCatalogModal({ ...emptyCatalog, kind: section === "specialties" ? "specialty" : "service", icon: section === "specialties" ? "stethoscope" : "heart" })}><Plus size={17} />Add {section === "specialties" ? "specialty" : "service"}</Button>}
          />
          <Card className="overflow-hidden">
            <div className="border-b border-slate-100 p-4 sm:p-5">
              <div className="relative max-w-md"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className={`${inputClass} pl-9`} placeholder={`Search ${section}`} value={catalogSearch} onChange={(event) => setCatalogSearch(event.target.value)} /></div>
            </div>
            {section === "specialties" ? (
              specialtiesLoading ? <div className="p-5"><Skeleton className="h-48" /></div> : specialtiesError ? (
                <div className="py-12 text-center"><p className="text-red-600">Unable to load specialties.</p><Button className="mt-4" variant="outline" onClick={() => refetchSpecialties()}>Retry</Button></div>
              ) : (
                <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
                  {specialties.map((item) => (
                    <Card key={item._id} className="p-5">
                      <div className="flex items-start justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><Stethoscope size={19} /></span><StatusBadge status={item.isActive === false ? "inactive" : "active"} /></div>
                      <h3 className="mt-4 font-bold text-slate-900">{item.name}</h3><p className="mt-1 min-h-10 text-sm leading-5 text-slate-500">{item.description || "No description provided"}</p>
                      <div className="mt-5 flex justify-end gap-1"><button type="button" title="Edit" onClick={() => setCatalogModal({ ...item, kind: "specialty" })} className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Edit3 size={16} /></button><button type="button" title="Delete" disabled={deletingSpecialty} onClick={() => setConfirmAction({ label: `Delete specialty "${item.name}"?`, run: async () => { await deleteSpecialty(item._id).unwrap(); toast.success("Specialty deleted"); } })} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button></div>
                    </Card>
                  ))}
                  {specialties.length === 0 && <p className="col-span-full py-12 text-center text-sm text-slate-500">No specialties found</p>}
                </div>
              )
            ) : (
              servicesLoading ? <div className="p-5"><Skeleton className="h-48" /></div> : servicesError ? (
                <div className="py-12 text-center"><p className="text-red-600">Unable to load services.</p><Button className="mt-4" variant="outline" onClick={() => refetchServices()}>Retry</Button></div>
              ) : (
                <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
                  {services.map((item) => (
                    <Card key={item._id} className="p-5">
                      <div className="flex items-start justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700"><HeartPulse size={19} /></span><StatusBadge status={item.isActive === false ? "inactive" : "active"} /></div>
                      <h3 className="mt-4 font-bold text-slate-900">{item.name}</h3><p className="mt-1 min-h-10 text-sm leading-5 text-slate-500">{item.description || "No description provided"}</p>
                      {item.category && <p className="mt-3 text-xs font-medium uppercase tracking-wide text-slate-400">{item.category}</p>}
                      <div className="mt-5 flex justify-end gap-1"><button type="button" title="Edit" onClick={() => setCatalogModal({ ...item, kind: "service" })} className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"><Edit3 size={16} /></button><button type="button" title="Delete" disabled={deletingService} onClick={() => setConfirmAction({ label: `Delete service "${item.name}"?`, run: async () => { await deleteService(item._id).unwrap(); toast.success("Service deleted"); } })} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button></div>
                    </Card>
                  ))}
                  {services.length === 0 && <p className="col-span-full py-12 text-center text-sm text-slate-500">No services found</p>}
                </div>
              )
            )}
          </Card>
        </>
      )}

      <Modal open={!!userModal} title={userModal?._id ? "Edit user" : `Add ${section === "doctors" ? "doctor" : "user"}`} onClose={() => setUserModal(null)}>
        {userModal && (
          <form onSubmit={saveUser} className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
            <Field label="Name"><input required className={inputClass} value={String(userModal.fullName || "")} onChange={(event) => setUserModal({ ...userModal, fullName: event.target.value })} /></Field>
            <Field label="Email"><input required type="email" className={inputClass} value={String(userModal.email || "")} onChange={(event) => setUserModal({ ...userModal, email: event.target.value })} /></Field>
            {!userModal._id && <Field label="Password"><input required type="password" className={inputClass} value={String(userModal.password || "")} onChange={(event) => setUserModal({ ...userModal, password: event.target.value })} /></Field>}
            {userModal._id && <Field label="New password (optional)"><input type="password" className={inputClass} value={String(userModal.password || "")} onChange={(event) => setUserModal({ ...userModal, password: event.target.value })} /></Field>}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Role"><select className={inputClass} value={String(userModal.role || "patient")} onChange={(event) => setUserModal({ ...userModal, role: event.target.value })}><option value="patient">Patient</option><option value="doctor">Doctor</option><option value="admin">Admin</option></select></Field>
              <Field label="Gender"><select className={inputClass} value={String(userModal.gender || "other")} onChange={(event) => setUserModal({ ...userModal, gender: event.target.value })}><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></Field>
            </div>
            <Field label="Phone"><input className={inputClass} value={String(userModal.phone || "")} onChange={(event) => setUserModal({ ...userModal, phone: event.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Specialization"><input className={inputClass} value={typeof userModal.specialization === "string" ? userModal.specialization : ""} onChange={(event) => setUserModal({ ...userModal, specialization: event.target.value })} /></Field>
              <Field label="Consultation fee"><input type="number" min="0" className={inputClass} value={String(userModal.ticketPrice || "")} onChange={(event) => setUserModal({ ...userModal, ticketPrice: event.target.value })} /></Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Hospital"><input className={inputClass} value={String(userModal.hospital || "")} onChange={(event) => setUserModal({ ...userModal, hospital: event.target.value })} /></Field>
              <Field label="Location"><input className={inputClass} value={String(userModal.location || "")} onChange={(event) => setUserModal({ ...userModal, location: event.target.value })} /></Field>
            </div>
            <Field label="Qualifications (comma separated)"><input className={inputClass} value={Array.isArray(userModal.qualifications) ? userModal.qualifications.join(", ") : ""} onChange={(event) => setUserModal({ ...userModal, qualifications: event.target.value.split(",").map((value) => value.trim()).filter(Boolean) })} /></Field>
            <Field label="Experience (comma separated)"><input className={inputClass} value={Array.isArray(userModal.experiences) ? userModal.experiences.join(", ") : ""} onChange={(event) => setUserModal({ ...userModal, experiences: event.target.value.split(",").map((value) => value.trim()).filter(Boolean) })} /></Field>
            <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={userModal.isAvailable !== false} onChange={(event) => setUserModal({ ...userModal, isAvailable: event.target.checked })} />Accepting appointments</label>
            <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setUserModal(null)}>Cancel</Button><Button type="submit" disabled={creatingUser || updatingUser}>{creatingUser || updatingUser ? "Saving..." : "Save"}</Button></div>
          </form>
        )}
      </Modal>

      <Modal open={!!userView} title="User details" onClose={() => setUserView(null)}>
        {userView && (
          <div className="space-y-5">
            <div className="flex items-center gap-4"><Avatar name={userView.fullName} image={userView.profilePic} size="lg" /><div><p className="text-lg font-bold text-slate-900">{userView.fullName}</p><p className="text-sm capitalize text-slate-500">{userView.role}</p></div></div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-slate-500">Email</dt><dd className="mt-1 font-medium">{userView.email || "—"}</dd></div><div><dt className="text-slate-500">Phone</dt><dd className="mt-1 font-medium">{userView.phone || "—"}</dd></div><div><dt className="text-slate-500">Specialization</dt><dd className="mt-1 font-medium">{userView.specialization || "—"}</dd></div><div><dt className="text-slate-500">Hospital</dt><dd className="mt-1 font-medium">{userView.hospital || "—"}</dd></div></dl>
          </div>
        )}
      </Modal>

      <Modal open={!!catalogModal} title={catalogModal?._id ? `Edit ${catalogModal.kind}` : `Add ${catalogModal?.kind}`} onClose={() => setCatalogModal(null)}>
        {catalogModal && (
          <form onSubmit={async (event) => {
            event.preventDefault();
            if (!catalogModal.name.trim() || !catalogModal.description?.trim()) { toast.error("Name and description are required"); return; }
            try {
              if (catalogModal.kind === "specialty") await saveSpecialty({ id: catalogModal._id, name: catalogModal.name, description: catalogModal.description, icon: catalogModal.icon, isActive: catalogModal.isActive }).unwrap();
              else await saveService({ id: catalogModal._id, name: catalogModal.name, description: catalogModal.description, category: catalogModal.category, icon: catalogModal.icon, isActive: catalogModal.isActive }).unwrap();
              toast.success(catalogModal._id ? "Updated" : "Created");
              setCatalogModal(null);
            } catch (error) { toast.error(getErrorMessage(error, "Unable to save item")); }
          }} className="space-y-3">
            <Field label="Name"><input required className={inputClass} value={catalogModal.name} onChange={(event) => setCatalogModal({ ...catalogModal, name: event.target.value })} /></Field>
            <Field label="Description"><textarea required rows={4} className={inputClass} value={catalogModal.description || ""} onChange={(event) => setCatalogModal({ ...catalogModal, description: event.target.value })} /></Field>
            {catalogModal.kind === "service" && <Field label="Category"><input className={inputClass} value={catalogModal.category || ""} onChange={(event) => setCatalogModal({ ...catalogModal, category: event.target.value })} /></Field>}
            <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={catalogModal.isActive !== false} onChange={(event) => setCatalogModal({ ...catalogModal, isActive: event.target.checked })} />Active</label>
            <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setCatalogModal(null)}>Cancel</Button><Button type="submit" disabled={savingSpecialty || savingService}>{savingSpecialty || savingService ? "Saving..." : "Save"}</Button></div>
          </form>
        )}
      </Modal>

      <Modal open={!!confirmAction} title="Confirm action" onClose={() => setConfirmAction(null)}>
        {confirmAction && <div><p className="text-slate-600">{confirmAction.label}</p><div className="mt-6 flex justify-end gap-2"><Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button><Button variant="danger" onClick={async () => { try { await confirmAction.run(); setConfirmAction(null); } catch (error) { toast.error(getErrorMessage(error, "Action failed")); } }}>Confirm</Button></div></div>}
      </Modal>

      <Modal open={!!appointmentDetails} title="Appointment details" onClose={() => setAppointmentDetails(null)}>
        {appointmentDetails && <dl className="grid gap-4 text-sm sm:grid-cols-2"><div><dt className="text-slate-500">Patient</dt><dd className="mt-1 font-semibold">{appointmentDetails.patientName || "—"}</dd></div><div><dt className="text-slate-500">Doctor</dt><dd className="mt-1 font-semibold">{appointmentDetails.doctor?.fullName || "—"}</dd></div><div><dt className="text-slate-500">Date and time</dt><dd className="mt-1 font-semibold">{formatDate(appointmentDetails.appointmentDate)} · {appointmentDetails.timeSlot}</dd></div><div><dt className="text-slate-500">Status</dt><dd className="mt-1"><StatusBadge status={appointmentDetails.status} /></dd></div><div><dt className="text-slate-500">Fee</dt><dd className="mt-1 font-semibold">{formatCurrency(appointmentDetails.ticketPrice)}</dd></div><div><dt className="text-slate-500">Consultation</dt><dd className="mt-1 font-semibold">{appointmentDetails.consultationType || "—"}</dd></div>{appointmentDetails.notes && <div className="sm:col-span-2"><dt className="text-slate-500">Notes</dt><dd className="mt-1 font-semibold">{appointmentDetails.notes}</dd></div>}</dl>}
      </Modal>
    </div>
  );
};

export default AdminDashboard;
