const { getSupabaseAdmin } = require('../config/supabase');
const { shouldUseDemoDataStore } = require('./demoDataStore');

const BUS_2_DIRECTION =
  'PES College of Engineering → Park / Court Stop → KSRTC Bus Stand';

/**
 * Evaluates unmet waiting demand for Bus 2 (D2) without ever auto-starting Bus 2.
 * Deduplicates notifications for the same unresolved demand.
 */
async function evaluateUnmetDemandForStandbyBus({ userId = null, supabaseAdmin = null } = {}) {
  if (shouldUseDemoDataStore(userId)) {
    return { notified: false, reason: 'demo-mode' };
  }

  const supabase = supabaseAdmin || getSupabaseAdmin();

  const [{ data: waitingRows }, { data: buses }, { data: activeTrips }] = await Promise.all([
    supabase
      .from('pickup_requests')
      .select('id, today_pickup_stop')
      .eq('status', 'waiting'),
    supabase
      .from('buses')
      .select('id, bus_number, status, driver_id')
      .in('bus_number', ['BUS-104', 'BUS-112']),
    supabase
      .from('trips')
      .select('id, bus_id, driver_id, status, is_full')
      .eq('status', 'active'),
  ]);

  const waiting = waitingRows || [];
  if (waiting.length === 0) {
    return { notified: false, reason: 'no-unmet-demand', waitingCount: 0 };
  }

  const bus1 = (buses || []).find((b) => b.bus_number === 'BUS-104');
  const bus2 = (buses || []).find((b) => b.bus_number === 'BUS-112');
  if (!bus2 || bus2.status !== 'available') {
    return { notified: false, reason: 'bus2-unavailable', waitingCount: waiting.length };
  }

  const bus2Active = (activeTrips || []).find((t) => t.bus_id === bus2.id);
  if (bus2Active) {
    return { notified: false, reason: 'bus2-already-active', waitingCount: waiting.length };
  }

  const bus1Active = bus1 ? (activeTrips || []).find((t) => t.bus_id === bus1.id) : null;
  const bus1CannotServe =
    !bus1 || bus1.status !== 'available' || Boolean(bus1Active) || Boolean(bus1Active?.is_full);

  if (!bus1CannotServe) {
    return { notified: false, reason: 'bus1-available', waitingCount: waiting.length };
  }

  // Deduplicate: check if an unresolved [D2-DISPATCH:BUS-112] message was already sent recently
  const tenMinsAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { data: recentMsgs } = await supabase
    .from('status_messages')
    .select('id, message')
    .eq('target_role', 'driver')
    .gte('created_at', tenMinsAgo)
    .ilike('message', '%[D2-DISPATCH:BUS-112]%')
    .limit(1);

  if (recentMsgs && recentMsgs.length > 0) {
    return { notified: false, reason: 'duplicate-suppressed', waitingCount: waiting.length };
  }

  const countsByStop = waiting.reduce((acc, row) => {
    const label =
      row.today_pickup_stop === 'Bus Stand'
        ? 'KSRTC Bus Stand'
        : row.today_pickup_stop === 'Court Stop'
          ? 'Park / Court Stop'
          : row.today_pickup_stop;
    acc[label] = (acc[label] || 0) + 1;
    return acc;
  }, {});

  const breakdown = Object.entries(countsByStop)
    .map(([stop, count]) => `${stop}: ${count}`)
    .join(', ');
  const bus1State = bus1Active?.is_full
    ? 'Full'
    : bus1Active
      ? 'Active on route'
      : 'Unavailable';

  const message = `[D2-DISPATCH:BUS-112] Unmet demand (${waiting.length} waiting — ${breakdown}). BUS-104 is ${bus1State}. Suggested direction: ${BUS_2_DIRECTION}. Tap Start Trip when ready.`;

  const { data: inserted, error } = await supabase
    .from('status_messages')
    .insert({
      target_role: 'driver',
      level: 'warning',
      message,
    })
    .select('*')
    .single();

  if (error) {
    return { notified: false, reason: error.message };
  }

  return {
    notified: true,
    waitingCount: waiting.length,
    notification: inserted,
  };
}

module.exports = {
  evaluateUnmetDemandForStandbyBus,
};
