import { SmartRideStateProvider, useSmartRideState } from './SmartRideStateContext.jsx';

export function AdminPortalProvider({ children }) {
  return <SmartRideStateProvider>{children}</SmartRideStateProvider>;
}

export function useAdminPortal() {
  const ctx = useSmartRideState();
  return {
    buses: ctx.buses,
    drivers: ctx.drivers,
    students: ctx.students,
    stopDemand: ctx.stopDemand,
    dispatchRequests: ctx.dispatchRequests,
    adminRecommendations: ctx.adminRecommendations,
    alerts: ctx.alerts,
    settings: ctx.settings,
    unreadAlertsCount: ctx.unreadAlertsCount,
    pendingDispatchCount: ctx.pendingDispatchCount,
    adminLoading: ctx.adminLoading,
    adminActionLoading: ctx.adminActionLoading,
    adminError: ctx.adminError,
    isAdminApiActive: ctx.isAdminApiActive,
    refreshAdminPortal: ctx.refreshAdminPortal,
    getDriverById: ctx.getDriverById,
    assignDriverToBus: ctx.assignDriverToBus,
    saveBus: ctx.saveBus,
    toggleBusActive: ctx.toggleBusActive,
    saveDriver: ctx.saveDriver,
    toggleDriverActive: ctx.toggleDriverActive,
    saveStudent: ctx.saveStudent,
    toggleStudentActive: ctx.toggleStudentActive,
    decideDispatchRequest: ctx.decideDispatchRequest,
    markAlertRead: ctx.markAlertRead,
    markAllAlertsRead: ctx.markAllAlertsRead,
    updateAdminProfile: ctx.updateAdminProfile,
    toggleNotificationPref: ctx.toggleNotificationPref,
    toggleSystemPref: ctx.toggleSystemPref,
  };
}
