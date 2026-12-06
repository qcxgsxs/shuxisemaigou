import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { usernameToEmail } from "@/lib/pets";
import { Leaderboard } from "./Leaderboard";

export function AuthPanel() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const u = username.trim();
    if (u.length < 2 || u.length > 20) return setMsg("用户名需 2-20 个字符");
    if (password.length < 6) return setMsg("密码至少 6 位");
    setBusy(true); setMsg("");
    const email = usernameToEmail(u);
    const { error } = mode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { data: { username: u } } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setMsg(mode === "signup" ? (/registered|exists/i.test(error.message) ? "用户名已被注册" : (/weak|pwned|guess/i.test(error.message) ? "密码太常见，请换一个更复杂的" : "注册失败：" + error.message)) : "用户名或密码错误");
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
      <form onSubmit={submit} className="glass-card space-y-4 p-6">
        <div className="flex gap-2">
          {(["login", "signup"] as const).map((m) => (
            <button type="button" key={m} onClick={() => setMode(m)} className={mode === m ? "tab tab-active" : "tab"}>
              {m === "login" ? "登录" : "注册"}
            </button>
          ))}
        </div>
        <input className="field" placeholder="用户名" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
        <input className="field" type="password" placeholder="密码" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} />
        {msg && <p className="text-sm text-destructive">{msg}</p>}
        <button disabled={busy} className="btn-candy w-full">{busy ? "请稍候…" : mode === "login" ? "登录开始玩" : "注册并开始"}</button>
        <p className="text-xs text-muted-foreground">新玩家默认送一只 Billy Shanks，进度自动保存～</p>
      </form>
      <Leaderboard />
    </div>
  );
}
