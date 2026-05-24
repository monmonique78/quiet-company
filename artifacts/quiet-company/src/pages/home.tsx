import { useState } from "react";
import { useLocation } from "wouter";
import { useLanguage } from "@/lib/language-context";
import { 
  useCreateSession, 
  useGetActiveStats, 
  getGetActiveStatsQueryKey,
  useJoinWaitlist 
} from "@workspace/api-client-react";
import { SessionInputActivity, SessionInputLanguage } from "@workspace/api-zod/src/generated/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

const activities: SessionInputActivity[] = [
  "reading", "cooking", "watching", "listening", "creating", "existing"
];

const durations = [5, 10, 15, 30, 60];

export default function Home() {
  const [, setLocation] = useLocation();
  const { t, language } = useLanguage();
  const { toast } = useToast();
  
  const [selectedActivity, setSelectedActivity] = useState<SessionInputActivity>("reading");
  const [selectedDuration, setSelectedDuration] = useState<number>(15);
  const [userName, setUserName] = useState("");
  const [email, setEmail] = useState("");

  const { data: activeStats } = useGetActiveStats({ 
    query: { refetchInterval: 10000, queryKey: getGetActiveStatsQueryKey() } 
  });
  
  const createSession = useCreateSession();
  const joinWaitlist = useJoinWaitlist();

  const handleEnterQuietly = () => {
    createSession.mutate(
      {
        data: {
          activity: selectedActivity,
          durationMinutes: selectedDuration,
          language: language as SessionInputLanguage,
          userName: userName.trim() || null,
        }
      },
      {
        onSuccess: (session) => {
          setLocation(`/session/${session.id}`);
        },
        onError: () => {
          toast({
            title: "Could not enter the room",
            description: "Please try again gently.",
            variant: "destructive"
          });
        }
      }
    );
  };

  const handleWaitlistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    
    joinWaitlist.mutate(
      { data: { email, language: language as SessionInputLanguage } },
      {
        onSuccess: () => {
          setEmail("");
          toast({
            description: t("waitlist_success"),
          });
        }
      }
    );
  };

  return (
    <main className="w-full max-w-2xl px-6 py-24 mx-auto flex flex-col items-center animate-in fade-in duration-1000">
      
      <div className="text-center space-y-6 mb-16">
        <h1 className="font-serif text-4xl md:text-5xl font-light tracking-tight text-foreground">
          Quiet Company
        </h1>
        <p className="text-muted-foreground max-w-md mx-auto text-lg leading-relaxed font-light">
          A soft place to be alone, together. Pick an activity and share a quiet moment with a stranger.
        </p>
      </div>

      <div className="w-full space-y-12">
        {/* Activity Picker */}
        <section className="space-y-6">
          <h2 className="text-center font-serif text-2xl text-foreground/80">
            {t("what_are_you_doing")}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {activities.map((act) => (
              <button
                key={act}
                onClick={() => setSelectedActivity(act)}
                className={`py-4 px-6 rounded-2xl border text-sm md:text-base transition-all duration-500 ease-out font-medium
                  ${selectedActivity === act 
                    ? 'bg-primary border-primary text-primary-foreground shadow-md scale-[1.02]' 
                    : 'bg-card border-card-border text-foreground hover:border-primary/30 hover:bg-primary/5'
                  }
                `}
              >
                {t(act as any)}
              </button>
            ))}
          </div>
        </section>

        {/* Duration Picker */}
        <section className="space-y-6">
          <h2 className="text-center font-serif text-2xl text-foreground/80">
            {t("for_how_long")}
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            {durations.map((dur) => (
              <button
                key={dur}
                onClick={() => setSelectedDuration(dur)}
                className={`py-2 px-5 rounded-full border text-sm transition-all duration-500
                  ${selectedDuration === dur
                    ? 'bg-secondary border-secondary text-secondary-foreground shadow-sm'
                    : 'bg-transparent border-border text-muted-foreground hover:border-secondary'
                  }
                `}
              >
                {dur} {t("minutes")}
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

        {/* Action Button */}
        <div className="flex flex-col items-center justify-center pt-8">
          <Button 
            onClick={handleEnterQuietly}
            disabled={createSession.isPending}
            className="rounded-full px-12 py-6 text-lg font-serif tracking-wide transition-all duration-700 hover:scale-105 bg-foreground text-background hover:bg-foreground/90 shadow-lg"
          >
            {createSession.isPending ? "..." : t("enter_quietly")}
          </Button>
          
          {activeStats && (
            <p className="mt-6 text-sm text-muted-foreground/60 font-light animate-in fade-in slide-in-from-bottom-2 duration-1000">
              {activeStats.totalActive} {t("stats_active")}
            </p>
          )}
        </div>
      </div>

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

    </main>
  );
}
