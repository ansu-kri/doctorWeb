import { FiBell, FiCheck } from "react-icons/fi";
import { toast } from "sonner";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { useGetNotificationsQuery, useMarkNotificationsReadMutation } from "../../app/auth/authApi";

const PatientNotifications = () => {
  const { data, isLoading, isError, refetch } = useGetNotificationsQuery();
  const [markRead, { isLoading: marking }] = useMarkNotificationsReadMutation();
  const notifications = data?.data || [];

  const markAllRead = async () => {
    try {
      await markRead().unwrap();
      toast.success("Notifications marked as read");
    } catch {
      toast.error("Unable to update notifications");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-blue-700">Updates</p>
          <h1 className="mt-1 text-3xl font-semibold text-slate-900">Notifications</h1>
          <p className="mt-2 text-slate-500">Appointment updates saved to your account.</p>
        </div>
        {notifications.some((item) => !item.isRead) && (
          <Button variant="outline" disabled={marking} onClick={() => void markAllRead()}>
            <FiCheck className="mr-2" />{marking ? "Updating…" : "Mark all as read"}
          </Button>
        )}
      </div>
      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-24" />)}</div>
      ) : isError ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
          <p className="text-red-700">Notifications could not be loaded.</p>
          <Button className="mt-4" variant="outline" onClick={() => void refetch()}>Try again</Button>
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState title="No notifications yet" description="Appointment updates will appear here when available." />
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <Card key={notification._id} className={`flex gap-4 p-5 ${notification.isRead ? "" : "border-blue-100 bg-blue-50/40"}`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-700"><FiBell /></span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-slate-900">{notification.title}</h2>
                  {!notification.isRead && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">New</span>}
                </div>
                <p className="mt-1 text-sm leading-6 text-slate-600">{notification.message}</p>
                {notification.createdAt && <p className="mt-2 text-xs text-slate-400">{new Date(notification.createdAt).toLocaleString()}</p>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default PatientNotifications;
