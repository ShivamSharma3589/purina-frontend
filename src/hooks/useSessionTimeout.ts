import { useEffect, useState } from 'react';

export function useSessionTimeout(onExpire: () => void) {
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    let expire = 0;
    let warn = 0;
    const reset = () => {
      window.clearTimeout(expire);
      window.clearTimeout(warn);
      setShowBanner(false);
      warn   = window.setTimeout(() => setShowBanner(true), (8 * 60 - 2) * 60_000);
      expire = window.setTimeout(onExpire, 8 * 60 * 60_000);
    };
    const events: Array<keyof WindowEventMap> = ['mousemove', 'keydown', 'click'];
    events.forEach((e) => window.addEventListener(e, reset));
    reset();
    return () => {
      window.clearTimeout(expire);
      window.clearTimeout(warn);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [onExpire]);

  return { showBanner };
}
