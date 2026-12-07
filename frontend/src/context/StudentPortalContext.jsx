import { SmartRideStateProvider, useSmartRideState } from './SmartRideStateContext.jsx';

export function StudentPortalProvider({ children }) {
  return <SmartRideStateProvider>{children}</SmartRideStateProvider>;
}

export function useStudentPortal() {
  const ctx = useSmartRideState();
  return {
    student: ctx.student,
    defaultStop: ctx.defaultStop,
    todayCheckin: ctx.todayCheckin,
    stopsWithDemand: ctx.studentStopsWithDemand,
    busTracking: ctx.busTracking,
    passengerLoading: ctx.passengerLoading,
    passengerActionLoading: ctx.passengerActionLoading,
    passengerError: ctx.passengerError,
    isPassengerApiActive: ctx.isPassengerApiActive,
    clearPassengerError: ctx.clearPassengerError,
    refreshPassengerPortal: ctx.refreshPassengerPortal,
    notifications: ctx.notifications,
    unreadCount: ctx.unreadCount,
    arrivalReminders: ctx.arrivalReminders,
    setArrivalReminders: ctx.setArrivalReminders,
    updateDefaultStop: ctx.updateDefaultStop,
    confirmPickup: ctx.confirmPickup,
    cancelCheckin: ctx.cancelCheckin,
    markNotificationRead: ctx.markNotificationRead,
    markAllNotificationsRead: ctx.markAllNotificationsRead,
    loginMockStudent: ctx.loginMockStudent,
    loginMockLecturer: ctx.loginMockLecturer,
    logoutMockStudent: ctx.logoutMockStudent,
  };
}
