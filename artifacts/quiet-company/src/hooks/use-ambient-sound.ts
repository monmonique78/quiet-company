import { useRef, useEffect, useCallback } from "react";

export type SoundType = "none" | "hum" | "notes";

function buildHum(ctx: AudioContext): { node: AudioNode; stop: () => void } {
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  filter.Q.value = 0.5;
  filter.connect(masterGain);

  const oscs: OscillatorNode[] = [];
  const freqs = [110, 110.6, 111.3, 165, 220.4];
  const gains = [0.10, 0.08, 0.08, 0.04, 0.03];

  freqs.forEach((f, i) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = gains[i];
    osc.connect(g);
    g.connect(filter);
    osc.start();
    oscs.push(osc);
  });

  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.04;
  lfo.connect(lfoGain);
  lfoGain.connect(masterGain.gain);
  lfo.start();

  masterGain.gain.linearRampToValueAtTime(0.30, ctx.currentTime + 4);

  return {
    node: masterGain,
    stop: () => {
      masterGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 2);
      setTimeout(() => {
        oscs.forEach(o => { try { o.stop(); } catch (_) {} });
        try { lfo.stop(); } catch (_) {}
      }, 2100);
    },
  };
}

function buildNotes(ctx: AudioContext): { node: AudioNode; stop: () => void } {
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0;
  masterGain.gain.linearRampToValueAtTime(1, ctx.currentTime + 2);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 550;
  filter.Q.value = 0.3;
  filter.connect(masterGain);

  const reverb = ctx.createDelay(2);
  reverb.delayTime.value = 0.4;
  const reverbGain = ctx.createGain();
  reverbGain.gain.value = 0.18;
  filter.connect(reverb);
  reverb.connect(reverbGain);
  reverbGain.connect(masterGain);

  const pentatonic = [
    130.81, 146.83, 164.81, 196.00, 220.00,
    261.63, 293.66, 329.63, 392.00, 440.00,
  ];

  let active = true;
  let scheduledUntil = ctx.currentTime + 0.1;

  function scheduleNote() {
    if (!active) return;
    const note = pentatonic[Math.floor(Math.random() * pentatonic.length)];
    const t = scheduledUntil;
    const dur = 1.8 + Math.random() * 1.2;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = note;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.09, t + 0.06);
    env.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(env);
    env.connect(filter);
    osc.start(t);
    osc.stop(t + dur + 0.05);

    const gap = 2.5 + Math.random() * 4;
    scheduledUntil = t + gap;
    const msUntilNext = Math.max(0, (scheduledUntil - ctx.currentTime - 0.5) * 1000);
    setTimeout(() => { if (active) scheduleNote(); }, msUntilNext);
  }

  scheduleNote();

  return {
    node: masterGain,
    stop: () => {
      active = false;
      masterGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 2);
    },
  };
}

export function useAmbientSound() {
  const ctxRef = useRef<AudioContext | null>(null);
  const activeRef = useRef<{ stop: () => void } | null>(null);
  const currentRef = useRef<SoundType>("none");

  const stop = useCallback(() => {
    if (activeRef.current) {
      activeRef.current.stop();
      activeRef.current = null;
    }
  }, []);

  const play = useCallback((type: SoundType) => {
    if (type === currentRef.current) return;
    currentRef.current = type;
    stop();
    if (type === "none") return;

    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
    }
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") ctx.resume();

    const built = type === "hum" ? buildHum(ctx) : buildNotes(ctx);
    built.node.connect(ctx.destination);
    activeRef.current = built;
  }, [stop]);

  useEffect(() => {
    return () => {
      stop();
      ctxRef.current?.close();
    };
  }, [stop]);

  return { play, stop };
}
