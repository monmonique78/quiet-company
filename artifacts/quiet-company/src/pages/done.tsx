import { useParams, Link } from "wouter";
import { useLanguage } from "@/lib/language-context";
import { 
  useGetSession,
  getGetSessionQueryKey,
  useGetCommunityStats,
  getGetCommunityStatsQueryKey
} from "@workspace/api-client-react";

export default function DonePage() {
  const params = useParams();
  const { t } = useLanguage();
  const sessionId = params.id as string;

  const { data: session } = useGetSession(sessionId, {
    query: { enabled: !!sessionId, queryKey: getGetSessionQueryKey(sessionId) }
  });

  const { data: stats } = useGetCommunityStats({
    query: { queryKey: getGetCommunityStatsQueryKey() }
  });

  if (!session) {
    return <div className="h-screen w-full flex items-center justify-center text-muted-foreground animate-pulse">...</div>;
  }

  const hasMessages = session.endMessage || session.companionEndMessage;

  return (
    <main className="w-full max-w-xl px-6 py-24 mx-auto flex flex-col items-center text-center animate-in fade-in slide-in-from-bottom-4 duration-1000">
      
      <div className="w-20 h-20 rounded-full bg-secondary/50 flex items-center justify-center mb-12 shadow-inner">
        <div className="w-8 h-8 rounded-full bg-secondary shadow-sm" />
      </div>

      <h1 className="font-serif text-3xl font-light text-foreground mb-16">
        A quiet moment, shared.
      </h1>

      {hasMessages && (
        <div className="w-full space-y-8 mb-16 bg-card rounded-3xl p-8 border border-border/40 shadow-sm relative">
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-background px-4 text-xs text-muted-foreground uppercase tracking-widest">
            Notes Left Behind
          </div>
          
          {session.endMessage && (
            <div className="text-left space-y-2">
              <p className="text-sm text-muted-foreground/60">You</p>
              <p className="font-serif text-lg text-foreground/80 italic">&quot;{session.endMessage}&quot;</p>
            </div>
          )}

          {session.companionEndMessage && (
            <div className="text-right space-y-2">
              <p className="text-sm text-muted-foreground/60">Them</p>
              <p className="font-serif text-lg text-foreground/80 italic">&quot;{session.companionEndMessage}&quot;</p>
            </div>
          )}
        </div>
      )}

      {stats && (
        <div className="text-sm text-muted-foreground/60 font-light mb-16">
          {stats.totalSessions.toLocaleString()} {t("stats_community")}
        </div>
      )}

      <Link 
        href="/"
        className="text-primary/70 hover:text-primary transition-colors duration-300 border-b border-transparent hover:border-primary/30 pb-1"
      >
        {t("return_home")}
      </Link>

    </main>
  );
}
