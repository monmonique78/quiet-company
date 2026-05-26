import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { useLanguage } from "@/lib/language-context";
import {
  useCreateSession,
  useGetActiveStats,
  getGetActiveStatsQueryKey,
  useJoinWaitlist,
  useGetPublicNotes,
  getGetPublicNotesQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAmbientSound } from "@/hooks/use-ambient-sound";

const ALL_ACTIVITIES = [
  "reading", "cooking", "watching", "listening", "creating", "existing",
  "gaming", "drawing", "writing", "puzzles", "meditating", "resting",
  "binge_watching", "self_care", "sleeping", "cant_sleep",
] as const;

const DURATIONS: Record<string, number[]> = {
  reading: [5, 10, 15, 30, 60],
  cooking: [5, 10, 15, 30, 60],
  watching: [15, 30, 60],
  listening: [15, 30, 60],
  creating: [15, 30, 60, 120],
  existing: [5, 10, 15, 30, 60],
  gaming: [30, 60, 120, 180],
  drawing: [30, 60, 120],
  writing: [30, 60, 120],
  puzzles: [30, 60, 120],
  meditating: [10, 20, 30],
  resting: [30, 60, 120],
  binge_watching: [60, 120, 180, 240],
  self_care: [30, 60],
  sleeping: [360, 420, 480],
  cant_sleep: [],
};

const MOOD_OPTIONS = [
  { key: "calm", emoji: "🕯️" },
  { key: "sad", emoji: "🌧️" },
  { key: "okay", emoji: "☕" },
  { key: "tired", emoji: "🌙" },
];

function formatDurationLabel(mins: number, hours: string, minutes: string, noTimer: string): string {
  if (mins === 0) return noTimer;
  if (mins % 60 === 0) return `${mins / 60} ${hours}`;
  return `${mins} ${minutes}`;
}

