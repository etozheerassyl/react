import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

const PwaContext = createContext(null);

export function PwaProvider({ children }) {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [swStatus, setSwStatus] = useState('registering');
  const [swVersion, setSwVersion] = useState(null);
  const [swCacheSummary, setSwCacheSummary] = useState([]);
  const [updateWaiting, setUpdateWaiting] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia?.('(display-mode: standalone)')?.matches || false
      : false
  );

  const registrationRef = useRef(null);

  const requestSwDiagnostics = useCallback(() => {
    const controller = navigator.serviceWorker?.controller;
    if (!controller) return;
    const channel = new MessageChannel();
    channel.port1.onmessage = (event) => {
      if (event.data?.type === 'SW_STATUS') {
        setSwVersion(event.data.version);
        setSwCacheSummary(event.data.caches || []);
      }
    };
    controller.postMessage({ type: 'GET_STATUS' }, [channel.port2]);
  }, []);

  const probeConnectivity = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      return false;
    }
    try {
      const response = await window.fetch(`version.json?__probe=${Date.now()}`, {
        cache: 'no-store',
      });
      const ok = response.ok;
      setIsOnline(ok);
      return ok;
    } catch {
      setIsOnline(false);
      return false;
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      probeConnectivity();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };
    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayChange = (e) => setIsStandalone(e.matches);
    mediaQuery?.addEventListener?.('change', handleDisplayChange);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery?.removeEventListener?.('change', handleDisplayChange);
    };
  }, [probeConnectivity]);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) {
      setSwStatus('unsupported');
      return undefined;
    }

    let isMounted = true;

    async function registerWorker() {
      try {
        const reg = await navigator.serviceWorker.register('sw.js', { scope: './' });
        if (!isMounted) return;
        registrationRef.current = reg;
        setSwStatus(reg.active ? 'active' : 'installing');

        if (reg.waiting) {
          setUpdateWaiting(true);
        }

        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              setUpdateWaiting(true);
            } else if (installing.state === 'activated') {
              setSwStatus('active');
              requestSwDiagnostics();
            }
          });
        });

        navigator.serviceWorker.ready.then(() => {
          if (!isMounted) return;
          setSwStatus('active');
          requestSwDiagnostics();
        });
      } catch {
        if (isMounted) setSwStatus('error');
      }
    }

    const onSwMessage = (event) => {
      if (event.data?.type === 'SW_ACTIVATED') {
        setSwStatus('active');
        setSwVersion(event.data.version);
        setUpdateWaiting(false);
        requestSwDiagnostics();
      }
    };

    navigator.serviceWorker.addEventListener('message', onSwMessage);
    registerWorker();

    return () => {
      isMounted = false;
      navigator.serviceWorker.removeEventListener('message', onSwMessage);
    };
  }, [requestSwDiagnostics]);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice?.outcome === 'accepted') {
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  const applyWaitingUpdate = useCallback(() => {
    const waiting = registrationRef.current?.waiting;
    if (!waiting) return;
    waiting.postMessage({ type: 'SKIP_WAITING' });
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => window.location.reload(),
      { once: true }
    );
  }, []);

  const value = useMemo(
    () => ({
      isOnline,
      swStatus,
      swVersion,
      swCacheSummary,
      updateWaiting,
      canInstall: Boolean(deferredPrompt) && !isStandalone,
      isStandalone,
      promptInstall,
      applyWaitingUpdate,
      probeConnectivity,
      refreshSwDiagnostics: requestSwDiagnostics,
    }),
    [
      isOnline,
      swStatus,
      swVersion,
      swCacheSummary,
      updateWaiting,
      deferredPrompt,
      isStandalone,
      promptInstall,
      applyWaitingUpdate,
      probeConnectivity,
      requestSwDiagnostics,
    ]
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function usePwa() {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error('usePwa must be used inside <PwaProvider>.');
  }
  return ctx;
}
