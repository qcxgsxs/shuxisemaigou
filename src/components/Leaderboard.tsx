import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function Leaderboard({ refreshKey = 0 }: { refreshKey?: number }) {
  const [monthly, setMonthly] = useState(false);
  const [rows, setRows] = useState<{ username: string; sharks: number }[]>([]);
  useEffect(() => {
    supabase.rpc("get_leaderboard", { _monthly: monthly }).then(({ data }) => setRows(data ?? []));
  }, [monthly, refreshKey]);
  return (
    <div className="glass-card p-5">
      <h2 className="mb-3 font-display text-2xl">🦈 Shark Bait 排行榜</h2>
      <div className="mb-3 flex gap-2">
        <button onClick={() => setMonthly(false)} className={!monthly ? "tab tab-active" : "tab"}>永久榜</button>
        <button onClick={() => setMonthly(true)} className={monthly ? "tab tab-active" : "tab"}>月榜</button>
      </div>
      <ol className="max-h-96 space-y-1 overflow-y-auto pr-1">
        {rows.length === 0 && <li className="text-sm text-muted-foreground">还没有人买到 Shark Bait，快来当第一！</li>}
        {rows.map((r, i) => (
          <li key={r.username} className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-1.5 text-sm">
            <span><b className="mr-2 inline-block w-8 text-primary">{i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</b>{r.username}</span>
            <span className="font-bold">{r.sharks} 只</span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-muted-foreground">前100名上榜 · 月榜按北京时间自然月计算</p>
    </div>
  );
}
