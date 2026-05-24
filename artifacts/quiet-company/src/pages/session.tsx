import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { useLanguage } from "@/lib/language-context";
import { useAmbientSound, type SoundType } from "@/hooks/use-ambient-sound";
import { 
  useGetSession, 
  getGetSessionQueryKey,
  useEndSession
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export default function SessionPage() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const { t } = useLanguage();
  const sessionId = params.id as string;

  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [endMessage, setEndMessage] = useState("");
  const [activeSound, setActiveSound] = useState<SoundType>("none");
  const { play } = useAmbientSound();

  const handleSound = (type: SoundType) => {
    setActiveSound(type);
    play(type);
  };

  const { data: session } = useGetSession(sessionId, {
    query: {
      queryKey: getGetSessionQueryKey(sessionId),
      enabled: !!sessionId,
      refetchInterval: (query) => {
        // Poll every 2s while waiting, stop when active or ended
        if (!query.state.data) return 2000;
        return query.state.data.status === 'waiting' ? 2000 : false;
      }
    }
  });

  const endSession = useEndSession();

  useEffect(() => {
    if (!session) return;
    
    if (session.status === 'active' && session.startedAt) {
      const durationMs = session.durationMinutes * 60 * 1000;
      const startedTime = new Date(session.startedAt).getTime();
      const endTime = startedTime + durationMs;

      const interval = setInterval(() => {
        const now = Date.now();
        const remaining = Math.max(0, endTime - now);
        setTimeLeft(remaining);

        if (remaining <= 0) {
          clearInterval(interval);
        }
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [session?.status, session?.startedAt, session?.durationMinutes]);

  const handleEndSession = () => {
    endSession.mutate(
      {
        id: sessionId,
        data: { message: endMessage || null }
      },
      {
        onSuccess: () => {
          setLocation(`/done/${sessionId}`);
        }
      }
    );
  };

  if (!session) {
    return <div className="h-screen w-full flex items-center justify-center text-muted-foreground animate-pulse">...</div>;
  }

  const isWaiting = session.status === 'waiting';
  const isEnded = session.status === 'ended' || (timeLeft !== null && timeLeft <= 0);

  // Format MM:SS
  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (isEnded) {
    return (
      <main className="w-full max-w-lg px-6 py-24 mx-auto flex flex-col items-center justify-center animate-in fade-in duration-1000">
        <div className="space-y-8 text-center w-full">
          <h1 className="font-serif text-3xl text-foreground/80">
            {t("time_ended")}
          </h1>
          
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">{t("leave_note")}</p>
            <Textarea
              value={endMessage}
              onChange={(e) => setEndMessage(e.target.value.slice(0, 100))}
              placeholder="..."
              className="resize-none border-border/50 bg-card rounded-2xl p-4 text-center focus-visible:ring-primary/20 min-h-[120px]"
            />
            <div className="text-xs text-muted-foreground/50 text-right">
              {endMessage.length}/100
            </div>
          </div>

          <Button 
            onClick={handleEndSession}
            disabled={endSession.isPending}
            className="w-full rounded-full py-6 text-lg font-serif bg-foreground text-background hover:bg-foreground/90 transition-all duration-500"
          >
            {endSession.isPending ? "..." : "Close quietly"}
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="w-full max-w-2xl px-6 py-24 mx-auto flex flex-col items-center justify-center min-h-[80vh]">
      
      {isWaiting ? (
        <div className="text-center space-y-12 animate-breath">
          <div className="w-32 h-32 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-primary/20 animate-pulse" />
          </div>
          <p className="font-serif text-2xl text-foreground/70">
            {t("finding_someone")}
          </p>
          <p className="text-muted-foreground/60">
            {t(session.activity as any)}
          </p>
        </div>
      ) : (
        <div className="text-center space-y-16 animate-in fade-in zoom-in-95 duration-1000">
          <div className="space-y-4">
            <p className="font-serif text-xl text-primary">
              {t("someone_is_here")}
            </p>
            <p className="text-muted-foreground text-base font-light">
              {t("companion_is")}{" "}
              <span className="text-foreground/70 font-medium italic">
                {session.companion?.name ?? t("a_stranger")}
              </span>
            </p>
            <p className="text-muted-foreground text-sm flex items-center justify-center gap-3">
              <span>{t(session.activity as any)}</span>
              <span className="w-1 h-1 rounded-full bg-border" />
              <span>{session.companion?.activity ? t(session.companion.activity as any) : "..."}</span>
            </p>
          </div>

          {timeLeft !== null && (
            <div className="font-mono text-7xl font-light text-foreground/80 tracking-tighter">
              {formatTime(timeLeft)}
            </div>
          )}

          {session.meetSuggested && (
            <div className="pt-12">
              <p className="text-xs text-muted-foreground/40 font-serif italic max-w-xs mx-auto animate-in fade-in duration-[2000ms]">
                {t("meet_suggested")}
              </p>
            </div>
          )}

          <div className="pt-8 flex flex-col items-center gap-2 animate-in fade-in duration-[2000ms]">
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground/30">
              {t("sound_label")}
            </span>
            <div className="flex items-center gap-5">
              {(["none", "rain", "fire"] as SoundType[]).map((type) => (
                <button
                  key={type}
                  data-testid={`sound-${type}`}
                  onClick={() => handleSound(type)}
                  className={`text-xs transition-all duration-500 ${
                    activeSound === type
                      ? "text-foreground/70 underline underline-offset-4 decoration-primary/40"
                      : "text-muted-foreground/30 hover:text-muted-foreground/60"
                  }`}
                >
                  {t(type === "none" ? "sound_off" : type === "rain" ? "sound_rain" : "sound_fire")}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

    </main>
  );
}
