import { useState, useEffect } from "react";

interface HslPoint { h: number; s: number; l: number }

const KEYFRAMES: Array<{ hour: number; bg: HslPoint }> = [
  { hour:  0, bg: { h: 28, s: 22, l: 90 } },
  { hour:  5, bg: { h: 36, s: 26, l: 95 } },
  { hour:  8, bg: { h: 42, s: 28, l: 97 } },
  { hour: 12, bg: { h: 40, s: 30, l: 96 } },
  { hour: 17, bg: { h: 35, s: 36, l: 94 } },
  { hour: 20, bg: { h: 30, s: 34, l: 91 } },
  { hour: 24, bg: { h: 28, s: 22, l: 90 } },
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function computeBg(): HslPoint {
  const now = new Date();
  const hour = now.getHours() + now.getMinutes() / 60;

  let from = KEYFRAMES[0];
  let to = KEYFRAMES[KEYFRAMES.length - 1];

  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (hour >= KEYFRAMES[i].hour && hour < KEYFRAMES[i + 1].hour) {
      from = KEYFRAMES[i];
      to = KEYFRAMES[i + 1];
      break;
    }
  }

  const t = (hour - from.hour) / (to.hour - from.hour);

  return {
    h: lerp(from.bg.h, to.bg.h, t),
    s: lerp(from.bg.s, to.bg.s, t),
    l: lerp(from.bg.l, to.bg.l, t),
  };
}

export function useTimeOfDay() {
  const [bg, setBg] = useState<HslPoint>(computeBg);

  useEffect(() => {
    const interval = setInterval(() => setBg(computeBg()), 60_000);
    return () => clearInterval(interval);
  }, []);

  return {
    style: {
      "--background": `${bg.h.toFixed(1)} ${bg.s.toFixed(1)}% ${bg.l.toFixed(1)}%`,
    } as React.CSSProperties,
  };
}
