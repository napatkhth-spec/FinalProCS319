import { useEffect } from 'react';
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';
import { useNotificationStore, type AppNotification } from '../stores/notification.store';

const notificationStyles = {
  success: {
    icon: CheckCircle2,
    className: 'border-green-200 bg-green-50 text-green-950',
    liveRole: 'status' as const,
  },
  error: {
    icon: CircleAlert,
    className: 'border-red-200 bg-red-50 text-red-950',
    liveRole: 'alert' as const,
  },
  warning: {
    icon: Info,
    className: 'border-amber-200 bg-amber-50 text-amber-950',
    liveRole: 'status' as const,
  },
};

function NotificationToast({ notification }: { notification: AppNotification }) {
  const dismiss = useNotificationStore((state) => state.dismiss);
  const appearance = notificationStyles[notification.kind];
  const Icon = appearance.icon;

  useEffect(() => {
    const timeout = window.setTimeout(
      () => dismiss(notification.id),
      notification.kind === 'error' ? 6500 : 4500,
    );
    return () => window.clearTimeout(timeout);
  }, [dismiss, notification.id, notification.kind]);

  return (
    <div
      role={appearance.liveRole}
      className={`flex w-full items-start gap-3 rounded-2xl border p-4 shadow-lift animate-[toast-in_180ms_ease-out] ${appearance.className}`}
    >
      <Icon size={21} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{notification.title}</p>
        <p className="mt-1 break-words text-sm leading-5">{notification.message}</p>
      </div>
      <button
        type="button"
        aria-label="ปิดการแจ้งเตือน"
        onClick={() => dismiss(notification.id)}
        className="shrink-0 rounded-full p-1 opacity-70 hover:bg-black/5 hover:opacity-100"
      >
        <X size={18} />
      </button>
    </div>
  );
}

export function NotificationViewport() {
  const notifications = useNotificationStore((state) => state.notifications);
  if (notifications.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] mx-auto flex max-w-lg flex-col gap-2 px-3 sm:inset-x-auto sm:right-5 sm:top-5 sm:w-[min(26rem,calc(100vw-2rem))] sm:px-0">
      {notifications.map((notification) => (
        <div key={notification.id} className="pointer-events-auto">
          <NotificationToast notification={notification} />
        </div>
      ))}
    </div>
  );
}
