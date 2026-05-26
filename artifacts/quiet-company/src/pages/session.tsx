import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useLocation } from "wouter";
import { useLanguage } from "@/lib/language-context";
import { useAmbientSound, type SoundType } from "@/hooks/use-ambient-sound";
import {
  useGetSession,
  getGetSessionQueryKey,
  useEndSession,
  useSendWave,
  useGetActiveStats,
  getGetActiveStatsQueryKey,
  useJoinWaitlist,
  useSendHeartbeat,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

const MOOD_EMOJI: Record<string, string> = {
  calm: "🕯️", sad: "🌧️", okay: "☕", tired: "🌙",
};

export default function SessionPage() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const { t, language } = useLanguage();
  const sessionId = params.id as string;
  const queryClient = useQueryClient();

  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [endMessage, setEndMessage] = useState("");
  const [sessionEmail, setSessionEmail] = useState("");
  const [activeSound, setActiveSound] = useState<SoundType>("none");

  const [glowVisible, setGlowVisible] = useState(false);
  const [glowOpacity, setGlowOpacity] = useState(0);
  const glowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [flamePulsing, setFlamePulsing] = useState(false);
  const [waveCooldown, setWaveCooldown] = useState(false);

  const [noteVisible, setNoteVisible] = useState(false);
  const [sleepDim, setSleepDim] = useState(false);
  const sleepSoundStarted = useRef(false);
  const wakeLockRef = useRef<any>(null);

  const lastWaveReceivedRef = useRef<string | null>(null);
  const endedTriggeredRef = useRef(false);

  const { play, isSuspended, resumeAudio } = useAmbientSound();
  const sendWave = useSendWave();
  const endSession = useEndSession();
  const joinWaitlist = useJoinWaitlist();
  const sendHeartbeat = useSendHeartbeat();

  const { data: session } = useGetSession(sessionId, {
    query: {
      queryKey: getGetSessionQueryKey(sessionId),
      enabled: !!sessionId,
      refetchInterval: (query) => {
        const data = query.state.data;
        if (!data) return 2000;
        if (data.status === "waiting" || data.status === "active") return 2000;
        return false;
      },
    },
  });

  const { data: activeStats } = useGetActiveStats({
    query: {
      queryKey: getGetActiveStatsQueryKey(),
      refetchInterval: 15000,
      enabled: session?.status === "active",
    },
  });

  const activityCount = activeStats?.byActivity.find(b => b.activity === session?.activity)?.count ?? 0;

  // Warm glow when wave received
  const triggerGlow = useCallback(() => {
    if (glowTimerRef.current) clearTimeout(glowTimerRef.current);
    setGlowVisible(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setGlowOpacity(1));
    });
    glowTimerRef.current = setTimeout(() => {
      setGlowOpacity(0);
      glowTimerRef.current = setTimeout(() => setGlowVisible(false), 1800);
    }, 1600);
  }, []);

  useEffect(() => {
    if (!session?.waveReceivedAt) return;
    if (session.waveReceivedAt !== lastWaveReceivedRef.current) {
      lastWaveReceivedRef.current = session.waveReceivedAt;
      triggerGlow();
    }
  }, [session?.waveReceivedAt, triggerGlow]);

  useEffect(() => () => {
    if (glowTimerRef.current) clearTimeout(glowTimerRef.current);
  }, []);

  // Heartbeat — keep session alive in matching pool
  useEffect(() => {
    if (!sessionId || !session || session.status === "ended") return undefined;
    sendHeartbeat.mutate({ id: sessionId });
    const interval = setInterval(() => {
      sendHeartbeat.mutate({ id: sessionId });
    }, 30000);
    return () => clearInterval(interval);
  }, [sessionId, session?.status]);

  // Countdown timer
  useEffect(() => {
    if (!session) return;
    if (session.status === "active" && session.startedAt && session.durationMinutes > 0) {
      const durationMs = session.durationMinutes * 60 * 1000;
      const startedTime = new Date(session.startedAt).getTime();
      const endTime = startedTime + durationMs;

      const interval = setInterval(() => {
        const now = Date.now();
        const remaining = Math.max(0, endTime - now);
        setTimeLeft(remaining);
        if (remaining <= 0) clearInterval(interval);
      }, 1000);

      return () => clearInterval(interval);
    }
    return undefined;
  }, [session?.status, session?.startedAt, session?.durationMinutes]);

  // Sleeping: dim screen + auto-start sound
  useEffect(() => {
    if (session?.activity === "sleeping" && session.status === "active") {
      const timer = setTimeout(() => setSleepDim(true), 500);
      if (!sleepSoundStarted.current) {
        sleepSoundStarted.current = true;
        setActiveSound("notes");
        play("notes", 0.18);
      }
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [session?.activity, session?.status, play]);

  // Wake lock
  useEffect(() => {
    if (session?.status !== "active") return;
    const acquire = async () => {
      if (!("wakeLock" in navigator)) return;
      try {
        wakeLockRef.current = await (navigator as any).wakeLock.request("screen");
      } catch (_) {}
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") acquire();
    };
    acquire();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      wakeLockRef.current?.release?.();
      wakeLockRef.current = null;
    };
  }, [session?.status]);

  // "Last moment" breathing screen before note appears
  const isEnded = session?.status === "ended" || (timeLeft !== null && timeLeft <= 0);

  useEffect(() => {
    if (isEnded && !endedTriggeredRef.current) {
      endedTriggeredRef.current = true;
      const timer = setTimeout(() => setNoteVisible(true), 3500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isEnded]);

  const handleSound = (type: SoundType) => {
    setActiveSound(type);
    play(type);
  };

  const handleWave = useCallback(() => {
    if (waveCooldown || !session?.companion) return;
    setWaveCooldown(true);
    setFlamePulsing(true);
    setTimeout(() => setFlamePulsing(false), 1200);
    setTimeout(() => setWaveCooldown(false), 8000);
    sendWave.mutate(
      { id: sessionId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetSessionQueryKey(sessionId) });
        },
      }
    );
  }, [waveCooldown, session?.companion, sessionId, sendWave, queryClient]);

  const handleEndSession = () => {
    if (sessionEmail.trim()) {
      joinWaitlist.mutate({ data: { email: sessionEmail.trim(), language: language as any } });
    }
    endSession.mutate(
      { id: sessionId, data: { message: endMessage || null } },
      { onSuccess: () => setLocation(`/done/${sessionId}`) }
    );
  };

  if (!session) {
    return (
      <div className="h-screen w-full flex items-center justify-center text-muted-foreground animate-pulse">
        ...
      </div>
    );
  }

  const isWaiting = session.status === "waiting";
  const isSleeping = session.activity === "sleeping";
  const isCantSleep = session.activity === "cant_sleep";

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const h = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (h > 0) return `${h}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // END SCREEN — "last moment" + note
  if (isEnded) {
    return (
      <main className="w-full max-w-lg px-6 mx-auto flex flex-col items-center justify-center min-h-screen animate-in fade-in duration-1500">

        {/* Breathing moment — always visible */}
        <div className="text-center mb-14 space-y-2">
          <p className="font-serif text-3xl md:text-4xl text-foreground/70 leading-snug">
            {isSleeping ? t("morning_message") : t("you_were_here")}
          </p>
        </div>

        {/* Note section — fades in after 3.5s */}
        <div
          className="w-full space-y-5 text-center"
          style={{
            opacity: noteVisible ? 1 : 0,
            transform: noteVisible ? "translateY(0)" : "translateY(12px)",
            transition: "opacity 2s ease, transform 2s ease",
            pointerEvents: noteVisible ? "auto" : "none",
          }}
        >
          <p className="text-sm text-muted-foreground/50">{t("leave_note")}</p>
          <Textarea
            value={endMessage}
            onChange={(e) => setEndMessage(e.target.value.slice(0, 100))}
            placeholder="..."
            className="resize-none border-border/50 bg-card rounded-2xl p-4 text-center focus-visible:ring-primary/20 min-h-[100px]"
          />
          <div className="text-xs text-muted-foreground/30 text-right">{endMessage.length}/100</div>

          <p className="text-xs text-muted-foreground/30 pt-2 font-light italic">{t("leave_email_hint")}</p>
          <Input
            type="email"
            placeholder="email"
            value={sessionEmail}
            onChange={(e) => setSessionEmail(e.target.value)}
            className="max-w-xs mx-auto rounded-full bg-card border-border/40 text-center text-sm focus-visible:ring-primary/20 placeholder:text-muted-foreground/25"
          />

          <div className="pt-2">
            <Button
              onClick={handleEndSession}
              disabled={endSession.isPending}
              className="w-full rounded-full py-6 text-lg font-serif bg-foreground text-background hover:bg-foreground/90 transition-all duration-500"
            >
              {endSession.isPending ? "..." : t("close_quietly")}
            </Button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="w-full max-w-2xl px-6 mx-auto flex flex-col items-center justify-center min-h-screen relative">

      {/* Sleeping dim overlay */}
      {isSleeping && (
        <div
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            background: "hsl(240 15% 6%)",
            opacity: sleepDim ? 0.80 : 0,
            transition: "opacity 90s ease-in",
          }}
        />
      )}

      {/* Warm glow overlay when wave received */}
      {glowVisible && (
        <div
          className="fixed inset-0 pointer-events-none z-10"
          style={{
            background: "radial-gradient(ellipse at center, hsl(25 55% 65% / 0.28) 0%, hsl(35 50% 70% / 0.12) 45%, transparent 72%)",
            opacity: glowOpacity,
            transition: glowOpacity === 1 ? "opacity 0.5s ease-out" : "opacity 1.8s ease-in",
          }}
        />
      )}

      {/* Audio resume hint */}
      {isSuspended && activeSound !== "none" && (
        <button
          onClick={resumeAudio}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 text-xs text-muted-foreground/40 hover:text-muted-foreground/70 transition-colors animate-pulse"
        >
          {t("resume_sound")}
        </button>
      )}

      {/* WAITING STATE — empty room fallback */}
      {isWaiting ? (
        <div className="text-center space-y-10 animate-in fade-in duration-1000 relative z-1">
          <div className="w-24 h-24 mx-auto rounded-full bg-primary/8 flex items-center justify-center">
            <div className="w-10 h-10 rounded-full bg-primary/15 animate-pulse" />
          </div>
          <div className="space-y-4">
            {isCantSleep ? (
              <>
                <p className="font-serif text-xl text-foreground/60">{t("cant_sleep_waiting")}</p>
                <p className="text-sm text-muted-foreground/45 max-w-xs mx-auto leading-relaxed font-light">
                  {t("room_quiet_body")}
                </p>
              </>
            ) : (
              <>
                <p className="font-serif text-xl text-foreground/60">{t("room_quiet_now")}</p>
                <p className="text-sm text-muted-foreground/45 max-w-xs mx-auto leading-relaxed font-light">
                  {t("room_quiet_body")}
                </p>
              </>
            )}
          </div>
          <Button
            variant="outline"
            onClick={() => setLocation("/")}
            className="rounded-full px-8 py-3 text-sm font-serif border-border/40 text-muted-foreground/60 hover:text-foreground transition-colors duration-500"
          >
            {t("try_again")}
          </Button>
        </div>
      ) : (
        <div className="text-center space-y-10 animate-in fade-in zoom-in-95 duration-1000 relative z-1 w-full pb-20">

          {/* Main presence — dominant */}
          <div className="space-y-3">
            <p className="font-serif text-2xl md:text-3xl text-primary/90">
              {isCantSleep ? t("cant_sleep_companion") : t("someone_is_here")}
            </p>
            <p className="text-muted-foreground text-base font-light">
              {t("companion_is")}{" "}
              <span className="text-foreground/70 font-medium italic">
                {session.companion?.name ?? t("a_stranger")}
              </span>
              {session.companion?.mood && (
                <span className="ml-2 opacity-60" title={session.companion.mood}>
                  {MOOD_EMOJI[session.companion.mood] ?? ""}
                </span>
              )}
            </p>
            <p className="text-muted-foreground/50 text-sm flex items-center justify-center gap-3">
              <span>{t(session.activity as any)}</span>
              <span className="w-1 h-1 rounded-full bg-border" />
              <span>{session.companion?.activity ? t(session.companion.activity as any) : "..."}</span>
            </p>
            {(session.sessionsTogether ?? 0) > 1 && (
              <p className="font-serif italic text-[11px] text-muted-foreground/25 mt-2 animate-in fade-in duration-[3000ms]">
                {t("been_here_before")}
              </p>
            )}
          </div>

          {/* Flame presence button — large and obvious */}
          {session.companion && (
            <div className="flex justify-center py-4">
              <div className="relative flex items-center justify-center">
                {/* Bloom */}
                <div
                  className="absolute rounded-full transition-all duration-700 pointer-events-none"
                  style={{
                    width: "120px",
                    height: "120px",
                    background: "radial-gradient(circle, hsl(25 70% 60% / 0.35), transparent 70%)",
                    opacity: flamePulsing ? 1 : 0,
                    transform: flamePulsing ? "scale(1.8)" : "scale(1)",
                    transition: "opacity 0.4s ease, transform 0.7s ease",
                  }}
                />
                <button
                  data-testid="button-wave"
                  onClick={handleWave}
                  disabled={waveCooldown}
                  aria-label="Send a quiet presence signal"
                  className={`relative flex items-center justify-center w-20 h-20 rounded-full transition-all duration-500
                    ${waveCooldown
                      ? "opacity-20 cursor-default"
                      : "opacity-65 hover:opacity-95 hover:scale-110 active:scale-95"
                    }
                    ${flamePulsing ? "scale-110" : ""}
                  `}
                  style={{ WebkitTapHighlightColor: "transparent" }}
                >
                  <Flame
                    size={38}
                    strokeWidth={1.0}
                    className={`transition-all duration-700 ${
                      flamePulsing
                        ? "text-primary"
                        : "text-primary/55"
                    }`}
                    style={{
                      filter: flamePulsing
                        ? "drop-shadow(0 0 16px hsl(25 65% 58%)) drop-shadow(0 0 32px hsl(25 65% 58% / 0.6))"
                        : undefined,
                      transition: "all 0.7s ease",
                    }}
                  />
                </button>
              </div>
            </div>
          )}

          {/* Community counter */}
          {activityCount > 1 && (
            <p className="text-xs text-muted-foreground/25 animate-in fade-in duration-[2000ms]">
              {activityCount} {t("people_are")} {t(session.activity as any)} {t("right_now")}
            </p>
          )}

          {session.meetSuggested && (
            <p className="text-xs text-muted-foreground/35 font-serif italic max-w-xs mx-auto animate-in fade-in duration-[2000ms]">
              {t("meet_suggested")}
            </p>
          )}

          {/* Sound controls */}
          <div className="flex flex-col items-center gap-2 animate-in fade-in duration-[2000ms]">
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground/25">
              {t("sound_label")}
            </span>
            <div className="flex items-center gap-5">
              {(["none", "hum", "notes"] as SoundType[]).map((type) => (
                <button
                  key={type}
                  data-testid={`sound-${type}`}
                  onClick={() => handleSound(type)}
                  className={`text-xs transition-all duration-500 ${
                    activeSound === type
                      ? "text-foreground/60 underline underline-offset-4 decoration-primary/40"
                      : "text-muted-foreground/25 hover:text-muted-foreground/50"
                  }`}
                >
                  {t(type === "none" ? "sound_off" : type === "hum" ? "sound_hum" : "sound_notes")}
                </button>
              ))}
            </div>
          </div>

          {/* Timer — bottom whisper */}
          {isCantSleep ? (
            <p className="font-serif italic text-xs text-muted-foreground/25 mt-4 animate-in fade-in duration-[3000ms]">
              {t("stay_as_long")}
            </p>
          ) : (timeLeft !== null && session.durationMinutes > 0 && (
            <div className="font-mono text-sm text-muted-foreground/20 tracking-widest mt-4">
              {formatTime(timeLeft)}
            </div>
          ))}

        </div>
      )}
    </main>
  );
}
