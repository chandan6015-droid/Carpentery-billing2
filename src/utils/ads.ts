export const DEFAULT_ADMOB_BANNER_ID = 'ca-app-pub-7247955699524845/1072832411';

interface CapacitorAdMobPlugin {
  initialize: (options?: {
    requestTrackingAuthorization?: boolean;
    initializeForTesting?: boolean;
  }) => Promise<void>;
  showBanner: (options: {
    adId: string;
    adSize?: string;
    position?: string;
    margin?: number;
    isTesting?: boolean;
  }) => Promise<void>;
  hideBanner?: () => Promise<void>;
  removeBanner?: () => Promise<void>;
}

interface CapacitorBridge {
  isNativePlatform?: () => boolean;
  Plugins?: {
    AdMob?: CapacitorAdMobPlugin;
  };
}

interface AndroidWebViewAdsBridge {
  showBanner?: (adUnitId: string) => void;
  hideBanner?: () => void;
}

declare global {
  interface Window {
    Capacitor?: CapacitorBridge;
    AndroidAds?: AndroidWebViewAdsBridge;
    adsbygoogle?: unknown[];
  }
}

export function getAdConfig() {
  const env = import.meta.env;
  const admobBannerId = (env.VITE_ADMOB_BANNER_ID || DEFAULT_ADMOB_BANNER_ID).trim();
  const admobTestMode = env.VITE_ADMOB_TEST_MODE === 'true';
  const adsenseClientId = (env.VITE_ADSENSE_CLIENT_ID || '').trim();
  const adsenseSlotId = (env.VITE_ADSENSE_SLOT_ID || '').trim();

  return {
    admobBannerId,
    admobTestMode,
    adsenseClientId,
    adsenseSlotId,
    isAdSenseConfigured: Boolean(adsenseClientId && adsenseSlotId),
  };
}

export function isNativeAdMobAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = window.Capacitor;
  const hasCapacitorAdMob = Boolean(cap?.isNativePlatform?.() && cap?.Plugins?.AdMob);
  const hasAndroidBridge = Boolean(window.AndroidAds?.showBanner);
  return hasCapacitorAdMob || hasAndroidBridge;
}

export async function initializeNativeAdMobBanner(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const { admobBannerId, admobTestMode } = getAdConfig();

  const admobPlugin = window.Capacitor?.Plugins?.AdMob;
  if (window.Capacitor?.isNativePlatform?.() && admobPlugin) {
    try {
      await admobPlugin.initialize({
        requestTrackingAuthorization: true,
        initializeForTesting: admobTestMode,
      });
      await admobPlugin.showBanner({
        adId: admobBannerId,
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
        isTesting: admobTestMode,
      });
      return true;
    } catch {
      return false;
    }
  }

  if (window.AndroidAds?.showBanner) {
    try {
      window.AndroidAds.showBanner(admobBannerId);
      return true;
    } catch {
      return false;
    }
  }

  return false;
}

export async function removeNativeAdMobBanner(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await window.Capacitor?.Plugins?.AdMob?.removeBanner?.();
    window.AndroidAds?.hideBanner?.();
  } catch {
    // Ignore cleanup errors
  }
}

let adsenseScriptLoaded = false;

export function ensureAdSenseScript(clientId: string): Promise<void> {
  if (typeof document === 'undefined' || !clientId) return Promise.resolve();
  if (adsenseScriptLoaded) return Promise.resolve();

  const existing = document.querySelector<HTMLScriptElement>(
    'script[data-billcraft-adsense="true"]'
  );
  if (existing) {
    adsenseScriptLoaded = true;
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.dataset.billcraftAdsense = 'true';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
      clientId
    )}`;
    script.onload = () => {
      adsenseScriptLoaded = true;
      resolve();
    };
    script.onerror = () => {
      resolve();
    };
    document.head.appendChild(script);
  });
}
