import { useEffect, useMemo, useState } from "react";
import { supabase, supabaseConfigured } from "./supabase";

const crops = [
  { id: "wheat", name: "Пшеница", level: 1, cost: 5, reward: 10, seconds: 8, emoji: "🌾" },
  { id: "corn", name: "Кукуруза", level: 1, cost: 8, reward: 15, seconds: 12, emoji: "🌽" },
  { id: "cotton", name: "Хлопок", level: 2, cost: 12, reward: 23, seconds: 16, emoji: "☁️" },
  { id: "strawberry", name: "Клубника", level: 2, cost: 15, reward: 30, seconds: 18, emoji: "🍓" },
  { id: "carrot", name: "Морковь", level: 3, cost: 18, reward: 36, seconds: 20, emoji: "🥕" },
  { id: "potato", name: "Картофель", level: 4, cost: 22, reward: 44, seconds: 24, emoji: "🥔" },
  { id: "sunflower", name: "Подсолнечник", level: 5, cost: 28, reward: 58, seconds: 28, emoji: "🌻" },
  { id: "tomato", name: "Помидоры", level: 6, cost: 32, reward: 68, seconds: 30, emoji: "🍅" }
];

const animals = [
  { id: "chicken", name: "Курица", level: 1, cost: 60, emoji: "🐔" },
  { id: "cow", name: "Корова", level: 1, cost: 150, emoji: "🐄" },
  { id: "sheep", name: "Овца", level: 1, cost: 110, emoji: "🐑" },
  { id: "goat", name: "Коза", level: 1, cost: 120, emoji: "🐐" },
  { id: "duck", name: "Утка", level: 3, cost: 180, emoji: "🦆" },
  { id: "pig", name: "Свинья", level: 5, cost: 260, emoji: "🐖" },
  { id: "rabbit", name: "Кролик", level: 6, cost: 220, emoji: "🐇" }
];

const initialFarm = {
  coins: 250,
  level: 1,
  xp: 0,
  selectedCrop: "wheat",
  plots: Array.from({ length: 6 }, (_, i) => ({ id: i + 1, crop: null, readyAt: null })),
  animals: { chicken: 0, cow: 0, sheep: 0, goat: 0, duck: 0, pig: 0, rabbit: 0 }
};

