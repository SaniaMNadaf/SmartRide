import { useState } from 'react';
import {
  AlertTriangle,
  CheckCheck,
  MapPin,
  Navigation,
  Route as RouteIcon,
  Users,
} from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useAdminPortal } from '../../context/AdminPortalContext.jsx';
import { ADMIN_COLLEGE_INFO } from '../../data/adminMockData.js';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'high', label: 'High Priority' },
];

const CATEGORY_ICON_MAP = {
  capacity: AlertTriangle,
  demand: Users,
  dispatch: RouteIcon,
  stop: MapPin,
  trip: Navigation,
};

function getAlertAppearance(alert) {
  if (alert.read) {
    return {
      cardClass: 'border border-outline-variant bg-surface-container-low',
      iconBoxClass: 'bg-surface-container text-on-surface-variant',
    };
  }
  if (alert.category === 'dispatch') {
    return {
      cardClass: 'border-2 border-accent-blue/40 bg-surface shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)]',
      iconBoxClass: 'bg-primary-container text-accent-blue',
    };
  }
  if (alert.priority === 'high') {
    return {
      cardClass: 'border-2 border-error/40 bg-surface shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)]',
      iconBoxClass: 'bg-error-container text-error',
    };
  }
  if (alert.priority === 'medium') {
    return {
      cardClass: 'border border-warning/40 bg-surface shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)]',
      iconBoxClass: 'bg-warning-container text-warning',
    };
  }
  return {
    cardClass: 'border border-outline-variant bg-surface',
    iconBoxClass: 'bg-surface-container text-on-surface-variant',
  };
}

export default function AdminNotificationsAlertsPage() {
  const { alerts, unreadAlertsCount, markAlertRead, markAllAlertsRead } =
    useAdminPortal();
  const [filter, setFilter] = useState('all');

  const filteredAlerts = alerts.filter((alert) => {
    if (filter === 'unread') return !alert.read;
    if (filter === 'high') return alert.priority === 'high';
    return true;
  });

  return (
    <AdminLayout
      maxWidthClass="max-w-5xl"
      headerBadge={
        <StatusBadge tone={unreadAlertsCount > 0 ? 'error' : 'neutral'} className="hidden sm:inline-flex tabular-nums">
          {unreadAlertsCount === 1
            ? '1 Unread Alert'
            : `${unreadAlertsCount} Unread Alerts`}
        </StatusBadge>
      }
    >
      {/* Page Title + Mark All as Read */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg-mobile text-navy-blue">
            Notifications &amp; Alerts
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {ADMIN_COLLEGE_INFO.name} — Live Fleet, Stop Demand &amp; Dispatch Alerts
          </p>
        </div>

        <button
          type="button"
          onClick={markAllAlertsRead}
          disabled={unreadAlertsCount === 0}
          className="min-h-10 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-md border border-outline-variant bg-surface text-navy-blue hover:bg-surface-container disabled:opacity-60 disabled:cursor-default font-label text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change shrink-0"
        >
          <CheckCheck className="w-4 h-4 text-accent-blue" aria-hidden="true" />
          <span>Mark All as Read</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div
          className="inline-flex items-center gap-1 bg-surface border border-outline-variant rounded-md p-1"
          role="group"
          aria-label="Filter notifications"
        >
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab.id)}
                className={`min-h-9 px-3 py-1.5 rounded-sm font-label text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change ${
                  active
                    ? 'bg-navy-blue text-on-primary'
                    : 'text-on-surface-variant hover:text-navy-blue'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
          {filteredAlerts.length === 1
            ? 'Showing 1 alert'
            : `Showing ${filteredAlerts.length} alerts`}
        </span>
      </div>

      {/* Alert Cards List */}
      {filteredAlerts.length > 0 ? (
        <section aria-label="Alerts List" className="flex flex-col gap-gutter-sm">
          {filteredAlerts.map((alert) => {
            const Icon = CATEGORY_ICON_MAP[alert.category] ?? AlertTriangle;
            const { cardClass, iconBoxClass } = getAlertAppearance(alert);
            const priorityTone =
              alert.priority === 'high'
                ? 'error-solid'
                : alert.priority === 'medium'
                  ? 'warning'
                  : 'neutral';
            const priorityLabel =
              alert.priority === 'high'
                ? 'High'
                : alert.priority === 'medium'
                  ? 'Medium'
                  : 'Low';

            return (
              <article
                key={alert.id}
                className={`rounded-lg p-gutter-md flex flex-col sm:flex-row sm:items-start justify-between gap-gutter-md ${cardClass}`}
              >
                <div className="flex items-start gap-gutter-sm">
                  <div
                    className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${iconBoxClass}`}
                    aria-hidden="true"
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-gutter-xs">
                      <StatusBadge tone={priorityTone}>{priorityLabel}</StatusBadge>
                      <span className="font-mono text-mono-sm text-navy-blue tabular-nums">
                        {alert.tag}
                      </span>
                      <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                        {alert.time}
                      </span>
                    </div>
                    <h2 className="font-headline text-title-md text-navy-blue">
                      {alert.title}
                    </h2>
                    <p className="font-body text-body-md text-on-surface-variant text-pretty">
                      {alert.message}
                    </p>
                  </div>
                </div>

                {!alert.read ? (
                  <button
                    type="button"
                    onClick={() => markAlertRead(alert.id)}
                    className="min-h-9 px-3 py-1.5 rounded-DEFAULT border border-outline-variant bg-surface text-accent-blue hover:bg-primary-container font-label text-label-md shrink-0 self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Mark as Read
                  </button>
                ) : (
                  <span className="font-label text-label-sm text-on-surface-variant shrink-0 self-start">
                    Read
                  </span>
                )}
              </article>
            );
          })}
        </section>
      ) : (
        <p className="py-gutter-lg text-center font-body text-body-md text-on-surface-variant">
          No alerts match this filter.
        </p>
      )}
    </AdminLayout>
  );
}
