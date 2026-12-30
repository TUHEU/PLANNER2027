import React, { useEffect, useMemo, useRef, useState } from "react";
import { getCountries, getCountryCallingCode } from "libphonenumber-js";
import { api } from "./api.js";
import { WA_DISPLAY, WA_NUMBER, YEAR } from "./data.js";
import { useLang, errText } from "./i18n.jsx";

// Mêmes motifs que TaskLink (contrôle immédiat dans le navigateur ; le serveur refait toujours les vérifications)
export const NAME_PATTERN = "\\p{L}+(?:[ '’.\\-]{1,2}\\p{L}+)*\\.?";
export const PHONE_PATTERN = "[+0-9 \\(\\)\\.\\-]{9,25}";
export const PASSWORD_PATTERN = "(?=.*[A-Za-z])(?=.*[0-9]).{8,128}";

const COUNTRIES = getCountries().map((country) => ({
  country,
  callingCode: getCountryCallingCode(country),
  flag: String.fromCodePoint(...country.split("").map((letter) => 127397 + letter.charCodeAt(0))),
}));

/* ---------- Pop-up WhatsApp ---------- */

export function WhatsAppModal({ open, topic = "help", onClose }) {
  const { t } = useLang();
  const [copied, setCopied] = useState(false);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    setCopied(false);
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  const guide = topic === "guide";
  const msg = guide
    ? t("Bonjour, je veux découvrir le Guide du Vendeur Digital à 5 900 FCFA (tarif Planner 2027).")
    : t("Bonjour, j’ai besoin d’aide pour mon Planner 2027.");
  const link = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(WA_DISPLAY);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* presse-papiers indisponible */
    }
  };
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="wa-title">
        <button ref={closeRef} type="button" className="modal-x" onClick={onClose} aria-label={t("Fermer")}>
          ×
        </button>
        <img className="modal-logo" src="/planner-logo.png" alt={`${t("MON PLANNER")} ${YEAR}`} />
        <h2 id="wa-title" className="modal-title">
          {guide ? t("Obtenir le guide sur WhatsApp") : t("Contactez-nous sur WhatsApp")}
        </h2>
        <p className="modal-text">
          {guide
            ? t("Écris-nous sur ce numéro pour recevoir le Guide du Vendeur Digital au tarif Planner 2027 (5 900 FCFA) :")
            : t("Une question, un mot de passe oublié ou un souci avec ton compte ? Écris-nous sur ce numéro :")}
        </p>
        <div className="wa-number" data-testid="wa-number">{WA_DISPLAY}</div>
        <div className="modal-actions">
          <a className="gold-btn" href={link} target="_blank" rel="noopener noreferrer">
            {t("Ouvrir WhatsApp")}
          </a>
          <button type="button" className="ghost-btn" onClick={copy}>
            {copied ? t("Copié ✓") : t("Copier le numéro")}
          </button>
        </div>
      </div>
    </div>
  );
}

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="lang-toggle" role="group" aria-label="Langue / Language">
      {["fr", "en"].map((l) => (
        <button key={l} type="button" className={lang === l ? "on" : ""} onClick={() => setLang(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function PasswordField({ label, value, onChange, autoComplete, pattern, placeholder, name }) {
  const { t } = useLang();
  const [show, setShow] = useState(false);
  return (
    <label className="box field">
      <span className="box-title">{label}</span>
      <span className="pw-row">
        <input
          name={name}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          minLength={pattern ? 8 : undefined}
          maxLength={128}
          pattern={pattern}
          title={pattern ? t("Au moins 8 caractères, avec une lettre et un chiffre") : undefined}
          placeholder={placeholder}
          required
        />
        <button type="button" className="pw-eye" onClick={() => setShow((s) => !s)} aria-pressed={show}>
          {show ? t("Masquer") : t("Afficher")}
        </button>
      </span>
    </label>
  );
}

/* ---------- Écran de connexion / création de compte ---------- */

export default function AuthScreen({ onAuth, onWhatsApp, theme, onThemeChange }) {
  const { t, lang } = useLang();
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [f, setF] = useState({ full_name: "", phone: "", password: "", confirm: "" });
  const [country, setCountry] = useState("CM");
  const countryNames = useMemo(() => new Intl.DisplayNames([lang], { type: "region" }), [lang]);
  const sortedCountries = useMemo(() => [...COUNTRIES].sort((a, b) =>
    countryNames.of(a.country).localeCompare(countryNames.of(b.country), lang)), [countryNames, lang]);
  const countryCode = getCountryCallingCode(country);
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: typeof v === "string" ? v : v.target.value }));
  const fullPhone = () => `${countryCode}${f.phone.replace(/\D/g, "").replace(/^0/, "")}`;

  const switchMode = (m) => {
    setMode(m);
    setError("");
    setF((s) => ({ ...s, password: "", confirm: "" }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (mode === "register" && f.password !== f.confirm) {
      setError(t("Les deux mots de passe ne sont pas identiques"));
      return;
    }
    setBusy(true);
    try {
      const r =
        mode === "login"
          ? await api("/login", "POST", { phone: fullPhone(), password: f.password })
          : await api("/register", "POST", {
              full_name: f.full_name,
              phone: fullPhone(),
              password: f.password,
              lang,
              theme: localStorage.getItem("planner_theme") || "or",
            });
      try {
        if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission();
      } catch { /* les permissions peuvent être indisponibles */ }
      try {
        sessionStorage.setItem("planner_welcome_message", mode === "register"
          ? "Bienvenue ! Ton compte est créé."
          : "Tu es connecté·e. Ravi·e de te revoir !");
      } catch { /* stockage de session indisponible */ }
      onAuth(r.user);
    } catch (err) {
      setError(errText(err, t));
      setBusy(false);
    }
  };

  const isLogin = mode === "login";
  return (
    <div className="auth">
      <div className="auth-top">
        <LangToggle />
        <button
          type="button"
          className="auth-theme-toggle"
          onClick={() => {
            if (theme === "nuit") onThemeChange(localStorage.getItem("planner_day_theme") || "or");
            else {
              localStorage.setItem("planner_day_theme", theme);
              onThemeChange("nuit");
            }
          }}
          aria-label={theme === "nuit" ? t("Passer au thème clair") : t("Passer au thème nuit")}
          title={theme === "nuit" ? t("Passer au thème clair") : t("Passer au thème nuit")}
        >
          {theme === "nuit" ? "☀️" : "🌙"}
        </button>
      </div>

      <div className="auth-grid">
        <section className="sheet auth-sheet">
          <header className="sheet-head">
            <img className="auth-logo" src="/planner-logo.png" alt={`${t("MON PLANNER")} ${YEAR}`} />
            <h1 className="title">
              {isLogin ? t("Connexion") : t("Créer mon compte")}
              <small>{isLogin ? t("Content de te revoir") : t("Commence ton année 2027")}</small>
            </h1>
            <div className="pill">{isLogin ? t("ACCÈS À MON PLANNER") : t("NOUVEAU COMPTE")}</div>
          </header>

          <div className="auth-tabs" role="tablist" aria-label={t("Accès au compte")}>
            <button type="button" role="tab" aria-selected={isLogin} className={isLogin ? "active" : ""} onClick={() => switchMode("login")}>
              {t("Se connecter")}
            </button>
            <button type="button" role="tab" aria-selected={!isLogin} className={!isLogin ? "active" : ""} onClick={() => switchMode("register")}>
              {t("Créer un compte")}
            </button>
          </div>

          <form onSubmit={submit} className="auth-form" noValidate={false}>
            {!isLogin && (
              <>
                <label className="box field">
                  <span className="box-title">{t("Nom complet")}</span>
                  <input
                    name="full_name"
                    type="text"
                    value={f.full_name}
                    onChange={set("full_name")}
                    autoComplete="name"
                    minLength={2}
                    maxLength={80}
                    pattern={NAME_PATTERN}
                    title={t("Lettres uniquement (accents, espace, tiret et apostrophe acceptés)")}
                    placeholder={t("Ton nom complet")}
                    required
                  />
                </label>
              </>
            )}

            <label className="box field">
              <span className="box-title">{t("Téléphone")}</span>
              <span className="phone-input-row">
                <span className="phone-country">
                  <span aria-hidden="true">{COUNTRIES.find((item) => item.country === country)?.flag}</span>
                  <select aria-label={t("Indicatif du pays")} value={country} onChange={(e) => setCountry(e.target.value)}>
                    {sortedCountries.map((item) => <option key={item.country} value={item.country}>
                      {item.flag} +{item.callingCode} {countryNames.of(item.country)}
                    </option>)}
                  </select>
                </span>
                <input
                  name="phone"
                  type="tel"
                  value={f.phone}
                  onChange={set("phone")}
                  autoComplete="tel-national"
                  inputMode="tel"
                  maxLength={20}
                  pattern="[0-9 \(\)\-]{6,20}"
                  title={t("Entre ton numéro sans l’indicatif du pays")}
                  placeholder={country === "CM" ? "6XX XXX XXX" : t("Numéro de téléphone")}
                  required
                />
              </span>
            </label>

            <PasswordField
              name="password"
              label={t("Mot de passe")}
              value={f.password}
              onChange={set("password")}
              autoComplete={isLogin ? "current-password" : "new-password"}
              pattern={isLogin ? undefined : PASSWORD_PATTERN}
              placeholder={isLogin ? "" : t("8 caractères minimum, avec une lettre et un chiffre")}
            />

            {!isLogin && (
              <PasswordField
                name="confirm"
                label={t("Confirmer le mot de passe")}
                value={f.confirm}
                onChange={set("confirm")}
                autoComplete="new-password"
              />
            )}

            <p className="form-error" role="alert">{error}</p>

            <button type="submit" className="gold-btn wide" disabled={busy}>
              {busy ? t("Veuillez patienter…") : isLogin ? t("Se connecter") : t("Créer mon compte")}
            </button>
          </form>

          <div className="auth-links">
            {isLogin ? (
              <>
                <p>
                  {t("Pas encore de compte ?")}{" "}
                  <button type="button" className="link-btn" onClick={() => switchMode("register")}>
                    {t("Créer un compte")}
                  </button>
                </p>
                <p>
                  {t("Mot de passe oublié ?")}{" "}
                  <button type="button" className="link-btn" onClick={onWhatsApp}>
                    {t("Contactez-nous sur WhatsApp")}
                  </button>
                </p>
              </>
            ) : (
              <p>
                {t("Tu as déjà un compte ?")}{" "}
                <button type="button" className="link-btn" onClick={() => switchMode("login")}>
                  {t("Se connecter")}
                </button>
              </p>
            )}
          </div>
        </section>
      </div>

      <button type="button" className="wa-fab" onClick={onWhatsApp}>
        <span aria-hidden="true">💬</span> {t("Contact WhatsApp")}
      </button>
    </div>
  );
}
