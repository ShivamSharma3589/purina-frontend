import { useEffect, useMemo, useRef } from 'react';
import { useAccessibleSignals } from '../../hooks/useSignals';
import { platformColor } from '../../lib/format';

interface TickerRow {
  keyword: string;
  platform: string;
  delta: number;
}

export default function SignalTicker() {
  const { signals } = useAccessibleSignals();
  const trackRef  = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);

  // Top rising signals — sort by delta desc, cap at 20 for a compact loop.
  const items = useMemo<TickerRow[]>(() => {
    return signals
      .filter((s) => s.momentum === 'rising' && typeof s.delta === 'number' && s.keyword)
      .sort((a, b) => (b.delta ?? 0) - (a.delta ?? 0))
      .slice(0, 20)
      .map((s) => ({
        keyword:  s.keyword as string,
        platform: (s.platform as string) ?? '',
        delta:    Number(s.delta ?? 0),
      }));
  }, [signals]);

  // Marquee: duplicate content, measure the width of one copy, translate on
  // rAF, and reset seamlessly when the offset exceeds the copy width.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || items.length === 0) return;

    let raf = 0;
    let pos = 0;
    let last = 0;
    let singleW = track.scrollWidth / 2;
    const SPEED = 30; // px / second

    // Recompute width after layout stabilises.
    const measure = () => {
      singleW = track.scrollWidth / 2;
    };
    const rAF1 = requestAnimationFrame(measure);

    const step = (time: number) => {
      if (last && !pausedRef.current && singleW > 0) {
        const dt = Math.min(time - last, 100);
        pos += SPEED * (dt / 1000);
        if (pos >= singleW) pos -= singleW;
        track.style.transform = `translateX(-${pos}px)`;
      }
      last = time;
      raf  = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);

    const onEnter = () => { pausedRef.current = true; };
    const onLeave = () => { pausedRef.current = false; };
    track.addEventListener('mouseenter', onEnter);
    track.addEventListener('mouseleave', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(rAF1);
      track.removeEventListener('mouseenter', onEnter);
      track.removeEventListener('mouseleave', onLeave);
      track.style.transform = 'translateX(0)';
    };
  }, [items]);

  return (
    <div id="signal-ticker">
      <div className="ticker-badge">&#9679; LIVE SIGNALS</div>
      <div className="ticker-viewport">
        <div className="ticker-track" id="ticker-track" ref={trackRef}>
          {items.length === 0
            ? null
            : [...items, ...items].map((it, i) => {
                const sign = it.delta >= 0 ? '+' : '';
                const dColor = it.delta >= 0 ? '#10B981' : '#EF4444';
                return (
                  <div className="ticker-item" key={`${it.keyword}-${i}`}>
                    <span className="ti-keyword">{it.keyword}</span>
                    {it.platform && (
                      <span
                        className="ti-platform"
                        style={{ background: platformColor(it.platform) }}
                      >
                        {it.platform}
                      </span>
                    )}
                    <span className="ti-delta" style={{ color: dColor }}>
                      {sign}
                      {it.delta.toFixed(1)}%
                    </span>
                  </div>
                );
              })}
        </div>
      </div>
    </div>
  );
}
