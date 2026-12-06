import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PETS, START_PETS, fmt, normalizePets, ratePerSecond, type PetId, type Pets } from "@/lib/pets";
import { Leaderboard } from "./Leaderboard";

export function Game({ userId }: { userId: string }) {
  const [loaded, setLoaded] = useState(false);
  const [username, setUsername] = useState("");
  const [points, setPoints] = useState(0);
  const [pets, setPets] = useState<Pets>(START_PETS);
  const [online, setOnline] = useState(true);
  const [lbKey, setLbKey] = useState(0);
  const state = useRef({ points: 0, pets: START_PETS, dirty: false });
  state.current.points = points;
  state.current.pets = pets;

  useEffect(() => {
    (async () => {
      const [{ data: save }, { data: prof }] = await Promise.all([
        supabase.from("game_saves").select("points, pets").eq("user_id", userId).maybeSingle(),
        supabase.from("profiles").select("username").eq("id", userId).maybeSingle(),
      ]);
      if (save) { setPoints(save.points); setPets(normalizePets(save.pets)); }
      setUsername(prof?.username ?? "");
      setLoaded(true);
    })();
  }, [userId]);

  const save = useCallback(async () => {
    if (!state.current.dirty) return;
    state.current.dirty = false;
    await supabase.rpc("save_game", { _points: Math.floor(state.current.points), _pets: state.current.pets });
  }, []);

  useEffect(() => {
    if (!loaded) return;
    setOnline(navigator.onLine);
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    const tick = setInterval(() => {
      if (!navigator.onLine) return;
      setPoints((p) => p + ratePerSecond(state.current.pets));
      state.current.dirty = true;
    }, 1000);
    const saver = setInterval(save, 10000);
    const hide = () => { if (document.visibilityState === "hidden") save(); };
    document.addEventListener("visibilitychange", hide);
    return () => { clearInterval(tick); clearInterval(saver); window.removeEventListener("online", on); window.removeEventListener("offline", off); document.removeEventListener("visibilitychange", hide); save(); };
  }, [loaded, save]);

  async function buy(id: PetId, cost: number) {
    if (state.current.points < cost) return;
    const next = { ...state.current.pets, [id]: state.current.pets[id] + 1 };
    state.current.points -= cost; state.current.pets = next; state.current.dirty = true;
    setPoints(state.current.points); setPets(next);
    if (id === "shark") { await save(); setLbKey((k) => k + 1); }
  }

  async function logout() { await save(); await supabase.auth.signOut(); }

  if (!loaded) return <p className="text-center text-muted-foreground">加载存档中…</p>;
  const rate = ratePerSecond(pets);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <p className="text-sm text-muted-foreground">👋 {username} · {online ? "🟢 在线生产中" : "🔴 设备离线，暂停生产"}</p>
          <p className="font-display text-4xl text-primary">{fmt(points)} <span className="text-lg">书洗色分</span></p>
          <p className="text-sm">每秒 +{fmt(rate)}</p>
        </div>
        <button onClick={logout} className="tab">退出登录</button>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {PETS.map((p) => {
          const can = points >= p.cost;
          return (
            <div key={p.id} className="pet-card">
              <img src={p.img} alt={p.name} className="pet-img" />
              <p className="font-display text-base leading-tight">{p.name}</p>
              <p className="text-xs text-muted-foreground">每只 +{fmt(p.rate)}/秒 · 拥有 <b className="text-foreground">{pets[p.id]}</b></p>
              <button disabled={!can} onClick={() => buy(p.id, p.cost)} className="btn-candy mt-2 w-full text-sm">买 {fmt(p.cost)} 分</button>
            </div>
          );
        })}
      </div>
      <Leaderboard refreshKey={lbKey} />
    </div>
  );
}
