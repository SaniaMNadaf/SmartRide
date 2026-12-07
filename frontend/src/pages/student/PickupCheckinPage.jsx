import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Clock, MapPin, X } from 'lucide-react';
import StudentLayout from '../../components/layout/StudentLayout.jsx';
import AlertBanner from '../../components/ui/AlertBanner.jsx';
import Button from '../../components/ui/Button.jsx';
import LoadingSpinner from '../../components/ui/LoadingSpinner.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { useStudentPortal } from '../../context/StudentPortalContext.jsx';

export default function PickupCheckinPage() {
  const {
    defaultStop,
    todayCheckin,
    unreadCount,
    stopsWithDemand,
    passengerLoading,
    passengerActionLoading,
    passengerError,
    clearPassengerError,
    confirmPickup,
    cancelCheckin,
  } = useStudentPortal();

  const [selectedStop, setSelectedStop] = useState(
    todayCheckin.confirmed && todayCheckin.stopName ? todayCheckin.stopName : defaultStop,
  );
  const [saveAsDefault, setSaveAsDefault] = useState(false);
  const [boardInTwoMins, setBoardInTwoMins] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!todayCheckin.confirmed) {
      setSelectedStop(defaultStop);
      setSaveAsDefault(false);
    }
  }, [defaultStop, todayCheckin.confirmed]);

  const isSwitchingFromDefault = Boolean(selectedStop && selectedStop !== defaultStop);
  const confirmedStopMeta =
    stopsWithDemand.find((stop) => stop.name === todayCheckin.stopName) ||
    stopsWithDemand[0] || {
      name: todayCheckin.stopName || 'KSRTC Bus Stand',
      location: 'PESCE Common Route Stop',
      eta: 'GPS unavailable',
    };

  const handleStopSelect = (stopName) => {
    setSelectedStop(stopName);
    setSaveAsDefault(false);
    setErrorMessage('');
    if (passengerError) clearPassengerError();
  };

  const handleConfirm = async () => {
    if (!selectedStop) {
      setErrorMessage('Please select KSRTC Bus Stand or Park / Court Stop before confirming.');
      return;
    }
    setErrorMessage('');
    const matchedStop = stopsWithDemand.find((s) => s.name === selectedStop);
    const result = await confirmPickup({
      stopId: matchedStop?.id || null,
      stopName: selectedStop,
      saveAsDefault,
      arrivalWindow: boardInTwoMins ? '1–2 minutes' : null,
    });
    if (result?.ok === false && result.error) {
      setErrorMessage(result.error);
    }
  };

  const handleCancel = async () => {
    const result = await cancelCheckin();
    if (result?.ok === false && result.error) {
      setErrorMessage(result.error);
      return;
    }
    setSelectedStop(defaultStop);
    setSaveAsDefault(false);
    setErrorMessage('');
  };

  return (
    <StudentLayout
      title="Pickup Check-in"
      showLogout={false}
      unreadCount={unreadCount}
    >
      {/* Heading */}
      <section aria-label="Boarding Stop Selection" className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg-mobile text-navy-blue text-balance">
          Where will you board today?
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Choose your stop so your bus driver knows you are waiting.
        </p>
      </section>

      {!todayCheckin.confirmed ? (
        <section id="checkin-selection-view" className="flex flex-col gap-gutter-md">
          {passengerLoading && stopsWithDemand.length === 0 ? (
            <div className="bg-surface rounded-lg border border-outline-variant p-gutter-lg flex items-center justify-center gap-gutter-sm text-on-surface-variant font-body text-body-md">
              <LoadingSpinner size="md" label="Loading pickup stops" />
              <span>Loading pickup stops...</span>
            </div>
          ) : stopsWithDemand.length === 0 ? (
            <AlertBanner variant="info" message="No pickup stops are configured right now." />
          ) : (
            <fieldset className="flex flex-col gap-gutter-md">
              <legend className="sr-only">Boarding stop options</legend>

              {stopsWithDemand.map((stop) => {
              const isSelected = selectedStop === stop.name;
              const isUsual = defaultStop === stop.name;

              return (
                <label
                  key={stop.id}
                  className={`flex items-start justify-between gap-gutter-md rounded-lg border-2 p-gutter-md shadow-[0_6px_20px_-8px_rgba(23,50,77,0.06)] cursor-pointer hover:border-primary transition-colors duration-state-change ease-state-change ${
                    isSelected
                      ? 'border-primary bg-primary-container/30'
                      : 'border-outline-variant bg-surface'
                  }`}
                >
                  <div className="flex items-start gap-gutter-md">
                    <input
                      type="radio"
                      name="board-stop"
                      value={stop.name}
                      checked={isSelected}
                      onChange={() => handleStopSelect(stop.name)}
                      className="mt-1 w-5 h-5 text-accent-blue border-outline focus:ring-primary"
                    />
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-gutter-xs flex-wrap">
                        <span className="font-headline text-title-lg text-navy-blue">
                          {stop.name}
                        </span>
                        {isUsual && <StatusBadge tone="navy">Usual stop</StatusBadge>}
                      </div>
                      <div className="flex items-center gap-1.5 text-on-surface-variant">
                        <MapPin className="w-4 h-4 text-accent-blue shrink-0" aria-hidden="true" />
                        <span className="font-body text-body-sm">{stop.location}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-navy-blue pt-gutter-xs">
                        <Clock className="w-4 h-4 text-accent-blue shrink-0" aria-hidden="true" />
                        <span className="font-label text-label-md tabular-nums">
                          Estimated arrival: {stop.eta}
                        </span>
                      </div>
                    </div>
                  </div>

                  <StatusBadge
                    tone={isSelected ? 'primary' : 'neutral'}
                    className="tabular-nums"
                  >
                    {stop.eta}
                  </StatusBadge>
                </label>
              );
            })}
            </fieldset>
          )}

          <div className="rounded-md border border-outline-variant bg-surface px-gutter-md py-3">
            <label className="flex items-start gap-gutter-sm cursor-pointer select-none">
              <input
                id="board-two-mins-checkbox"
                type="checkbox"
                checked={boardInTwoMins}
                onChange={(event) => setBoardInTwoMins(event.target.checked)}
                className="mt-0.5 w-4 h-4 rounded-sm border-outline text-primary focus:ring-2 focus:ring-primary/25 focus:ring-offset-0"
              />
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-md text-navy-blue">
                  I&apos;ll board in 1–2 minutes
                </span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Sends a real-time boarding alert to Driver D1.
                </span>
              </div>
            </label>
          </div>

          {isSwitchingFromDefault && (
            <div className="rounded-md border border-outline-variant bg-surface px-gutter-md py-3">
              <label className="flex items-start gap-gutter-sm cursor-pointer select-none">
                <input
                  id="save-usual-checkbox"
                  type="checkbox"
                  checked={saveAsDefault}
                  onChange={(event) => setSaveAsDefault(event.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded-sm border-outline text-primary focus:ring-2 focus:ring-primary/25 focus:ring-offset-0 transition-colors duration-state-change ease-state-change"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-md text-navy-blue">
                    Save as my usual pickup stop
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Leave unchecked to switch for today&apos;s journey only.
                  </span>
                </div>
              </label>
            </div>
          )}

          {(errorMessage || passengerError) && (
            <AlertBanner variant="error" message={errorMessage || passengerError} />
          )}

          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            leftIcon={Check}
            loading={passengerActionLoading}
            loadingText="Confirming..."
            disabled={stopsWithDemand.length === 0}
            onClick={handleConfirm}
          >
            Confirm Pickup
          </Button>
        </section>
      ) : (
        <section id="checkin-confirmed-view" className="flex flex-col gap-gutter-md">
          <div
            role="status"
            className="flex items-start gap-gutter-sm rounded-lg border border-success/25 bg-success-container p-gutter-md text-on-success-container"
          >
            <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0 text-success" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <span className="font-title text-title-md">
                Pickup confirmed! Your driver has been notified.
              </span>
              <span className="font-body text-body-sm">
                Please arrive at your stop 2 minutes before the bus arrives.
              </span>
            </div>
          </div>

          <article className="w-full bg-surface rounded-lg border border-outline-variant p-gutter-md shadow-[0_8px_24px_-10px_rgba(23,50,77,0.08)] flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-variant">
                Selected Pickup Stop
              </span>
              <StatusBadge tone="primary">Confirmed</StatusBadge>
            </div>

            <div className="flex items-start gap-gutter-md">
              <div
                className="w-10 h-10 rounded-md bg-navy-blue text-on-primary flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <MapPin className="w-5 h-5" />
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-title-lg text-navy-blue">
                  {confirmedStopMeta.name}
                </h2>
                <span className="font-body text-body-sm text-on-surface-variant">
                  {confirmedStopMeta.location}
                </span>
                <span className="font-label text-label-md text-accent-blue tabular-nums pt-gutter-xs">
                  Estimated arrival: {confirmedStopMeta.eta}
                </span>
              </div>
            </div>

            <div className="pt-gutter-sm border-t border-outline-variant">
              <span className="font-body text-body-sm text-on-surface-variant">
                {todayCheckin.note}
              </span>
            </div>
          </article>

          <Button
            type="button"
            variant="secondary"
            size="lg"
            fullWidth
            leftIcon={X}
            loading={passengerActionLoading}
            loadingText="Cancelling..."
            onClick={handleCancel}
          >
            Cancel Check-in
          </Button>
        </section>
      )}
    </StudentLayout>
  );
}
