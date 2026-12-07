const { EventEmitter } = require('node:events');

const realtimeEmitter = new EventEmitter();
realtimeEmitter.setMaxListeners(100);

function emitRealtimeEvent(type, payload = {}) {
  const event = {
    id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    payload,
    timestamp: new Date().toISOString(),
  };
  realtimeEmitter.emit('event', event);
  return event;
}

function subscribeRealtime(listener) {
  realtimeEmitter.on('event', listener);
  return () => {
    realtimeEmitter.off('event', listener);
  };
}

module.exports = {
  emitRealtimeEvent,
  subscribeRealtime,
};