export default function Home() {
  const [, setLocation] = useLocation();
  const { t, language } = useLanguage();
  const { toast } = useToast();

  const isReturning = useRef(!!localStorage.getItem("qc_has_visited"));
  const deviceId = useRef<string>(
    (() => {
      let id = localStorage.getItem("qc_device_id");
      if (!id) { id = crypto.randomUUID(); localStorage.setItem("qc_device_id", id); }
      return id;
    })()
  ).current;

  const [selectedActivity, setSelectedActivity] = useState<string>(() => {
    const saved = localStorage.getItem("qc_last_activity");
    return saved && ALL_ACTIVITIES.includes(saved as any) ? saved : "reading";
  });

  const [selectedDuration, setSelectedDuration] = useState<number>(() => {
    const savedAct = localStorage.getItem("qc_last_activity") || "reading";
    const savedDur = Number(localStorage.getItem("qc_last_duration"));
    const durations = DURATIONS[savedAct] || [];
    if (durations.includes(savedDur)) return savedDur;
    return durations[0] ?? 0;
  });

  const [userName, setUserName] = useState(() => localStorage.getItem("qc_user_name") || "");
  const [selectedMood, setSelectedMood] = useState<string | null>(() => localStorage.getItem("qc_user_mood") || null);
  const [email, setEmail] = useState("");
  const [showGoodNight, setShowGoodNight] = useState(false);
  const [goodNightDark, setGoodNightDark] = useState(false);
  const [goodNightTextVisible, setGoodNightTextVisible] = useState(false);
  const goodNightProceedRef = useRef<(() => void) | null>(null);
  const goodNightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { play } = useAmbientSound();

  useEffect(() => {
    localStorage.setItem("qc_has_visited", "1");
  }, []);

  useEffect(() => {
    localStorage.setItem("qc_user_name", userName);
  }, [userName]);

  useEffect(() => {
    if (selectedMood) localStorage.setItem("qc_user_mood", selectedMood);
    else localStorage.removeItem("qc_user_mood");
  }, [selectedMood]);

  const { data: activeStats } = useGetActiveStats({
    query: { refetchInterval: 8000, queryKey: getGetActiveStatsQueryKey() }
  });

  const { data: publicNotes } = useGetPublicNotes({
    query: { queryKey: getGetPublicNotesQueryKey(), staleTime: 60000 }
  });

  const createSession = useCreateSession();
  const joinWaitlist = useJoinWaitlist();

  const handleSelectActivity = (act: string) => {
    setSelectedActivity(act);
    const durations = DURATIONS[act] || [];
    const defaultDur = durations.length > 0 ? durations[0] : 0;
    setSelectedDuration(defaultDur);
    localStorage.setItem("qc_last_activity", act);
    localStorage.setItem("qc_last_duration", String(defaultDur));
  };

  const handleSelectDuration = (dur: number) => {
    setSelectedDuration(dur);
    localStorage.setItem("qc_last_duration", String(dur));
  };

  const doCreateSession = useCallback(() => {
    createSession.mutate(
      {
        data: {
          activity: selectedActivity as any,
          durationMinutes: selectedDuration,
          language: language as any,
          userName: userName.trim() || null,
          mood: selectedMood as any ?? null,
          deviceId,
        }
      },
      {
        onSuccess: (session) => {
          localStorage.setItem("qc_last_session_id", session.id);
          setLocation(`/session/${session.id}`);
        },
        onError: () => {
          setShowGoodNight(false);
          setGoodNightDark(false);
          setGoodNightTextVisible(false);
          toast({
            title: "Could not enter the room",
            description: "Please try again gently.",
            variant: "destructive"
          });
        }
      }
    );
  }, [createSession, selectedActivity, selectedDuration, language, userName, selectedMood, setLocation, toast]);

  const handleEnterQuietly = () => {
    if (selectedActivity === "sleeping") {
      // Show good night screen first
      setShowGoodNight(true);
      play("notes", 0.08);
      // Fade to dark after a beat
      setTimeout(() => setGoodNightDark(true), 300);
      // Reveal text after dark starts
      setTimeout(() => setGoodNightTextVisible(true), 1400);
      // Auto-proceed after 5s — store ref so tap can also trigger it
      const proceed = () => {
        if (goodNightTimerRef.current) clearTimeout(goodNightTimerRef.current);
        doCreateSession();
      };
      goodNightProceedRef.current = proceed;
      goodNightTimerRef.current = setTimeout(proceed, 5000);
    } else {
      doCreateSession();
    }
  };

  const handleWaitlistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    joinWaitlist.mutate(
      { data: { email, language: language as any } },
      {
        onSuccess: () => {
          setEmail("");
          toast({ description: t("waitlist_success") });
        }
      }
    );
  };

  const currentDurations = DURATIONS[selectedActivity] || [];
  const notesToShow = publicNotes?.filter(n => n.message.trim().length > 8) ?? [];

  return (
    <main className="w-full max-w-2xl px-6 py-16 mx-auto flex flex-col items-center animate-in fade-in duration-1000">

      {/* Returning user greeting */}
      {isReturning.current && (
        <p className="font-serif italic text-muted-foreground/35 text-sm mb-10 animate-in fade-in duration-[2000ms]">
          {t("were_glad_back")}
        </p>
      )}

      {/* Welcome text */}
      <div className="text-center mb-14 px-2">
        <h1 className="font-serif text-4xl md:text-5xl font-light tracking-tight text-foreground mb-8">
          Quiet Company
        </h1>
        <p className="font-serif text-base text-muted-foreground/60 max-w-lg mx-auto leading-loose font-light">
          {t("welcome_text")}
        </p>
      </div>

      {/* Wall of notes */}
      {notesToShow.length > 0 && (
        <div className="w-full mb-16">
          <div className="relative overflow-hidden py-4">
            <div className="flex flex-wrap justify-center gap-x-8 gap-y-4 px-4">
              {notesToShow.slice(0, 16).map((note, i) => (
                <p
                  key={i}
                  className="font-serif italic text-muted-foreground/40 text-sm leading-relaxed"
                  style={{
                    transform: `rotate(${((i % 5) - 2) * 0.8}deg)`,
                    maxWidth: "200px",
                    textAlign: "center",
                  }}
                >
                  &ldquo;{note.message}&rdquo;
                </p>
              ))}
            </div>
            {/* Fade edges */}
            <div className="absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-background to-transparent pointer-events-none" />
            <div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-background to-transparent pointer-events-none" />
          </div>
        </div>
      )}

      <div className="w-full space-y-12">

        {/* Activity Picker */}
        <section className="space-y-6">
          <h2 className="text-center font-serif text-2xl text-foreground/80">
            {t("what_are_you_doing")}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
            {ALL_ACTIVITIES.map((act) => (
              <button
                key={act}
                onClick={() => handleSelectActivity(act)}
                className={`py-3 px-4 rounded-2xl border text-sm transition-all duration-500 ease-out font-medium
                  ${selectedActivity === act
                    ? "bg-primary border-primary text-primary-foreground shadow-md scale-[1.02]"
                    : "bg-card border-card-border text-foreground hover:border-primary/30 hover:bg-primary/5"
                  }
                `}
              >
                {t(act as any)}
              </button>
            ))}
          </div>
        </section>

        {/* Duration Picker */}
        {currentDurations.length > 0 && (
          <section className="space-y-6">
            <h2 className="text-center font-serif text-2xl text-foreground/80">
              {t("for_how_long")}
            </h2>
            <div className="flex flex-wrap justify-center gap-3">
              {currentDurations.map((dur) => (
                <button
                  key={dur}
                  onClick={() => handleSelectDuration(dur)}
                  className={`py-2 px-5 rounded-full border text-sm transition-all duration-500
                    ${selectedDuration === dur
                      ? "bg-secondary border-secondary text-secondary-foreground shadow-sm"
                      : "bg-transparent border-border text-muted-foreground hover:border-secondary"
                    }
                  `}
                >
                  {formatDurationLabel(dur, t("hours"), t("minutes"), t("no_timer"))}
                </button>
              ))}
            </div>
          </section>
        )}

        {selectedActivity === "cant_sleep" && (
          <p className="text-center text-sm text-muted-foreground/40 font-serif italic">
            {t("no_timer")} — {language === "en" ? "stay as long as you need" : "rămâi cât ai nevoie"}
          </p>
        )}

        {/* Mood Picker */}
        <section className="space-y-5 flex flex-col items-center">
          <h2 className="text-center font-serif text-lg text-foreground/60 font-light">
            {t("mood_question")}
          </h2>
          <div className="flex items-center gap-6">
            {MOOD_OPTIONS.map(({ key, emoji }) => (
              <button
                key={key}
                onClick={() => setSelectedMood(selectedMood === key ? null : key)}
                className={`text-2xl transition-all duration-500 ${
                  selectedMood === key
                    ? "scale-125 opacity-100"
                    : "opacity-35 hover:opacity-70 hover:scale-110"
                }`}
                title={key}
              >
                {emoji}
              </button>
            ))}
          </div>
        </section>

        {/* Optional Name */}
        <section className="space-y-3 flex flex-col items-center">
          <label className="text-center font-serif text-lg text-foreground/60 font-light" htmlFor="userName">
            {t("your_name")}
          </label>
          <Input
            id="userName"
            data-testid="input-username"
            type="text"
            placeholder={t("your_name_placeholder")}
            value={userName}
            onChange={(e) => setUserName(e.target.value.slice(0, 40))}
            className="max-w-xs text-center rounded-full bg-card border-border/50 focus-visible:ring-primary/20 text-foreground/80 placeholder:text-muted-foreground/40"
          />
        </section>

        {/* Pre-session invitation */}
        <p className="text-center text-xs text-muted-foreground/35 font-serif italic max-w-sm mx-auto leading-relaxed">
          {t("pre_session_invitation")}
        </p>

        {/* Action Button */}
        <div className="flex flex-col items-center justify-center pt-4">
          <Button
            onClick={handleEnterQuietly}
            disabled={createSession.isPending}
            className="rounded-full px-12 py-6 text-lg font-serif tracking-wide transition-all duration-700 hover:scale-105 bg-foreground text-background hover:bg-foreground/90 shadow-lg"
          >
            {createSession.isPending ? "..." : t("enter_quietly")}
          </Button>

          {activeStats && activeStats.totalActive > 0 && (
            <p className="mt-5 text-sm text-muted-foreground/40 font-light animate-in fade-in slide-in-from-bottom-2 duration-1000">
              {activeStats.totalActive} {t("people_here_suffix")}
            </p>
          )}
        </div>
      </div>

      {/* Waitlist */}
      <div className="mt-32 w-full max-w-md mx-auto border-t border-border/50 pt-16 text-center space-y-6">
        <h3 className="font-serif text-xl text-foreground/70">
          {t("waitlist_heading")}
        </h3>
        <form onSubmit={handleWaitlistSubmit} className="flex gap-2">
          <Input
            type="email"
            placeholder={t("waitlist_email")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="rounded-full bg-card border-border/50 focus-visible:ring-primary/20"
          />
          <Button
            type="submit"
            variant="secondary"
            disabled={joinWaitlist.isPending}
            className="rounded-full px-6 font-medium"
          >
            {t("waitlist_submit")}
          </Button>
        </form>
      </div>

      {/* Good Night Screen — sleeping interstitial */}
      {showGoodNight && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center cursor-pointer"
          style={{
            backgroundColor: goodNightDark ? "hsl(20 10% 6%)" : "hsl(30 20% 96%)",
            transition: "background-color 4s ease",
          }}
          onClick={() => goodNightProceedRef.current?.()}
        >
          <div
            style={{
              opacity: goodNightTextVisible ? 1 : 0,
              transform: goodNightTextVisible ? "translateY(0)" : "translateY(16px)",
              transition: "opacity 3s ease, transform 3s ease",
              textAlign: "center",
            }}
          >
            <p
              className="font-serif text-4xl md:text-5xl font-light leading-snug mb-6"
              style={{ color: "hsl(30 15% 80%)" }}
            >
              {t("good_night_title")}
            </p>
            <p
              className="font-serif text-base font-light leading-relaxed"
              style={{ color: "hsl(30 10% 55%)" }}
            >
              {t("good_night_body")}
            </p>
          </div>
          <p
            className="absolute bottom-12 text-xs font-light"
            style={{
              color: "hsl(30 8% 40%)",
              opacity: goodNightTextVisible ? 0.5 : 0,
              transition: "opacity 3s ease 1s",
            }}
          >
            {t("good_night_tap")}
          </p>
        </div>
      )}

    </main>
  );
}
