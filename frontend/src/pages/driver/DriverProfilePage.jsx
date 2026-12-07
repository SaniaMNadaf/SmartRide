import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BellRing,
  ChevronRight,
  Lock,
  LogOut,
  PhoneCall,
} from 'lucide-react';
import DriverLayout from '../../components/layout/DriverLayout.jsx';
import AlertBanner from '../../components/ui/AlertBanner.jsx';
import Button from '../../components/ui/Button.jsx';
import { useDriverPortal } from '../../context/DriverPortalContext.jsx';

export default function DriverProfilePage() {
  const navigate = useNavigate();
  const { driverProfile, dispatchAlerts, setDispatchAlerts, logoutMockDriver } =
    useDriverPortal();
  const [settingsNotice, setSettingsNotice] = useState('');

  const handleLogout = () => {
    logoutMockDriver();
    navigate('/login');
  };

  return (
    <DriverLayout title="Driver Profile" showLogout={false}>
      {/* Driver Identity Card */}
      <section
        aria-label="Driver Identity"
        className="w-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex items-center gap-gutter-md"
      >
        <div
          className="w-14 h-14 rounded-full bg-primary-container text-on-primary-container border border-primary/20 flex items-center justify-center font-headline text-title-lg shrink-0"
          aria-hidden="true"
        >
          {driverProfile.initials}
        </div>
        <div className="flex flex-col gap-0.5 min-w-0">
          <h2 className="font-headline text-title-lg text-navy-blue truncate">
            {driverProfile.name}
          </h2>
          <span className="font-mono text-mono-sm text-accent-blue tabular-nums">
            Driver ID: {driverProfile.driverId}
          </span>
          <span className="font-body text-body-sm text-on-surface-variant">
            {driverProfile.fleetLabel}
          </span>
        </div>
      </section>

      {/* Driver Details Card (No Assigned Route section — common route across all buses) */}
      <section
        aria-label="Driver and Assignment Details"
        className="w-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)] flex flex-col gap-gutter-sm"
      >
        <h2 className="font-headline text-title-md text-navy-blue">Driver Details</h2>

        <dl className="flex flex-col divide-y divide-outline-variant">
          <div className="py-2.5 flex items-center justify-between gap-gutter-sm">
            <dt className="font-label text-label-sm text-on-surface-variant shrink-0">
              Full Name
            </dt>
            <dd className="font-body text-body-md text-navy-blue text-right">
              {driverProfile.name}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-gutter-sm">
            <dt className="font-label text-label-sm text-on-surface-variant shrink-0">
              Driver ID
            </dt>
            <dd className="font-mono text-mono-sm text-navy-blue tabular-nums text-right">
              {driverProfile.driverId}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-gutter-sm">
            <dt className="font-label text-label-sm text-on-surface-variant shrink-0">
              Mobile Number
            </dt>
            <dd className="font-mono text-mono-sm text-navy-blue tabular-nums text-right">
              {driverProfile.mobile}
            </dd>
          </div>
          <div className="py-2.5 pb-0 flex items-center justify-between gap-gutter-sm">
            <dt className="font-label text-label-sm text-on-surface-variant shrink-0">
              Bus Registration
            </dt>
            <dd className="font-mono text-mono-sm text-navy-blue tabular-nums text-right">
              {driverProfile.busRegistration} ({driverProfile.busCode})
            </dd>
          </div>
        </dl>
      </section>

      {/* Account Settings Card */}
      <section
        aria-label="Account Settings"
        className="w-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)] flex flex-col gap-gutter-sm"
      >
        <h2 className="font-headline text-title-md text-navy-blue">Account Settings</h2>

        <div className="flex flex-col divide-y divide-outline-variant">
          <button
            type="button"
            onClick={() =>
              setSettingsNotice(
                'Password updates will be enabled when backend authentication is connected.',
              )
            }
            className="py-3 flex items-center justify-between gap-gutter-sm text-left hover:bg-surface-container-low rounded-sm px-1 -mx-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div className="flex items-center gap-gutter-sm">
              <Lock className="w-4 h-4 text-accent-blue shrink-0" aria-hidden="true" />
              <span className="font-body text-body-md text-navy-blue">
                Change Password
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
          </button>

          <label className="py-3 flex items-center justify-between gap-gutter-sm cursor-pointer">
            <div className="flex items-center gap-gutter-sm">
              <BellRing className="w-4 h-4 text-accent-blue shrink-0" aria-hidden="true" />
              <span className="font-body text-body-md text-navy-blue">
                Dispatch Alerts
              </span>
            </div>
            <input
              type="checkbox"
              checked={dispatchAlerts}
              onChange={(event) => setDispatchAlerts(event.target.checked)}
              className="w-4 h-4 rounded-sm border-outline text-primary focus:ring-primary"
            />
          </label>

          <button
            type="button"
            onClick={() =>
              setSettingsNotice(
                'PESCE Transport Office Support — Admin Block, Mandya.',
              )
            }
            className="py-3 pb-1 flex items-center justify-between gap-gutter-sm text-left hover:bg-surface-container-low rounded-sm px-1 -mx-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div className="flex items-center gap-gutter-sm">
              <PhoneCall className="w-4 h-4 text-accent-blue shrink-0" aria-hidden="true" />
              <span className="font-body text-body-md text-navy-blue">
                Transport Office Support
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
          </button>
        </div>

        {settingsNotice && (
          <AlertBanner
            variant="info"
            message={settingsNotice}
            onDismiss={() => setSettingsNotice('')}
            className="mt-gutter-xs"
          />
        )}
      </section>

      {/* Logout Button */}
      <Button
        variant="danger-outline"
        size="lg"
        fullWidth
        leftIcon={LogOut}
        onClick={handleLogout}
      >
        Log Out
      </Button>
    </DriverLayout>
  );
}
