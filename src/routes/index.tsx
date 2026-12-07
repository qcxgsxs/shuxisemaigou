import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { AuthPanel } from "@/components/AuthPanel";
import { Game } from "@/components/Game";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "七彩星光买🐶 - 买宠物赚书洗色分" },
      { name: "description", content: "买宠物放置小游戏：修建宠物圈，看宠物走动，收集 Billy Shanks 到 Shark Bait，冲击排行榜！" },
      { property: "og:title", content: "七彩星光买🐶" },
      { property: "og:description", content: "修建宠物圈，看宠物在圈里走动，买宠物赚书洗色分！" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <main className="star-bg min-h-screen px-4 py-6">
      <h1 className="rainbow-text mb-6 text-center font-display text-4xl sm:text-5xl">七彩星光买🐶</h1>
      {!ready ? null : session ? <Game userId={session.user.id} /> : <AuthPanel />}
    </main>
  );
}