function xpForNextLevel(level) { return level * 100; }
function formatTime(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function App() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [farm, setFarm] = useState(initialFarm);
  const [notice, setNotice] = useState("Добро пожаловать на ферму!");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState("");
  const [clock, setClock] = useState(Date.now());

  useEffect(() => {
    if (!supabaseConfigured) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!session?.user) {
      setFarm(initialFarm);
      setLastSaved("");
      return;
    }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("player_farms")
        .select("farm_state")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        setNotice("Не удалось загрузить сохранение: " + error.message);
      } else if (data?.farm_state) {
        setFarm({ ...initialFarm, ...data.farm_state });
        setNotice("Твой прогресс загружен из облака.");
      } else {
        setFarm(initialFarm);
        setNotice("Это твоя новая ферма. Первый прогресс сохранится после нажатия «Сохранить».");
      }
    })();
    return () => { cancelled = true; };
  }, [session?.user?.id]);

  const selectedCrop = useMemo(
    () => crops.find(c => c.id === farm.selectedCrop) || crops[0],
    [farm.selectedCrop]
  );

  async function authenticate(event) {
    event.preventDefault();
    if (!supabaseConfigured) {
      setNotice("Сначала нужно добавить настройки Supabase в Vercel.");
      return;
    }
    setBusy(true);
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) setNotice(result.error.message);
    else if (authMode === "signup" && !result.data.session) {
      setNotice("Проверь почту и подтверди регистрацию, затем войди.");
    } else setNotice(authMode === "signup" ? "Аккаунт создан!" : "Ты вошла в игру!");
  }

  async function logout() {
    await supabase.auth.signOut();
    setNotice("Ты вышла из аккаунта.");
  }

  async function saveFarm() {
    if (!session?.user) {
      setNotice("Чтобы сохранять ферму, сначала войди в аккаунт.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("player_farms").upsert({
      user_id: session.user.id,
      farm_state: farm,
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id" });
    setSaving(false);
    if (error) setNotice("Ошибка сохранения: " + error.message);
    else {
      setLastSaved(new Date().toLocaleTimeString());
      setNotice("Прогресс сохранён в облаке.");
    }
  }

  function addXP(amount) {
    setFarm(current => {
      let next = { ...current, xp: current.xp + amount };
      while (next.xp >= xpForNextLevel(next.level)) {
        next.xp -= xpForNextLevel(next.level);
        next.level += 1;
        next.plots = [...next.plots, ...Array.from({ length: 2 }, (_, i) => ({
          id: next.plots.length + i + 1, crop: null, readyAt: null
        }))].slice(0, 24);
        setNotice(`Поздравляем! Новый уровень: ${next.level}. Открыты новые возможности!`);
      }
      return next;
    });
  }

  function plant(plotId) {
    const crop = crops.find(c => c.id === farm.selectedCrop);
    if (farm.level < crop.level) return setNotice(`Эта культура откроется на ${crop.level} уровне.`);
    const plot = farm.plots.find(p => p.id === plotId);
    if (!plot || plot.crop) return;
    if (farm.coins < crop.cost) return setNotice("Недостаточно монет.");
    setFarm(current => ({
      ...current,
      coins: current.coins - crop.cost,
      plots: current.plots.map(p => p.id === plotId
        ? { ...p, crop: crop.id, readyAt: Date.now() + crop.seconds * 1000 }
        : p)
    }));
    setNotice(`${crop.name}: посажено!`);
  }

  function harvest(plotId) {
    const plot = farm.plots.find(p => p.id === plotId);
    const crop = crops.find(c => c.id === plot?.crop);
    if (!plot || !crop || plot.readyAt > clock) return;
    setFarm(current => ({
      ...current,
      coins: current.coins + crop.reward,
      plots: current.plots.map(p => p.id === plotId ? { ...p, crop: null, readyAt: null } : p)
    }));
    addXP(15);
    setNotice(`Урожай собран! +${crop.reward} монет и 15 XP.`);
  }

  function buyAnimal(animal) {
    if (farm.level < animal.level) return setNotice(`${animal.name} откроется на ${animal.level} уровне.`);
    const count = farm.animals[animal.id] || 0;
    if (count >= farm.level) return setNotice(`На уровне ${farm.level} можно иметь не более ${farm.level} животных каждого вида.`);
    if (farm.coins < animal.cost) return setNotice("Недостаточно монет.");
    setFarm(current => ({
      ...current,
      coins: current.coins - animal.cost,
      animals: { ...current.animals, [animal.id]: (current.animals[animal.id] || 0) + 1 }
    }));
    addXP(10);
    setNotice(`${animal.name} куплена! +10 XP.`);
  }

  return (
    <main className="page">
      <header className="top">
        <div><p className="eyebrow">BIENVENUE À LA FERME</p><h1>🌻 Моя ферма</h1><p className="subtitle">Твоя маленькая ферма больших возможностей</p></div>
        <div className="stats">
          <div className="stat"><span>🪙 Монеты</span><b>{farm.coins}</b></div>
          <div className="stat"><span>⭐ Уровень</span><b>{farm.level}</b></div>
          <div className="stat"><span>✨ Опыт</span><b>{farm.xp}/{xpForNextLevel(farm.level)}</b></div>
        </div>
      </header>

      <section className="notice">{notice}</section>

      <section className="panel account">
        <div>
          <h2>☁️ Аккаунт и сохранение</h2>
          {session?.user ? <p>Вошли как <b>{session.user.email}</b></p> : <p>Войди или зарегистрируйся, чтобы хранить ферму в облаке.</p>}
        </div>
        {session?.user ? (
          <div className="account-actions">
            <button onClick={saveFarm} disabled={saving}>{saving ? "Сохраняю…" : "Сохранить прогресс"}</button>
            <button className="secondary" onClick={logout}>Выйти</button>
            {lastSaved && <small>Последнее сохранение: {lastSaved}</small>}
          </div>
        ) : (
          <form className="auth" onSubmit={authenticate}>
            <div className="mode"><button type="button" className={authMode === "login" ? "active" : "secondary"} onClick={() => setAuthMode("login")}>Вход</button><button type="button" className={authMode === "signup" ? "active" : "secondary"} onClick={() => setAuthMode("signup")}>Регистрация</button></div>
            <input type="email" placeholder="Электронная почта" value={email} onChange={e => setEmail(e.target.value)} required />
            <input type="password" placeholder="Пароль (не менее 6 символов)" value={password} onChange={e => setPassword(e.target.value)} minLength="6" required />
            <button disabled={busy}>{busy ? "Подожди…" : authMode === "signup" ? "Создать аккаунт" : "Войти"}</button>
          </form>
        )}
      </section>

      <section className="panel">
        <div className="section-head"><div><h2>🌱 Магазин семян</h2><p>Выбери культуру, затем нажми на свободную грядку.</p></div></div>
        <div className="catalog">
          {crops.map(c => <button key={c.id} className={`item ${farm.selectedCrop === c.id ? "chosen" : ""} ${farm.level < c.level ? "locked" : ""}`} onClick={() => setFarm(f => ({ ...f, selectedCrop: c.id }))}>
            <span className="emoji">{c.emoji}</span><b>{c.name}</b><small>Ур. {c.level} · 🪙 {c.cost}</small>
          </button>)}
        </div>
        <p className="hint">Выбрано: <b>{selectedCrop.emoji} {selectedCrop.name}</b>. Урожай принесёт {selectedCrop.reward} монет.</p>
        <div className="plots">
          {farm.plots.map(p => {
            const crop = crops.find(c => c.id === p.crop);
            const ready = p.crop && p.readyAt <= clock;
            return <button key={p.id} className={`plot ${crop ? "planted" : ""}`} onClick={() => crop ? harvest(p.id) : plant(p.id)}>
              <span>{crop ? (ready ? "🧺" : crop.emoji) : "＋"}</span>
              <b>{crop ? crop.name : `Грядка ${p.id}`}</b>
              <small>{crop ? (ready ? "Собрать урожай" : `Растёт · ${formatTime(p.readyAt - clock)}`) : `Посадить ${selectedCrop.name}`}</small>
            </button>;
          })}
        </div>
      </section>

      <section className="panel">
        <h2>🐾 Животные</h2>
        <p>На каждом уровне можно иметь до уровня животных каждого вида.</p>
        <div className="catalog animal-grid">
          {animals.map(a => <div className={`animal item ${farm.level < a.level ? "locked" : ""}`} key={a.id}>
            <span className="emoji">{a.emoji}</span><b>{a.name}</b>
            <small>Ур. {a.level} · 🪙 {a.cost}</small>
            <small>У тебя: {farm.animals[a.id] || 0}/{farm.level}</small>
            <button onClick={() => buyAnimal(a)} disabled={farm.level < a.level}>Купить</button>
          </div>)}
        </div>
      </section>

      <footer>Моя ферма · Демо-версия. Игровые монеты не имеют денежной стоимости.</footer>
      {!supabaseConfigured && <div className="setup-warning">Подключение ещё не настроено: добавь переменные Supabase в настройках Vercel по инструкции README.</div>}
    </main>
  );
}