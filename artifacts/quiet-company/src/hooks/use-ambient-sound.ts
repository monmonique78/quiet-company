import { useRef, useEffect, useCallback } from "react";

export type SoundType = "none" | "rain" | "fire";

function buildRain(ctx: AudioContext): { node: AudioNode; stop: () => void } {
  const bufferSize = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 450;
  lowpass.Q.value = 0.4;

  const highpass = ctx.createBiquadFilter();
  highpass.type = "highpass";
  highpass.frequency.value = 100;

  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 2);

  source.connect(lowpass);
  lowpass.connect(highpass);
  highpass.connect(gain);
  source.start();

  return {
    node: gain,
    stop: () => {
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
      setTimeout(() => {
        try { source.stop(); } catch (_) {}
      }, 1600);
    },
  };
}

function buildFire(ctx: AudioContext): { node: AudioNode; stop: () => void } {
  const bufferSize = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + white * 0.5362) * 0.11;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 280;
  filter.Q.value = 1.2;

  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.value = 0.4;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.08;

  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(0.38, ctx.currentTime + 2.5);

  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);

  source.connect(filter);
  filter.connect(gain);
  lfo.start();
  source.start();

  return {
    node: gain,
    stop: () => {
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
      setTimeout(() => {
        try { source.stop(); } catch (_) {}
        try { lfo.stop(); } catch (_) {}
      }, 1600);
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

    const built = type === "rain" ? buildRain(ctx) : buildFire(ctx);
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
