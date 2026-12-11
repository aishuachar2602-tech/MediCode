// Multi-tab real-time synchronization helper
let channel: BroadcastChannel | null = null;

try {
  if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    channel = new BroadcastChannel('medicode_live_sync');
  }
} catch (e) {
  console.warn('BroadcastChannel not supported:', e);
}

export type SyncEventType =
  | 'REPORTS_CHANGED'
  | 'QUERIES_CHANGED'
  | 'CODING_CHANGED'
  | 'USERS_CHANGED';

export const notifySync = (event: SyncEventType) => {
  const payload = { type: event, timestamp: Date.now() + Math.random() };
  try {
    channel?.postMessage(payload);
  } catch (e) {
    console.warn('Failed to broadcast sync event:', e);
  }

  // Cross-tab fallback via localStorage storage event
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem('medicode_live_sync_trigger', JSON.stringify(payload));
    }
  } catch (_) {}
};

export const subscribeSync = (callback: (event: SyncEventType) => void) => {
  let lastEventTime = 0;
  let lastEventType: SyncEventType | null = null;

  const handleEvent = (type: SyncEventType) => {
    const now = Date.now();
    // Debounce duplicate triggers within 60ms
    if (type === lastEventType && now - lastEventTime < 60) {
      return;
    }
    lastEventType = type;
    lastEventTime = now;
    callback(type);
  };

  const channelHandler = (msg: MessageEvent) => {
    if (msg.data?.type) {
      handleEvent(msg.data.type as SyncEventType);
    }
  };

  if (channel) {
    channel.addEventListener('message', channelHandler);
  }

  const storageHandler = (e: StorageEvent) => {
    if (e.key === 'medicode_live_sync_trigger' && e.newValue) {
      try {
        const data = JSON.parse(e.newValue);
        if (data?.type) {
          handleEvent(data.type as SyncEventType);
        }
      } catch (_) {}
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', storageHandler);
  }

  return () => {
    if (channel) {
      channel.removeEventListener('message', channelHandler);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', storageHandler);
    }
  };
};
