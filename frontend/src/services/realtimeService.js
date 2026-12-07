import { createClient } from '@supabase/supabase-js';
import { API_CONFIG } from '../config/apiConfig.js';

let cachedSupabaseClient = null;

function getProductionSupabaseClient() {
  if (globalThis.__SMARTRIDE_SUPABASE__) return globalThis.__SMARTRIDE_SUPABASE__;
  if (cachedSupabaseClient) return cachedSupabaseClient;
  const url = import.meta?.env?.VITE_SUPABASE_URL;
  const anonKey = import.meta?.env?.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  cachedSupabaseClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedSupabaseClient;
}

const REALTIME_EVENT_TYPES = [
  'location_updated',
  'demand_updated',
  'trip_updated',
  'dispatch_updated',
];

const SUPABASE_TABLE_EVENT_MAP = {
  bus_locations: 'location_updated',
  trips: 'trip_updated',
  pickup_requests: 'demand_updated',
  status_messages: 'dispatch_updated',
};

/**
 * Subscribes to Express SSE (demo mode) or Supabase Realtime postgres_changes (production)
 * with automatic backoff reconnect, duplicate-event suppression, and clean unsubscribe.
 */
export function subscribeToRealtimeUpdates(
  session,
  {
    onEvent,
    onStatusChange,
    EventSourceImpl = globalThis.EventSource,
    supabaseClient = getProductionSupabaseClient(),
    baseUrl = API_CONFIG.baseUrl,
  } = {},
) {
  let closed = false;
  let reconnectTimer = null;
  let attempt = 0;
  const seenEventIds = new Set();

  const rememberEventId = (id) => {
    if (!id) return true;
    if (seenEventIds.has(id)) return false;
    seenEventIds.add(id);
    if (seenEventIds.size > 200) {
      const first = seenEventIds.values().next().value;
      seenEventIds.delete(first);
    }
    return true;
  };

  if (session?.authMode === 'supabase') {
    if (!supabaseClient || !session?.accessToken) {
      onStatusChange?.('disconnected');
      return { close: () => {} };
    }

    let channel = null;
    const connectSupabase = () => {
      if (closed) return;
      supabaseClient.realtime?.setAuth?.(session.accessToken);
      channel = supabaseClient.channel(`smartride-realtime-${session.user?.id || 'session'}`);

      for (const [table, mappedType] of Object.entries(SUPABASE_TABLE_EVENT_MAP)) {
        channel.on(
          'postgres_changes',
          { event: '*', schema: 'public', table },
          (payload) => {
            const recordId = payload?.new?.id || payload?.new?.bus_id || payload?.old?.id || '';
            const evtId = `${table}-${payload?.commit_timestamp || ''}-${recordId}`;
            if (!rememberEventId(evtId)) return;
            onEvent?.({
              id: evtId,
              type: mappedType,
              table,
              payload: payload?.new || payload?.old || {},
              timestamp: payload?.commit_timestamp || new Date().toISOString(),
            });
          },
        );
      }

      channel.subscribe((status) => {
        if (closed) return;
        if (status === 'SUBSCRIBED') {
          attempt = 0;
          onStatusChange?.('connected');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          onStatusChange?.('reconnecting');
          supabaseClient.removeChannel?.(channel);
          channel = null;
          const delayMs = Math.min(15000, 1500 * 2 ** attempt);
          attempt += 1;
          reconnectTimer = setTimeout(connectSupabase, delayMs);
        }
      });
    };

    connectSupabase();

    return {
      close: () => {
        closed = true;
        if (reconnectTimer) clearTimeout(reconnectTimer);
        if (channel) supabaseClient.removeChannel?.(channel);
        channel = null;
        onStatusChange?.('disconnected');
      },
    };
  }

  if (!EventSourceImpl || !session?.demoUserId) {
    onStatusChange?.('disconnected');
    return { close: () => {} };
  }

  let source = null;

  const connect = () => {
    if (closed) return;
    const streamUrl = `${baseUrl}/realtime/stream?demoUserId=${encodeURIComponent(
      session.demoUserId,
    )}`;

    source = new EventSourceImpl(streamUrl);

    source.addEventListener('connected', () => {
      attempt = 0;
      onStatusChange?.('connected');
    });

    for (const eventType of REALTIME_EVENT_TYPES) {
      source.addEventListener(eventType, (msg) => {
        try {
          const parsed = JSON.parse(msg.data);
          if (!rememberEventId(parsed?.id)) return;
          onEvent?.(parsed);
        } catch {
          // Ignore malformed event payloads
        }
      });
    }

    source.onerror = () => {
      if (closed) return;
      onStatusChange?.('reconnecting');
      source?.close();
      source = null;
      const delayMs = Math.min(15000, 1500 * 2 ** attempt);
      attempt += 1;
      reconnectTimer = setTimeout(connect, delayMs);
    };
  };

  connect();

  return {
    close: () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      source?.close();
      source = null;
      onStatusChange?.('disconnected');
    },
  };
}
