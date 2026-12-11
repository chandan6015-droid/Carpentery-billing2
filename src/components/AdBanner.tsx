import React, { useEffect, useRef } from 'react';
import {
  ensureAdSenseScript,
  getAdConfig,
  initializeNativeAdMobBanner,
  isNativeAdMobAvailable,
  removeNativeAdMobBanner,
} from '../utils/ads';

export const AdBanner: React.FC = () => {
  const adRef = useRef<HTMLModElement | null>(null);
  const config = getAdConfig();
  const nativeAvailable = isNativeAdMobAvailable();

  useEffect(() => {
    if (nativeAvailable) {
      void initializeNativeAdMobBanner();
      return () => {
        void removeNativeAdMobBanner();
      };
    }

    if (!config.isAdSenseConfigured) return;

    let cancelled = false;
    void ensureAdSenseScript(config.adsenseClientId).then(() => {
      if (cancelled || !adRef.current) return;
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
      } catch {
        // Ignore AdSense initialization errors when blocked by browser extensions
      }
    });

    return () => {
      cancelled = true;
    };
  }, [nativeAvailable, config.isAdSenseConfigured, config.adsenseClientId, config.adsenseSlotId]);

  // Native AdMob renders as an OS-level overlay outside DOM; Web renders only when AdSense slot is configured.
  if (nativeAvailable || !config.isAdSenseConfigured) {
    return null;
  }

  return (
    <aside className="no-print w-full pt-2" aria-label="Advertisement">
      <div className="bg-white border border-slate-200 rounded-lg p-2 flex justify-center overflow-hidden">
        <ins
          ref={adRef}
          className="adsbygoogle block w-full min-h-[60px]"
          data-ad-client={config.adsenseClientId}
          data-ad-slot={config.adsenseSlotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
};
