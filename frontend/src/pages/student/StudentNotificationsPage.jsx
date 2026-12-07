import { Bus, CheckCircle2, Info } from 'lucide-react';
import StudentLayout from '../../components/layout/StudentLayout.jsx';
import AlertBanner from '../../components/ui/AlertBanner.jsx';
import LoadingSpinner from '../../components/ui/LoadingSpinner.jsx';
import { useStudentPortal } from '../../context/StudentPortalContext.jsx';

const ICON_CONFIG = {
  bus: {
    icon: Bus,
    containerClass: 'bg-primary-container text-accent-blue',
  },
  dispatch: {
    icon: CheckCircle2,
    containerClass: 'bg-success-container text-success',
  },
  info: {
    icon: Info,
    containerClass: 'bg-surface-container text-on-surface-variant',
  },
};

export default function StudentNotificationsPage() {
  const {
    student,
    notifications,
    unreadCount,
    passengerLoading,
    passengerError,
    clearPassengerError,
    markNotificationRead,
    markAllNotificationsRead,
  } = useStudentPortal();

  const markAllButton = (
    <button
      type="button"
      onClick={markAllNotificationsRead}
      disabled={unreadCount === 0}
      className="font-label text-label-md text-accent-blue hover:text-navy-blue disabled:text-outline disabled:cursor-default px-gutter-sm py-1.5 rounded-DEFAULT focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change"
    >
      Mark all read
    </button>
  );

  return (
    <StudentLayout
      title="Notifications"
      backTo="/student/dashboard"
      backLabel={`Back to ${student?.roleLabel || 'Student'} Dashboard`}
      showNotifications={false}
      showLogout={false}
      headerAction={markAllButton}
    >
      {passengerError && (
        <AlertBanner
          variant="error"
          message={passengerError}
          onDismiss={clearPassengerError}
        />
      )}

      {passengerLoading && notifications.length === 0 ? (
        <section
          aria-label="Loading Notifications"
          className="bg-surface rounded-lg border border-outline-variant p-gutter-lg flex items-center justify-center gap-gutter-sm text-on-surface-variant font-body text-body-md shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)]"
        >
          <LoadingSpinner size="md" label="Loading notifications" />
          <span>Loading notifications...</span>
        </section>
      ) : notifications.length === 0 ? (
        <section
          aria-label="No Notifications"
          className="bg-surface rounded-lg border border-outline-variant p-gutter-lg text-center flex flex-col gap-1 shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)]"
        >
          <span className="font-title text-title-md text-navy-blue">
            No notifications yet
          </span>
          <p className="font-body text-body-sm text-on-surface-variant">
            Dispatch updates and bus arrival notices will appear here.
          </p>
        </section>
      ) : (
        <section
          aria-label="Commute Updates"
          className="bg-surface rounded-lg border border-outline-variant shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] divide-y divide-outline-variant overflow-hidden"
        >
          {notifications.map((item) => {
            const config = ICON_CONFIG[item.type] ?? ICON_CONFIG.info;
            const Icon = config.icon;

            return (
              <article
                key={item.id}
                onClick={() => {
                  if (!item.read) markNotificationRead(item.id);
                }}
                className={`p-gutter-md flex items-start gap-gutter-sm transition-colors duration-state-change ease-state-change ${
                  !item.read ? 'bg-primary-container/25 cursor-pointer hover:bg-primary-container/35' : ''
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-DEFAULT flex items-center justify-center shrink-0 mt-0.5 ${config.containerClass}`}
                  aria-hidden="true"
                >
                  <Icon className="w-4 h-4" />
                </div>

                <div className="flex-1 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <span className="font-label text-label-md text-navy-blue">
                      {item.title}
                    </span>
                    {!item.read && (
                      <span
                        className="w-2 h-2 rounded-full bg-accent-blue shrink-0"
                        aria-label="Unread"
                      />
                    )}
                  </div>

                  <p className="font-body text-body-sm text-on-surface-variant">
                    {item.message}
                  </p>

                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                      {item.time}
                    </span>
                    {!item.read && (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          markNotificationRead(item.id);
                        }}
                        className="font-label text-label-sm text-accent-blue hover:text-navy-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </StudentLayout>
  );
}
