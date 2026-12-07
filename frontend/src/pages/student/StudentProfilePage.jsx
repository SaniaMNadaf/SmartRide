import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BellRing,
  ChevronRight,
  HelpCircle,
  Lock,
  LogOut,
  MapPin,
  Pencil,
} from 'lucide-react';
import StudentLayout from '../../components/layout/StudentLayout.jsx';
import AlertBanner from '../../components/ui/AlertBanner.jsx';
import Button from '../../components/ui/Button.jsx';
import LoadingSpinner from '../../components/ui/LoadingSpinner.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useStudentPortal } from '../../context/StudentPortalContext.jsx';
import { PICKUP_STOPS } from '../../data/studentMockData.js';

export default function StudentProfilePage() {
  const navigate = useNavigate();
  const {
    student,
    defaultStop,
    stopsWithDemand,
    arrivalReminders,
    passengerLoading,
    passengerActionLoading,
    passengerError,
    clearPassengerError,
    setArrivalReminders,
    updateDefaultStop,
    logoutMockStudent,
  } = useStudentPortal();

  const stopOptions = stopsWithDemand.length > 0 ? stopsWithDemand : PICKUP_STOPS;

  const isLecturer = student?.role === 'lecturer' || student?.idType === 'staffId';
  const roleLabel = student?.roleLabel || (isLecturer ? 'Lecturer' : 'Student');
  const idLabel = student?.idLabel || (isLecturer ? 'Staff ID' : 'USN');
  const identifierValue =
    student?.identifier || (isLecturer ? student?.staffId : student?.usn);

  const [isEditingStop, setIsEditingStop] = useState(false);
  const [draftStop, setDraftStop] = useState(defaultStop);
  const [stopSavedMessage, setStopSavedMessage] = useState('');
  const [settingsNotice, setSettingsNotice] = useState('');

  const handleOpenEdit = () => {
    setStopSavedMessage('');
    setDraftStop(defaultStop);
    setIsEditingStop(true);
  };

  const handleSaveStop = async () => {
    const result = await updateDefaultStop(draftStop);
    if (result?.ok === false) {
      return;
    }
    setStopSavedMessage(`Usual pickup stop saved as ${draftStop}.`);
    setIsEditingStop(false);
  };

  const handleLogout = () => {
    logoutMockStudent();
    navigate('/login');
  };

  return (
    <StudentLayout
      title={isLecturer ? 'Lecturer Profile' : 'Student Profile'}
      showNotifications={false}
      showLogout={false}
    >
      {passengerError && (
        <AlertBanner
          variant="error"
          message={passengerError}
          onDismiss={clearPassengerError}
        />
      )}

      {/* Profile Identity Card */}
      <section
        aria-label={`${roleLabel} Identity`}
        className="w-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex items-center gap-gutter-md"
      >
        <div
          className="w-14 h-14 rounded-full bg-primary-container text-on-primary-container border border-primary/20 flex items-center justify-center font-headline text-title-lg shrink-0"
          aria-hidden="true"
        >
          {student.initials}
        </div>
        <div className="flex flex-col gap-0.5 min-w-0 flex-1">
          <div className="flex items-center justify-between gap-gutter-xs flex-wrap">
            <h2 className="font-headline text-title-lg text-navy-blue truncate">
              {student.name}
            </h2>
            <div className="flex items-center gap-gutter-xs">
              {passengerLoading && <LoadingSpinner size="sm" label="Loading profile" />}
              <StatusBadge tone={isLecturer ? 'navy' : 'primary'}>
                {roleLabel}
              </StatusBadge>
            </div>
          </div>
          <span className="font-mono text-mono-sm text-accent-blue tabular-nums">
            {idLabel}: {identifierValue}
          </span>
          <span className="font-body text-body-sm text-on-surface-variant truncate">
            {student.email}
          </span>
        </div>
      </section>

      {/* Personal Details Card */}
      <section
        aria-label="Personal Details"
        className="w-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)] flex flex-col gap-gutter-sm"
      >
        <h2 className="font-headline text-title-md text-navy-blue">Personal Details</h2>

        <dl className="flex flex-col divide-y divide-outline-variant">
          <div className="py-2.5 flex items-center justify-between gap-gutter-sm">
            <dt className="font-label text-label-sm text-on-surface-variant shrink-0">
              Role
            </dt>
            <dd className="font-body text-body-md text-navy-blue text-right">
              {roleLabel}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-gutter-sm">
            <dt className="font-label text-label-sm text-on-surface-variant shrink-0">
              Name
            </dt>
            <dd className="font-body text-body-md text-navy-blue text-right">
              {student.name}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-gutter-sm">
            <dt className="font-label text-label-sm text-on-surface-variant shrink-0">
              {idLabel}
            </dt>
            <dd className="font-mono text-mono-sm text-navy-blue tabular-nums text-right">
              {identifierValue}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-gutter-sm">
            <dt className="font-label text-label-sm text-on-surface-variant shrink-0">
              College
            </dt>
            <dd className="font-body text-body-md text-navy-blue text-right">
              {student.college}
            </dd>
          </div>
          <div className="py-2.5 flex items-center justify-between gap-gutter-sm">
            <dt className="font-label text-label-sm text-on-surface-variant shrink-0">
              Department
            </dt>
            <dd className="font-body text-body-md text-navy-blue text-right">
              {student.department}
            </dd>
          </div>
          {isLecturer ? (
            <div className="py-2.5 flex items-center justify-between gap-gutter-sm">
              <dt className="font-label text-label-sm text-on-surface-variant shrink-0">
                Designation
              </dt>
              <dd className="font-body text-body-md text-navy-blue text-right">
                {student.designation || 'Faculty'}
              </dd>
            </div>
          ) : (
            <div className="py-2.5 flex items-center justify-between gap-gutter-sm">
              <dt className="font-label text-label-sm text-on-surface-variant shrink-0">
                Year
              </dt>
              <dd className="font-body text-body-md text-navy-blue text-right">
                {student.year}
              </dd>
            </div>
          )}
          <div className="py-2.5 pb-0 flex items-center justify-between gap-gutter-sm">
            <dt className="font-label text-label-sm text-on-surface-variant shrink-0">
              College Email
            </dt>
            <dd className="font-body text-body-md text-navy-blue text-right break-all">
              {student.email}
            </dd>
          </div>
        </dl>
      </section>

      {/* Default Pickup Stop Card with Edit Option */}
      <section
        aria-label="Default Pickup Stop"
        className="w-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)] flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <div
              className="w-9 h-9 rounded-DEFAULT bg-primary-container text-accent-blue flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <MapPin className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-on-surface-variant">
                Default Pickup Stop
              </span>
              <span className="font-title text-title-md text-navy-blue">
                {defaultStop}
              </span>
            </div>
          </div>

          {!isEditingStop && (
            <button
              type="button"
              onClick={handleOpenEdit}
              className="inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded-DEFAULT border border-outline-variant bg-surface text-accent-blue hover:bg-surface-container font-label text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>
          )}
        </div>

        {isEditingStop && (
          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <fieldset className="flex flex-col gap-gutter-xs">
              <legend className="font-label text-label-sm text-on-surface-variant mb-1">
                Choose default pickup stop
              </legend>

              {stopOptions.map((stop) => (
                <label
                  key={stop.id}
                  className={`flex items-center justify-between gap-gutter-sm rounded-md border px-gutter-md py-2.5 cursor-pointer hover:border-primary transition-colors duration-state-change ease-state-change ${
                    draftStop === stop.name
                      ? 'border-primary bg-primary-container/25'
                      : 'border-outline-variant bg-surface'
                  }`}
                >
                  <div className="flex items-center gap-gutter-sm">
                    <input
                      type="radio"
                      name="profile-default-stop"
                      value={stop.name}
                      checked={draftStop === stop.name}
                      onChange={() => setDraftStop(stop.name)}
                      className="w-4 h-4 text-accent-blue border-outline focus:ring-primary"
                    />
                    <span className="font-label text-label-md text-navy-blue">
                      {stop.name}
                    </span>
                  </div>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {stop.location}
                  </span>
                </label>
              ))}
            </fieldset>

            <div className="flex items-center gap-gutter-sm pt-1">
              <Button
                variant="secondary"
                size="sm"
                className="flex-1 min-h-[40px]"
                onClick={() => setIsEditingStop(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="flex-1 min-h-[40px]"
                loading={passengerActionLoading}
                loadingText="Saving..."
                onClick={handleSaveStop}
              >
                Save Stop
              </Button>
            </div>
          </div>
        )}

        {stopSavedMessage && (
          <AlertBanner variant="success" message={stopSavedMessage} />
        )}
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
                'Password updates will be available after backend authentication is connected.',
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
                Arrival Reminders
              </span>
            </div>
            <input
              type="checkbox"
              checked={arrivalReminders}
              onChange={(event) => setArrivalReminders(event.target.checked)}
              className="w-4 h-4 rounded-sm border-outline text-primary focus:ring-primary"
            />
          </label>

          <button
            type="button"
            onClick={() =>
              setSettingsNotice(
                'PESCE Transport Office Help Desk — Campus Admin Block, Mandya.',
              )
            }
            className="py-3 pb-1 flex items-center justify-between gap-gutter-sm text-left hover:bg-surface-container-low rounded-sm px-1 -mx-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div className="flex items-center gap-gutter-sm">
              <HelpCircle className="w-4 h-4 text-accent-blue shrink-0" aria-hidden="true" />
              <span className="font-body text-body-md text-navy-blue">
                Transit Help Desk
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
    </StudentLayout>
  );
}
