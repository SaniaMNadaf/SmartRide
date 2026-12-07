import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  Building2,
  Lock,
  LogOut,
  MapPin,
  SlidersHorizontal,
} from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout.jsx';
import AlertBanner from '../../components/ui/AlertBanner.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useAdminPortal } from '../../context/AdminPortalContext.jsx';
import { ADMIN_COLLEGE_INFO, ADMIN_PICKUP_STOPS } from '../../data/adminMockData.js';

export default function AdminSettingsPage() {
  const {
    settings,
    updateAdminProfile,
    toggleNotificationPref,
    toggleSystemPref,
  } = useAdminPortal();

  const [profileName, setProfileName] = useState(settings.profile.name);
  const [profileEmail, setProfileEmail] = useState(settings.profile.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [feedback, setFeedback] = useState({ variant: 'success', message: '' });

  const showToast = (message, variant = 'success') => {
    setFeedback({ variant, message });
  };

  const handleProfileSubmit = (event) => {
    event.preventDefault();
    if (!profileName.trim() || !profileEmail.trim()) {
      showToast('Admin name and college email are required.', 'error');
      return;
    }
    updateAdminProfile({ name: profileName.trim(), email: profileEmail.trim() });
    showToast('Admin profile details updated.', 'success');
  };

  const handlePasswordSubmit = (event) => {
    event.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast('Please complete all password fields.', 'error');
      return;
    }
    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New password and confirmation do not match.', 'error');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    showToast('Admin password updated successfully.', 'success');
  };

  const handlePrefToggle = (handler, key) => {
    handler(key);
    showToast('Preference saved.', 'success');
  };

  return (
    <AdminLayout
      maxWidthClass="max-w-5xl"
      headerBadge={
        <StatusBadge tone="primary" className="hidden sm:inline-flex">
          {ADMIN_COLLEGE_INFO.shortName}
        </StatusBadge>
      }
    >
      {/* Page Header */}
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-headline-lg-mobile text-navy-blue">
          Settings
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          {ADMIN_COLLEGE_INFO.name} — Admin Account, Alerts &amp; Portal Preferences
        </p>
      </div>

      {/* Inline Feedback Banner */}
      {feedback.message && (
        <AlertBanner
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback((prev) => ({ ...prev, message: '' }))}
        />
      )}

      {/* Top 2-Column Grid: Admin Profile & Change Password */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
        {/* 1. Admin Profile */}
        <section
          aria-labelledby="admin-profile-heading"
          className="rounded-lg border border-outline-variant bg-surface p-gutter-md lg:p-gutter-lg shadow-[0_10px_30px_-10px_rgba(23,50,77,0.08)] flex flex-col justify-between gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <div
                className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container border border-primary/20 flex items-center justify-center font-headline text-title-md shrink-0"
                aria-hidden="true"
              >
                TA
              </div>
              <div className="flex flex-col">
                <h2
                  id="admin-profile-heading"
                  className="font-headline text-title-lg text-navy-blue"
                >
                  Admin Profile
                </h2>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Your portal identity and contact email
                </span>
              </div>
            </div>

            <form onSubmit={handleProfileSubmit} className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-name"
                  className="font-label text-label-md text-navy-blue"
                >
                  Full Name
                </label>
                <input
                  id="admin-name"
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 rounded-md border border-outline-variant bg-surface text-on-surface font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-email"
                  className="font-label text-label-md text-navy-blue"
                >
                  College Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 rounded-md border border-outline-variant bg-surface text-on-surface font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-role"
                  className="font-label text-label-md text-navy-blue"
                >
                  Role
                </label>
                <input
                  id="admin-role"
                  type="text"
                  value={settings.profile.role}
                  readOnly
                  className="w-full min-h-11 px-3 py-2 rounded-md border border-outline-variant bg-surface-container-low text-on-surface-variant font-body text-body-md cursor-default"
                />
              </div>

              <div className="pt-1 flex justify-end">
                <button
                  type="submit"
                  className="min-h-10 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-md bg-primary text-on-primary hover:bg-navy-blue font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* 2. Change Password */}
        <section
          aria-labelledby="change-password-heading"
          className="rounded-lg border border-outline-variant bg-surface p-gutter-md lg:p-gutter-lg shadow-[0_10px_30px_-10px_rgba(23,50,77,0.08)] flex flex-col justify-between gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <div
                className="w-10 h-10 rounded-md bg-primary-container text-accent-blue flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <Lock className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <h2
                  id="change-password-heading"
                  className="font-headline text-title-lg text-navy-blue"
                >
                  Change Password
                </h2>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Update your admin portal login password
                </span>
              </div>
            </div>

            <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="current-password"
                  className="font-label text-label-md text-navy-blue"
                >
                  Current Password
                </label>
                <input
                  id="current-password"
                  type="password"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 rounded-md border border-outline-variant bg-surface text-on-surface font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="new-password"
                  className="font-label text-label-md text-navy-blue"
                >
                  New Password
                </label>
                <input
                  id="new-password"
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 rounded-md border border-outline-variant bg-surface text-on-surface font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="confirm-password"
                  className="font-label text-label-md text-navy-blue"
                >
                  Confirm New Password
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full min-h-11 px-3 py-2 rounded-md border border-outline-variant bg-surface text-on-surface font-body text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="pt-1 flex justify-end">
                <button
                  type="submit"
                  className="min-h-10 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-md border border-outline-variant bg-surface text-navy-blue hover:bg-surface-container font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>

      {/* 3. Notification Preferences */}
      <section
        aria-labelledby="notification-prefs-heading"
        className="rounded-lg border border-outline-variant bg-surface p-gutter-md lg:p-gutter-lg shadow-[0_10px_30px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md"
      >
        <div className="flex items-center gap-gutter-sm">
          <div
            className="w-10 h-10 rounded-md bg-primary-container text-accent-blue flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <BellRing className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <h2
              id="notification-prefs-heading"
              className="font-headline text-title-lg text-navy-blue"
            >
              Notification Preferences
            </h2>
            <span className="font-body text-body-sm text-on-surface-variant">
              Choose which operational alerts appear in your portal feed
            </span>
          </div>
        </div>

        <div className="divide-y divide-outline-variant border-t border-outline-variant">
          <div className="py-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-0.5">
              <label
                htmlFor="pref-bus-full"
                className="font-label text-label-lg text-navy-blue cursor-pointer"
              >
                Bus Full Alerts
              </label>
              <p className="font-body text-body-sm text-on-surface-variant">
                Notify immediately when a driver marks an active bus as Full.
              </p>
            </div>
            <input
              id="pref-bus-full"
              type="checkbox"
              checked={settings.notificationPrefs.busFullAlerts}
              onChange={() =>
                handlePrefToggle(toggleNotificationPref, 'busFullAlerts')
              }
              className="w-5 h-5 rounded-sm border-outline text-primary focus:ring-primary cursor-pointer shrink-0"
            />
          </div>

          <div className="py-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-0.5">
              <label
                htmlFor="pref-high-demand"
                className="font-label text-label-lg text-navy-blue cursor-pointer"
              >
                High Student Demand Alerts
              </label>
              <p className="font-body text-body-sm text-on-surface-variant">
                Alert when waiting students exceed capacity at KSRTC Bus Stand or Park / Court Stop.
              </p>
            </div>
            <input
              id="pref-high-demand"
              type="checkbox"
              checked={settings.notificationPrefs.highDemandAlerts}
              onChange={() =>
                handlePrefToggle(toggleNotificationPref, 'highDemandAlerts')
              }
              className="w-5 h-5 rounded-sm border-outline text-primary focus:ring-primary cursor-pointer shrink-0"
            />
          </div>

          <div className="pt-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-0.5">
              <label
                htmlFor="pref-dispatch-rec"
                className="font-label text-label-lg text-navy-blue cursor-pointer"
              >
                Dispatch Recommendations
              </label>
              <p className="font-body text-body-sm text-on-surface-variant">
                Notify when an extra standby bus is recommended for admin approval.
              </p>
            </div>
            <input
              id="pref-dispatch-rec"
              type="checkbox"
              checked={settings.notificationPrefs.dispatchRecommendations}
              onChange={() =>
                handlePrefToggle(toggleNotificationPref, 'dispatchRecommendations')
              }
              className="w-5 h-5 rounded-sm border-outline text-primary focus:ring-primary cursor-pointer shrink-0"
            />
          </div>
        </div>
      </section>

      {/* Bottom 2-Column Grid: College & Pickup Stops + System Preferences & Logout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
        {/* 4. College Information & Pickup Stops */}
        <section
          aria-labelledby="college-info-heading"
          className="rounded-lg border border-outline-variant bg-surface p-gutter-md lg:p-gutter-lg shadow-[0_10px_30px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-sm">
            <div
              className="w-10 h-10 rounded-md bg-primary-container text-accent-blue flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Building2 className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <h2
                id="college-info-heading"
                className="font-headline text-title-lg text-navy-blue"
              >
                College &amp; Pickup Stops
              </h2>
              <span className="font-body text-body-sm text-on-surface-variant">
                Institution details and official commute stops
              </span>
            </div>
          </div>

          <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">
              Institution
            </span>
            <span className="font-headline text-title-md text-navy-blue">
              {ADMIN_COLLEGE_INFO.name}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              {ADMIN_COLLEGE_INFO.address}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md text-navy-blue">
              Official Pickup Stops
            </span>

            {ADMIN_PICKUP_STOPS.map((stop) => (
              <div
                key={stop.id}
                className="flex items-center justify-between gap-gutter-sm rounded-md border border-outline-variant px-gutter-md py-3 bg-surface"
              >
                <div className="flex items-center gap-gutter-sm">
                  <MapPin className="w-4 h-4 text-accent-blue shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-md text-navy-blue">
                    {stop.name}
                  </span>
                </div>
                <StatusBadge tone="success">Active Stop</StatusBadge>
              </div>
            ))}
          </div>
        </section>

        {/* 5. System Preferences & Logout */}
        <section
          aria-labelledby="system-prefs-heading"
          className="rounded-lg border border-outline-variant bg-surface p-gutter-md lg:p-gutter-lg shadow-[0_10px_30px_-10px_rgba(23,50,77,0.08)] flex flex-col justify-between gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <div
                className="w-10 h-10 rounded-md bg-primary-container text-accent-blue flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <h2
                  id="system-prefs-heading"
                  className="font-headline text-title-lg text-navy-blue"
                >
                  System Preferences
                </h2>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Portal refresh behaviour and session controls
                </span>
              </div>
            </div>

            <div className="divide-y divide-outline-variant border-t border-outline-variant">
              <div className="py-gutter-md flex items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-0.5">
                  <label
                    htmlFor="sys-auto-refresh"
                    className="font-label text-label-md text-navy-blue cursor-pointer"
                  >
                    Auto-Refresh Live Operations
                  </label>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Update bus positions and stop counts every 15 seconds.
                  </p>
                </div>
                <input
                  id="sys-auto-refresh"
                  type="checkbox"
                  checked={settings.systemPrefs.autoRefresh}
                  onChange={() => handlePrefToggle(toggleSystemPref, 'autoRefresh')}
                  className="w-5 h-5 rounded-sm border-outline text-primary focus:ring-primary cursor-pointer shrink-0"
                />
              </div>

              <div className="py-gutter-md flex items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-0.5">
                  <label
                    htmlFor="sys-sound-alerts"
                    className="font-label text-label-md text-navy-blue cursor-pointer"
                  >
                    High-Priority Alert Tone
                  </label>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Play a subtle chime when a bus is marked Full.
                  </p>
                </div>
                <input
                  id="sys-sound-alerts"
                  type="checkbox"
                  checked={settings.systemPrefs.alertTone}
                  onChange={() => handlePrefToggle(toggleSystemPref, 'alertTone')}
                  className="w-5 h-5 rounded-sm border-outline text-primary focus:ring-primary cursor-pointer shrink-0"
                />
              </div>
            </div>
          </div>

          <div className="pt-gutter-md border-t border-outline-variant flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-md text-navy-blue">
                Admin Session
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                Sign out of SmartRide Admin Portal on this device.
              </span>
            </div>
            <Link
              to="/login"
              className="min-h-10 inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded-md border border-error/40 bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label text-label-lg transition-colors duration-state-change ease-state-change shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Log Out</span>
            </Link>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
