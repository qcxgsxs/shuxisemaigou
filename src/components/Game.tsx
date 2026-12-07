import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  PEN_CAPACITY,
  PEN_COST,
  PETS,
  START_PEN_COUNT,
  START_PETS,
  capacityForPens,
  countPets,
  distributePets,
  fmt,
  hasPetSpace,
  normalizePenCount,
  normalizePets,
  ratePerSecond,
  sellPrice,
  type Pets,
} from "@/lib/pets";
import { Leaderboard } from "./Leaderboard";
import { PetPen } from "./PetPen";

export function Game({ userId }: { userId: string }) {
  const [loaded, setLoaded] = useState(false);
  const [username, setUsername] = useState("");
  const [points, setPoints] = useState(0);
  const [pets, setPets] = useState<Pets>(START_PETS);
  const [penCount, setPenCount] = useState(START_PEN_COUNT);
  const [sharkBought, setSharkBought] = useState(0);
  const [openPen, setOpenPen] = useState<number | null>(null);
  const [online, setOnline] = useState(true);
  const [notice, setNotice] = useState("");
  const [lbKey, setLbKey] = useState(0);
  const state = useRef({ points: 0, pets: START_PETS, penCount: START_PEN_COUNT, sharkBought: 0, dirty: false });
  state.current.points = points;
  state.current.pets = pets;
  state.current.penCount = penCount;
  state.current.sharkBought = sharkBought;

  useEffect(() => {
    (async () => {
      const [{ data: save }, { data: prof }] = await Promise.all([
        supabase.from("game_saves").select("points, pets, pen_count, shark_bought").eq("user_id", userId).maybeSingle(),
        supabase.from("profiles").select("username").eq("id", userId).maybeSingle(),
      ]);
      if (save) {
        const savedPets = normalizePets(save.pets);
        setPoints(save.points);
        setPets(savedPets);
        setPenCount(normalizePenCount(save.pen_count, savedPets));
        setSharkBought(Math.max(save.shark_bought, savedPets.shark));
      }
      setUsername(prof?.username ?? "");
      setLoaded(true);
    })();
  }, [userId]);

  const save = useCallback(async () => {
    if (!state.current.dirty) return true;
    state.current.dirty = false;
    const { error } = await supabase.rpc("save_game", {
      _points: Math.floor(state.current.points),
      _pets: state.current.pets,
      _pen_count: state.current.penCount,
      _shark_bought: state.current.sharkBought,
    });
    if (error) {
      state.current.dirty = true;
      setNotice("保存失败，请保持在线，游戏会稍后自动重试。");
      console.error("保存游戏失败", error);
      return false;
    }
    return true;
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

  async function buy(id: (typeof PETS)[number]["id"], cost: number) {
    if (state.current.points < cost) {
      setNotice("书洗色分不够，等宠物再生产一会儿吧！");
      return;
    }
    if (!hasPetSpace(state.current.pets, state.current.penCount)) {
      setNotice("宠物圈满了！可以卖掉宠物，或者修建一个新圈。");
      return;
    }
    const pensBeforeBuying = distributePets(state.current.pets, state.current.penCount);
    const targetPen = pensBeforeBuying.findIndex((pen) => pen.length < PEN_CAPACITY) + 1;
    const next = { ...state.current.pets, [id]: state.current.pets[id] + 1 };
    state.current.points -= cost;
    state.current.pets = next;
    if (id === "shark") state.current.sharkBought += 1;
    state.current.dirty = true;
    setPoints(state.current.points);
    setPets(next);
    setSharkBought(state.current.sharkBought);
    const petName = PETS.find((pet) => pet.id === id)?.name ?? "宠物";
    setNotice(`${petName} 已自动放进 ${targetPen} 号圈！`);
    if (id === "shark" && await save()) setLbKey((k) => k + 1);
  }

  async function buildPen() {
    if (state.current.points < PEN_COST) {
      setNotice(`修建新圈需要 ${fmt(PEN_COST)} 书洗色分。`);
      return;
    }
    state.current.points -= PEN_COST;
    state.current.penCount += 1;
    state.current.dirty = true;
    setPoints(state.current.points);
    setPenCount(state.current.penCount);
    setNotice(`${state.current.penCount} 号圈修好了，多了 ${PEN_CAPACITY} 个宠物位置！`);
    await save();
  }

  async function sell(id: (typeof PETS)[number]["id"], cost: number) {
    if (state.current.pets[id] <= 0) return;
    const refund = sellPrice(cost);
    const next = { ...state.current.pets, [id]: state.current.pets[id] - 1 };
    state.current.points += refund;
    state.current.pets = next;
    state.current.dirty = true;
    setPoints(state.current.points);
    setPets(next);
    const petName = PETS.find((pet) => pet.id === id)?.name ?? "宠物";
    setNotice(`已卖出 1 只 ${petName}，返还 ${fmt(refund)} 书洗色分。`);
    await save();
  }

  async function logout() { await save(); await supabase.auth.signOut(); }

  if (!loaded) return <p className="text-center text-muted-foreground">加载存档中…</p>;
  const rate = ratePerSecond(pets);
  const used = countPets(pets);
  const capacity = capacityForPens(penCount);
  const full = used >= capacity;
  const pens = distributePets(pets, penCount);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <p className="text-sm text-muted-foreground">👋 {username} · {online ? "🟢 在线生产中" : "🔴 设备离线，暂停生产"}</p>
          <p className="font-display text-4xl text-primary">{fmt(points)} <span className="text-lg">书洗色分</span></p>
          <p className="text-sm">每秒 +{fmt(rate)} · 宠物圈 {used}/{capacity}</p>
        </div>
        <button onClick={logout} className="tab">退出登录</button>
      </div>

      <p className="min-h-6 text-center text-sm text-primary" aria-live="polite">{notice}</p>

      <section className="glass-card p-4 sm:p-5" aria-labelledby="pens-title">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="pens-title" className="font-display text-2xl">🏡 我的宠物圈</h2>
            <p className="text-sm text-muted-foreground">已有 {penCount} 个圈 · 每圈最多 {PEN_CAPACITY} 只 · 点击查看</p>
          </div>
          <button type="button" onClick={buildPen} disabled={points < PEN_COST} className="btn-candy text-sm">
            修新圈 {fmt(PEN_COST)} 分
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {pens.map((pen, index) => (
            <button key={index} type="button" className="pen-summary" onClick={() => setOpenPen(index)}>
              <span className="flex w-full items-center justify-between gap-2">
                <b className="font-display text-lg">{index + 1} 号圈</b>
                <span className={pen.length >= PEN_CAPACITY ? "text-primary" : "text-muted-foreground"}>{pen.length}/{PEN_CAPACITY} 只</span>
              </span>
              <span className="pen-preview" aria-hidden="true">
                {pen.slice(0, 5).map((id, petIndex) => {
                  const pet = PETS.find((item) => item.id === id)!;
                  return <img key={`${id}-${petIndex}`} src={pet.img} alt="" />;
                })}
                {pen.length > 5 && <span className="pen-more">+{pen.length - 5}</span>}
                {pen.length === 0 && <span className="text-sm text-muted-foreground">空圈</span>}
              </span>
              <span className="w-full text-right text-xs text-muted-foreground">点击打开，看宠物走动 →</span>
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="shop-title">
        <div className="mb-3 px-1">
          <h2 id="shop-title" className="font-display text-2xl">✨ 宠物商店</h2>
          <p className="text-sm text-muted-foreground">购买后自动放进第一个有空位的圈 · 出售返还买价的一半</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {PETS.map((p) => {
            const can = points >= p.cost && !full;
            return (
              <div key={p.id} className="pet-card">
                <img src={p.img} alt={p.name} className="pet-img" />
                <p className="font-display text-base leading-tight">{p.name}</p>
                <p className="text-xs text-muted-foreground">每只 +{fmt(p.rate)}/秒 · 拥有 <b className="text-foreground">{pets[p.id]}</b></p>
                <div className="mt-2 space-y-2">
                  <button disabled={!can} onClick={() => buy(p.id, p.cost)} className="btn-candy w-full text-sm">
                    {full ? "圈已满" : `买 1 只 ${fmt(p.cost)} 分`}
                  </button>
                  <button disabled={pets[p.id] <= 0} onClick={() => sell(p.id, p.cost)} className="tab w-full text-xs disabled:opacity-35">
                    卖 1 只 +{fmt(sellPrice(p.cost))} 分
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <Leaderboard refreshKey={lbKey} />
      {openPen !== null && <PetPen penNumber={openPen + 1} petIds={pens[openPen] ?? []} onClose={() => setOpenPen(null)} />}
    </div>
  );
}
