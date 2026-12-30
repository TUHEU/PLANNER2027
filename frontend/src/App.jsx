import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PAGES, pageLabel } from "./data.js";
import { api, ApiError } from "./api.js";
import { LangProvider, useLang } from "./i18n.jsx";
import AuthScreen, { WhatsAppModal } from "./Auth.jsx";
import Settings from "./Settings.jsx";
import {
  Cover,
  YearOverview,
  Objectifs,
  MoisPage,
  BudgetPage,
  BilanAnnee,
  Notes,
  ConseilsPage,
  OpportunitePage,
  SaveBar,
} from "./pages.jsx";

const same = (a, b) => JSON.stringify(a ?? {}) === JSON.stringify(b ?? {});

const store = {
  get(k, fallback) {
    try {
      return localStorage.getItem(k) || fallback;
    } catch {
      return fallback;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* stockage indisponible */
    }
  },
};

function viewFromHash() {
  const key = decodeURIComponent(window.location.hash.replace(/^#\/?/, ""));
  if (key === "reglages") return { settings: true, idx: 0 };
  if (key === "annee") return { settings: false, year: true, idx: 0 };
  const i = PAGES.findIndex((p) => p.key === key);
  return { settings: false, idx: i >= 0 ? i : 0 };
}

function SplashScreen({ onDone }) {
  const { t } = useLang();
  return (
    <main className="splash-screen" aria-label={t("Mon Planner 2027")}>
      <video className="splash-video" autoPlay muted playsInline preload="auto" onEnded={onDone} onError={onDone}>
        <source src="/splash.mp4" type="video/mp4" />
      </video>
      <div className="splash-overlay">
        <img src="/planner-logo.png" alt="Mon Planner 2027" />
        <button type="button" className="splash-skip" onClick={onDone}>{t("Passer")}</button>
      </div>
    </main>
  );
}

/* ====================================================================== */
/* Le planner (page ouverte après connexion)                               */
/* ====================================================================== */
function Planner({ user, setUser, applyPrefs, onLogout, onExpired, openWA }) {
  const { t, lang } = useLang();
  const [view, setView] = useState(viewFromHash);
  const [saved, setSaved] = useState({}); // {cle: {data, updated_at}} côté serveur
  const [drafts, setDrafts] = useState({}); // modifications en cours {cle: data}
  const [flags, setFlags] = useState({}); // {cle: "saving" | "saved" | "error"}
  const [loaded, setLoaded] = useState(false);
  const [offline, setOffline] = useState(false);
  const [menu, setMenu] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState(() =>
    "Notification" in window ? Notification.permission : "unsupported"
  );
  const [notifs, setNotifs] = useState(() => {
    try { return JSON.parse(store.get(`planner_notifications:${user.id}`, "[]")) || []; }
    catch { return []; }
  });
  const loginCursor = useRef(Number(store.get(`planner_login_cursor:${user.id}`, "")) || null);

  const { idx, settings, year } = view;
  const page = PAGES[idx];
  const key = page.key;

  // Chargement de MES pages
  useEffect(() => {
    api("/pages")
      .then((all) => setSaved(all))
      .catch((e) => (e instanceof ApiError && e.status === 401 ? onExpired() : setOffline(true)))
      .finally(() => setLoaded(true));
  }, [onExpired]);

  useEffect(() => {
    const onHash = () => setView(viewFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = useCallback((i) => {
    const n = Math.max(0, Math.min(PAGES.length - 1, i));
    window.location.hash = `/${PAGES[n].key}`;
    setView({ settings: false, idx: n });
    setMenu(false);
    window.scrollTo({ top: 0 });
  }, []);

  const goSettings = () => {
    window.location.hash = "/reglages";
    setView({ settings: true, idx: view.idx });
    setMenu(false);
    window.scrollTo({ top: 0 });
  };

  const goYear = () => {
    window.location.hash = "/annee";
    setView((v) => ({ ...v, settings: false, year: true }));
    setMenu(false);
    window.scrollTo({ top: 0 });
  };

  const data = drafts[key] ?? saved[key]?.data ?? {};
  const isDirty = (k) => k in drafts && !same(drafts[k], saved[k]?.data);
  const anyDirty = () => Object.keys(drafts).some(isDirty);

  useEffect(() => {
    store.set(`planner_notifications:${user.id}`, JSON.stringify(notifs));
  }, [notifs, user.id]);

  const addNotification = useCallback((message) => {
    const item = { id: `${Date.now()}-${Math.random()}`, text: message,
      date: new Date().toLocaleString(lang === "en" ? "en-GB" : "fr-FR"), read: false };
    setNotifs((items) => [item, ...items].slice(0, 15));
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(`${t("MON PLANNER")} 2027`, { body: message });
      }
    } catch { /* certains navigateurs bloquent les notifications */ }
  }, [lang, t]);

  useEffect(() => {
    try {
      const message = sessionStorage.getItem("planner_welcome_message");
      if (message) {
        sessionStorage.removeItem("planner_welcome_message");
        addNotification(t(message));
      }
    } catch { /* stockage de session indisponible */ }
  }, [addNotification, t]);

  const announceSaved = useCallback(() => addNotification(t("Tes informations sont bien enregistrées.")), [addNotification, t]);

  useEffect(() => {
    let stopped = false;
    let timer;
    const checkForOtherLogins = async () => {
      try {
        if (loginCursor.current === null) {
          const initial = await api("/login-events");
          if (!stopped) {
            loginCursor.current = initial.cursor;
            store.set(`planner_login_cursor:${user.id}`, String(initial.cursor));
          }
          return;
        }
        const result = await api(`/login-events?after=${loginCursor.current}`);
        if (stopped) return;
        loginCursor.current = result.cursor;
        store.set(`planner_login_cursor:${user.id}`, String(result.cursor));
        result.events.forEach(() => addNotification(t("Nouvelle connexion détectée sur ton compte.")));
      } catch (error) {
        if (!stopped && error instanceof ApiError && error.status === 401) onExpired();
      }
    };
    const start = async () => {
      await checkForOtherLogins();
      if (!stopped) timer = window.setInterval(checkForOtherLogins, 20000);
    };
    start();
    return () => { stopped = true; window.clearInterval(timer); };
  }, [addNotification, onExpired, t, user.id]);

  const openNotifications = () => {
    const opening = !notifOpen;
    setNotifOpen(opening);
    if (opening) setNotifs((items) => items.map((item) => ({ ...item, read: true })));
  };

  const enableNotifications = async () => {
    try {
      if ("Notification" in window) {
        const permission = Notification.permission === "default"
          ? await Notification.requestPermission()
          : Notification.permission;
        setNotificationPermission(permission);
      }
    }
    catch { /* les permissions peuvent être indisponibles */ }
  };

  const set = useCallback(
    (field, value) => {
      setDrafts((d) => ({ ...d, [key]: { ...(d[key] ?? saved[key]?.data ?? {}), [field]: value } }));
      setFlags((f) => ({ ...f, [key]: undefined }));
    },
    [key, saved]
  );

  const save = useCallback(async () => {
    const toSave = drafts[key] ?? saved[key]?.data ?? {};
    setFlags((f) => ({ ...f, [key]: "saving" }));
    try {
      await enableNotifications();
      const { updated_at } = await api(`/pages/${key}`, "PUT", { data: toSave });
      setSaved((s) => ({ ...s, [key]: { data: toSave, updated_at } }));
      setDrafts((d) => {
        const { [key]: _drop, ...rest } = d;
        return rest;
      });
      setFlags((f) => ({ ...f, [key]: "saved" }));
      announceSaved();
      setOffline(false);
      setTimeout(() => setFlags((f) => (f[key] === "saved" ? { ...f, [key]: undefined } : f)), 2500);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return onExpired();
      setFlags((f) => ({ ...f, [key]: "error" }));
    }
  }, [key, drafts, saved, onExpired, announceSaved, enableNotifications]);

  const status =
    flags[key] === "saving" || flags[key] === "error" || flags[key] === "saved"
      ? flags[key]
      : isDirty(key)
      ? "dirty"
      : "clean";

  // Avertir avant de quitter avec des modifications non enregistrées
  useEffect(() => {
    const handler = (e) => {
      if (anyDirty()) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  });

  const logout = () => {
    if (anyDirty() && !window.confirm(t("Tu as des modifications non enregistrées. Te déconnecter quand même ?"))) return;
    onLogout();
  };

  const body = useMemo(() => {
    if (year) return <YearOverview onOpenMonth={(month) => go(PAGES.findIndex((p) => p.key === `${month.id}_mois`))} />;
    switch (page.type) {
      case "cover":
        return <Cover
          onOpenMonth={(month) => go(PAGES.findIndex((p) => p.key === `${month.id}_mois`))}
          onGoals={() => go(PAGES.findIndex((p) => p.key === "objectifs"))}
          onYear={goYear}
        />;
      case "objectifs":
        return <Objectifs data={data} set={set} />;
      case "mois":
        return <MoisPage month={page.month} data={data} set={set} />;
      case "budget":
        return <BudgetPage month={page.month} data={data} set={set} />;
      case "bilan":
        return <BilanAnnee data={data} set={set} />;
      case "notes":
        return <Notes data={data} set={set} />;
      case "conseils":
        return <ConseilsPage />;
      case "opportunite":
        return <OpportunitePage onGuide={() => openWA("guide")} />;
      default:
        return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, data, set, go, goYear, year, lang]);

  return (
    <div className="app">
      <button className="burger" onClick={() => setMenu((m) => !m)} aria-label="Menu">
        ☰ <span>{t("Pages")}</span>
      </button>

      <div className="notification-center">
        <button type="button" className="notification-bell" onClick={openNotifications}
          aria-label={t("Notifications")} aria-expanded={notifOpen} aria-controls="notification-panel">
          <span aria-hidden="true">🔔</span>
          {notifs.some((item) => !item.read) && <span className="notification-count">{notifs.filter((item) => !item.read).length}</span>}
        </button>
        {notifOpen && (
          <section id="notification-panel" className="notification-panel" aria-label={t("Notifications")}>
            <h2>{t("Notifications")}</h2>
            {notificationPermission === "default" && (
              <button type="button" className="notification-enable" onClick={enableNotifications}>{t("Activer les notifications")}</button>
            )}
            {notifs.length ? (
              <ul>{notifs.map((item) => <li key={item.id} className={item.read ? "read" : "unread"}>
                <span>{item.text}</span><time>{item.date}</time>
              </li>)}</ul>
            ) : <p className="notification-empty">{t("Aucune notification pour le moment.")}</p>}
          </section>
        )}
      </div>

      <nav className={`side ${menu ? "open" : ""}`}>
        <div className="side-title">
          <img className="side-logo" src="/planner-logo.png" alt={`${t("MON PLANNER")} 2027`} />
        </div>
        <ol>
          <li>
            <button type="button" className={year ? "current" : ""} aria-current={year ? "page" : undefined} onClick={goYear}>
              <span className="pn" aria-hidden="true">▦</span>
              <span className="lbl">{t("Mon année")} 2027</span>
            </button>
          </li>
          {PAGES.map((p, i) => (
            <li key={p.key}>
              <button
                type="button"
                className={`${!settings && !year && i === idx ? "current" : ""} ${p.type === "mois" || p.type === "budget" ? "indent" : ""}`}
                aria-current={!settings && !year && i === idx ? "page" : undefined}
                onClick={() => go(i)}
              >
                <span className="pn">{i + 1}</span>
                <span className="lbl">{pageLabel(p, lang)}</span>
                {isDirty(p.key) && <span className="dot" title={t("Non enregistré")} />}
              </button>
            </li>
          ))}
        </ol>

        <div className="side-foot">
          <button type="button" className={`side-set ${settings ? "current" : ""}`} aria-current={settings ? "page" : undefined} onClick={goSettings}>
            <span aria-hidden="true">⚙</span> {t("Réglages")}
          </button>
          <button type="button" className="side-user" onClick={goSettings} title={user.phone}>
            <span className="avatar" aria-hidden="true">{(user.full_name || "?").trim().charAt(0).toUpperCase()}</span>
            <span className="who">{user.full_name}</span>
          </button>
          <button type="button" className="side-wa" onClick={openWA}>
            <span aria-hidden="true">💬</span> {t("Contact WhatsApp")}
          </button>
        </div>
      </nav>

      <main className="main">
        {offline && <div className="banner">{t("Le serveur est injoignable. Vérifie ta connexion puis réessaie.")}</div>}

        <article className={`sheet ${year ? "year-sheet" : !settings && page.type === "cover" ? "home-sheet" : ""}`}>
          {settings ? (
            <Settings user={user} onUser={setUser} onPrefs={applyPrefs} onLogout={logout} onWhatsApp={openWA} />
          ) : (
            <>
              {!loaded ? <p className="loading">{t("Chargement…")}</p> : body}

              {page.fillable && loaded && (
                <SaveBar status={status} updatedAt={saved[key]?.updated_at} onSave={save} />
              )}

              {!year && page.type !== "cover" && <footer className="sheet-foot">{idx + 1}</footer>}
            </>
          )}
        </article>

        {!settings && !year && page.type !== "cover" && (
          <div className="pager">
            <button type="button" onClick={() => go(idx - 1)} disabled={idx === 0}>
              {t("← Précédent")}
            </button>
            <span>
              {idx + 1} / {PAGES.length}
            </span>
            <button type="button" onClick={() => go(idx + 1)} disabled={idx === PAGES.length - 1}>
              {t("Suivant →")}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

/* ====================================================================== */
/* Racine : connexion, langue, thème                                       */
/* ====================================================================== */
export default function App() {
  const [boot, setBoot] = useState("loading"); // loading | ready
  const [splashDone, setSplashDone] = useState(false);
  const [user, setUser] = useState(null);
  const [lang, setLang] = useState(() => store.get("planner_lang", "fr"));
  const [theme, setTheme] = useState(() => store.get("planner_theme", "or"));
  const [wa, setWa] = useState({ open: false, topic: "help" });

  useEffect(() => {
    if (splashDone) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSplashDone(true);
      return undefined;
    }
    const timeout = window.setTimeout(() => setSplashDone(true), 12000);
    return () => window.clearTimeout(timeout);
  }, [splashDone]);

  useEffect(() => {
    const ripple = (button, x, y) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const rect = button.getBoundingClientRect();
      const ring = document.createElement("span");
      ring.className = "water-ripple";
      ring.setAttribute("aria-hidden", "true");
      ring.style.left = `${x - rect.left}px`;
      ring.style.top = `${y - rect.top}px`;
      button.classList.add("water-ripple-host");
      if (window.getComputedStyle(button).position === "static") button.style.position = "relative";
      button.appendChild(ring);
      window.setTimeout(() => {
        ring.remove();
        if (!button.querySelector(".water-ripple")) {
          button.classList.remove("water-ripple-host");
          if (button.style.position === "relative") button.style.removeProperty("position");
        }
      }, 700);
    };
    const onPointerDown = (event) => {
      const button = event.target instanceof Element ? event.target.closest("button:not(:disabled)") : null;
      if (button) ripple(button, event.clientX, event.clientY);
    };
    const onKeyDown = (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const button = event.target instanceof Element ? event.target.closest("button:not(:disabled)") : null;
      if (!button) return;
      const rect = button.getBoundingClientRect();
      ripple(button, rect.left + rect.width / 2, rect.top + rect.height / 2);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = lang;
    store.set("planner_theme", theme);
    store.set("planner_lang", lang);
  }, [theme, lang]);

  const adopt = useCallback((u) => {
    setUser(u);
    if (u) {
      setLang(u.lang);
      setTheme(u.theme);
    }
  }, []);

  useEffect(() => {
    api("/me")
      .then((r) => adopt(r.user))
      .catch(() => setUser(null))
      .finally(() => setBoot("ready"));
  }, [adopt]);

  // Langue / thème : appliqués tout de suite, puis enregistrés dans le compte si on est connecté
  const applyPrefs = useCallback(
    (p) => {
      if (p.lang) setLang(p.lang);
      if (p.theme) setTheme(p.theme);
      if (user) {
        setUser((u) => ({ ...u, ...p }));
        api("/me", "PUT", p).catch(() => {});
      }
    },
    [user]
  );

  const logout = useCallback(async () => {
    try {
      await api("/logout", "POST");
    } catch {
      /* on déconnecte quand même l'écran */
    }
    setUser(null);
    window.location.hash = "";
  }, []);

  const expired = useCallback(() => setUser(null), []);
  // openWA("guide") ouvre le pop-up avec le message du guide ; sans argument : message d'aide
  const openWA = useCallback((topic) => setWa({ open: true, topic: topic === "guide" ? "guide" : "help" }), []);
  const closeWA = useCallback(() => setWa((w) => ({ ...w, open: false })), []);

  return (
    <LangProvider lang={lang} setLang={(l) => applyPrefs({ lang: l })}>
      {!splashDone ? (
        <SplashScreen onDone={() => setSplashDone(true)} />
      ) : boot === "loading" ? (
        <div className="boot" aria-busy="true">
          <img className="boot-logo" src="/planner-logo.png" alt="" />
          <div className="brand">MON PLANNER 2027</div>
        </div>
      ) : user ? (
        <Planner
          key={user.id}
          user={user}
          setUser={setUser}
          applyPrefs={applyPrefs}
          onLogout={logout}
          onExpired={expired}
          openWA={openWA}
        />
      ) : (
        <AuthScreen onAuth={adopt} onWhatsApp={openWA} theme={theme} onThemeChange={(next) => applyPrefs({ theme: next })} />
      )}
      <WhatsAppModal open={wa.open} topic={wa.topic} onClose={closeWA} />
    </LangProvider>
  );
}
