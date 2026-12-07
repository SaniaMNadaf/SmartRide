import { SmartRideStateProvider, useSmartRideState } from './SmartRideStateContext.jsx';

export function DriverPortalProvider({ children, initialTripState = 'not-started' }) {
  return (
    <SmartRideStateProvider initialDriverTripState={initialTripState}>
      {children}
    </SmartRideStateProvider>
  );
}

export function useDriverPortal() {
  const ctx = useSmartRideState();
  return {
    driverProfile: ctx.driverProfile,
    tripState: ctx.tripState,
    currentTrip: ctx.currentTrip,
    lastCompletedTrip: ctx.lastCompletedTrip,
    tripSessions: ctx.tripSessions,
    tripError: ctx.tripError,
    clearTripError: ctx.clearTripError,
    operatingDateKey: ctx.operatingDateKey,
    isBusFull: ctx.isBusFull,
    driverLoading: ctx.driverLoading,
    driverActionLoading: ctx.driverActionLoading,
    isDriverApiActive: ctx.isDriverApiActive,
    driverGps: ctx.driverGps,
    refreshDriverPortal: ctx.refreshDriverPortal,
    dispatchAlerts: ctx.dispatchAlerts,
    setDispatchAlerts: ctx.setDispatchAlerts,
    driverNotifications: ctx.driverNotifications || [],
    stopsWithDemand: ctx.driverStopsWithDemand,
    startTrip: ctx.startTrip,
    endTrip: ctx.endTrip,
    setBusFull: ctx.setBusFull,
    logoutMockDriver: ctx.logoutMockDriver,
  };
}
