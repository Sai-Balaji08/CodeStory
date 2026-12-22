const SW_SYNC_TAG = 'storycode-progress-sync';

interface SyncCapableRegistration extends ServiceWorkerRegistration {
  sync?: {
    register: (tag: string) => Promise<void>;
  };
}

export function registerServiceWorker(onSyncRequested: () => void): () => void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return () => {};
  }

  const handleMessage = (event: MessageEvent) => {
    const data = event.data;
    if (data && typeof data === 'object' && data.type === 'PROCESS_OFFLINE_QUEUE') {
      onSyncRequested();
    }
  };

  navigator.serviceWorker.addEventListener('message', handleMessage);

  const register = () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((registration) => {
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              installing.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      })
      .catch((err) => {
        console.warn('Service worker registration skipped:', err);
      });
  };

  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }

  return () => {
    navigator.serviceWorker.removeEventListener('message', handleMessage);
  };
}

export async function requestBackgroundSync(): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  try {
    const registration = (await navigator.serviceWorker.ready) as SyncCapableRegistration;
    if (registration.sync) {
      await registration.sync.register(SW_SYNC_TAG);
    }
  } catch {
    // Background Sync API unavailable or blocked; window 'online' listener handles flushing.
  }
}
