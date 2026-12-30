import React from "react";
import {
  YEAR,
  MONTHS,
  BUDGET_SECTIONS,
  WEEKDAYS,
  monthGrid,
  monthName,
  prevLabel,
  budgetTotals,
  fmt,
} from "./data.js";
import { useLang } from "./i18n.jsx";

/* ---------- Petits composants communs ---------- */

export function SheetHeader({ children }) {
  const { t } = useLang();
  return (
    <header className="sheet-head">
      <div className="brand">{t("MON PLANNER")} {YEAR}</div>
      {children}
    </header>
  );
}

export function SaveBar({ status, updatedAt, onSave, errorText }) {
  // status : "clean" | "dirty" | "saving" | "saved" | "error"
  const { t, lang } = useLang();
  const label =
    status === "saving" ? t("Enregistrement…") : status === "saved" ? t("Enregistré ✓") : t("Enregistrer");
  const note =
    status === "error"
      ? errorText || t("Échec : le serveur ne répond pas.")
      : status === "dirty"
      ? t("Modifications non enregistrées")
      : updatedAt
      ? `${t("Dernier enregistrement :")} ${new Date(updatedAt).toLocaleString(lang === "en" ? "en-GB" : "fr-FR", {
          dateStyle: "short",
          timeStyle: "short",
        })}`
      : "";
  return (
    <div className="savebar">
      <span className={`save-note ${status}`}>{note}</span>
      <button
        type="button"
        className={`save-btn ${status}`}
        onClick={onSave}
        disabled={status === "saving" || status === "clean" || status === "saved"}
      >
        {label}
      </button>
    </div>
  );
}

export function Box({ title, children, className = "" }) {
  return (
    <section className={`box ${className}`}>
      <h3 className="box-title">{title}</h3>
      {children}
    </section>
  );
}

function Lines({ value, onChange, rows = 4, placeholder = "" }) {
  return (
    <textarea
      className="lines"
      rows={rows}
      value={value ?? ""}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/* ---------- Couverture ---------- */

export function Cover({ onOpenMonth, onGoals, onYear }) {
  const { t, lang } = useLang();
  const today = new Date();
  const month = MONTHS[today.getFullYear() === YEAR ? today.getMonth() : 0];
  const daysLeft = Math.ceil((Date.UTC(YEAR, 0, 1) - today.getTime()) / 86400000);
  const countdown = daysLeft > 0
    ? lang === "en" ? `${daysLeft} day${daysLeft === 1 ? "" : "s"} until 2027 ✨` : `Plus que ${daysLeft} jour${daysLeft === 1 ? "" : "s"} avant 2027 ✨`
    : t("Chaque petit pas compte.");
  return (
    <div className="home-hero">
      <div className="home-cover-frame">
        <img className="home-cover" src="/cover.jpg" alt={t("Mon Planner 2027 — Mes objectifs, mon budget, ma vie")} />
      </div>
      <div className="home-copy">
        <h1 className="home-title">{lang === "en" ? "My Planner 2027" : "Mon planner 2027"}</h1>
        <p className="home-slogan">{t("Mes objectifs, mon budget, ma vie")}</p>
        <p className="home-countdown">{countdown}</p>
        <div className="home-actions">
          <button type="button" className="gold-btn" onClick={() => onOpenMonth(month)}>
            {lang === "en" ? `Open ${monthName(month, lang)}` : `Ouvrir ${monthName(month, lang).toLowerCase()}`}
          </button>
          <button type="button" className="ghost-btn" onClick={onGoals}>{t("Écrire mes 5 objectifs")}</button>
          <button type="button" className="ghost-btn" onClick={onYear}>{t("Mon année")} {YEAR}</button>
        </div>
        <p className="home-signoff">{t("Organise ton année, apaise ton esprit")}</p>
      </div>
    </div>
  );
}

export function YearOverview({ onOpenMonth }) {
  const { t, lang } = useLang();
  return (
    <section className="year-overview">
      <SheetHeader>
        <h1 className="title">{t("Mon année")} {YEAR}</h1>
        <p className="year-slogan">{t("Clique sur un mois pour ouvrir ses objectifs et son budget.")}</p>
      </SheetHeader>
      <div className="year-grid">
        {MONTHS.map((month) => (
          <a key={month.id} className="year-month" href={`#/${month.id}_mois`} onClick={(e) => { e.preventDefault(); onOpenMonth(month); }}>
            <h2>{monthName(month, lang)}</h2>
            <table aria-label={monthName(month, lang)}>
              <thead><tr>{WEEKDAYS[lang].map((day, i) => <th key={i}>{day}</th>)}</tr></thead>
              <tbody>{monthGrid(month.index).map((week, wi) => (
                <tr key={wi}>{week.map((day, di) => {
                  const holiday = day && month.holidays.find(([holidayDay]) => holidayDay === day);
                  return <td key={di} className={holiday ? "year-holiday" : ""} title={holiday ? holiday[lang === "en" ? 2 : 1] : undefined}>{day}</td>;
                })}</tr>
              ))}</tbody>
            </table>
          </a>
        ))}
      </div>
    </section>
  );
}

/* ---------- Mes objectifs de l'année ---------- */

function celebration() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 60; i += 1) {
    const piece = document.createElement("i");
    piece.className = "goal-confetti";
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = ["#d4a62a", "#f6c6cc", "#8a3b22"][i % 3];
    piece.style.animationDelay = `${Math.random() * 0.5}s`;
    document.body.append(piece);
    window.setTimeout(() => piece.remove(), 3000);
  }
}

export function Objectifs({ data, set }) {
  const { t } = useLang();
  const objectifs = data.objectifs || ["", "", "", "", ""];
  const objectifsFaits = Array.from({ length: 5 }, (_, i) => Boolean(data.objectifs_faits?.[i]));
  const setObj = (i, v) => {
    const next = [...objectifs];
    next[i] = v;
    set("objectifs", next);
  };
  const setFait = (i, fait) => {
    const next = [...objectifsFaits];
    next[i] = fait;
    set("objectifs_faits", next);
    if (fait) celebration();
  };
  return (
    <>
      <SheetHeader>
        <h1 className="title">
          {t("Mes objectifs")}
          <small>{t("de l’année")} {YEAR}</small>
        </h1>
      </SheetHeader>

      <Box title={t("Mes 5 objectifs")}>
        <p className="goal-hint">{t("Coche un objectif quand tu l’as atteint.")}</p>
        <progress className="goal-progress" max="5" value={objectifsFaits.filter(Boolean).length} aria-label={t("Progression des objectifs")} />
        <ol className="goals">
          {objectifs.map((o, i) => (
            <li key={i}>
              <span className="num">{i + 1}</span>
              <input
                className="goal-text"
                type="text"
                value={o}
                onChange={(e) => setObj(i, e.target.value)}
                aria-label={`${t("Objectif")} ${i + 1}`}
              />
              <input
                className="goal-check"
                type="checkbox"
                checked={objectifsFaits[i]}
                onChange={(e) => setFait(i, e.target.checked)}
                aria-label={`${t("Objectif")} ${i + 1} — ${t("Atteint")}`}
              />
            </li>
          ))}
        </ol>
      </Box>

      <Box title={`${t("Ma vision pour")} ${YEAR}`}>
        <Lines rows={5} value={data.vision} onChange={(v) => set("vision", v)} />
      </Box>

      <Box title={t("Regard sur 2026")}>
        <div className="two">
          <div>
            <h4 className="sub">{t("Ce que j’ai aimé")}</h4>
            <Lines rows={5} value={data.aime} onChange={(v) => set("aime", v)} />
          </div>
          <div>
            <h4 className="sub">{t("Ce que je n’ai pas aimé")}</h4>
            <Lines rows={5} value={data.pas_aime} onChange={(v) => set("pas_aime", v)} />
          </div>
        </div>
      </Box>

      <p className="quote">{t("Chaque petit pas compte.")}</p>
    </>
  );
}

/* ---------- Page mois : objectif ---------- */

export function MoisPage({ month, data, set }) {
  const { t, lang } = useLang();
  const weeks = monthGrid(month.index);
  const holidayDays = new Set(month.holidays.map(([d]) => d));
  const important = new Set(data.jours_importants || []);
  const name = monthName(month, lang);
  const toggleDay = (d) => {
    const next = new Set(important);
    next.has(d) ? next.delete(d) : next.add(d);
    set("jours_importants", [...next].sort((a, b) => a - b));
  };
  const hol = month.holidays.map(([d, fr, en]) => `${d} ${lang === "en" ? en : fr}`).join(" · ");
  return (
    <>
      <SheetHeader>
        <h1 className="title month">{name}</h1>
        <div className="pill">{t("OBJECTIF DU MOIS")}</div>
        <p className="holidays">
          {month.holidays.length === 0 ? t("Aucun jour férié ce mois-ci") : `${t("Jours fériés :")} ${hol}`}
        </p>
      </SheetHeader>

      <div className="top-grid">
        <table className="cal" aria-label={`${t("Calendrier")} ${name} ${YEAR}`}>
          <thead>
            <tr>
              {WEEKDAYS[lang === "en" ? "en" : "fr"].map((d, i) => (
                <th key={i}>{d}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((w, wi) => (
              <tr key={wi}>
                {w.map((d, di) => (
                  <td key={di}>
                    {d && (
                      <button
                        type="button"
                        className={`day ${holidayDays.has(d) ? "hol" : ""} ${important.has(d) ? "imp" : ""}`}
                        onClick={() => toggleDay(d)}
                        title={important.has(d) ? t("Retirer des dates importantes") : t("Marquer comme date importante")}
                      >
                        {d}
                      </button>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <Box title={t("Mon objectif du mois")}>
          <Lines rows={7} value={data.objectif} onChange={(v) => set("objectif", v)} />
        </Box>
      </div>
      {month.moon && <p className="foot-note">{t("≈ date à confirmer selon l’observation de la lune")}</p>}

      <Box title={`${t("Regard sur")} ${prevLabel(month, lang)}`}>
        <div className="two">
          <div>
            <h4 className="sub">{t("Ce que j’ai aimé")}</h4>
            <Lines rows={4} value={data.aime} onChange={(v) => set("aime", v)} />
          </div>
          <div>
            <h4 className="sub">{t("Ce que je n’ai pas aimé")}</h4>
            <Lines rows={4} value={data.pas_aime} onChange={(v) => set("pas_aime", v)} />
          </div>
        </div>
      </Box>

      <Box title={t("Ce que j’aimerais améliorer ce mois-ci")}>
        <Lines rows={3} value={data.ameliorer} onChange={(v) => set("ameliorer", v)} />
      </Box>

      <div className="two">
        <Box title={t("Mes projets du mois")}>
          <Lines rows={5} value={data.projets} onChange={(v) => set("projets", v)} />
        </Box>
        <Box title={t("Dates importantes")}>
          <Lines rows={5} value={data.dates} onChange={(v) => set("dates", v)} />
        </Box>
      </div>
    </>
  );
}

/* ---------- Page mois : budget et bilan ---------- */

/* Champ « montant » : n’accepte que des chiffres et un seul séparateur décimal */
export const cleanNum = (v) => {
  const x = String(v ?? "").replace(/[^0-9.,]/g, "").slice(0, 15);
  const i = x.search(/[.,]/);
  return i < 0 ? x : x.slice(0, i + 1) + x.slice(i + 1).replace(/[.,]/g, "");
};

function NumInput({ value, onChange, ...rest }) {
  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      pattern="[0-9]*[.,]?[0-9]*"
      placeholder="0"
      className="r"
      value={value ?? ""}
      onChange={(e) => onChange(cleanNum(e.target.value))}
      onKeyDown={(e) => {
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !/[0-9.,]/.test(e.key)) e.preventDefault();
      }}
      {...rest}
    />
  );
}

function MoneyTable({ section, rows, setRows, total }) {
  const { t } = useLang();
  const list = Array.from({ length: Math.max(section.rows, rows?.length || 0) }, (_, i) => rows?.[i] || {});
  const setCell = (i, k, v) => {
    const next = list.map((r) => ({ ...r }));
    next[i][k] = v;
    setRows(next);
  };
  return (
    <Box title={t(section.title)} className="money">
      <table className="money-table">
        <thead>
          <tr>
            <th>{t(section.first)}</th>
            <th className="r">{t("Montant")}</th>
          </tr>
        </thead>
        <tbody>
          {list.map((r, i) => (
            <tr key={i}>
              <td>
                <input
                  type="text"
                  value={r.label ?? ""}
                  onChange={(e) => setCell(i, "label", e.target.value)}
                  aria-label={`${t(section.title)} ${t("ligne")} ${i + 1}`}
                />
              </td>
              <td>
                <NumInput
                  value={r.montant}
                  onChange={(v) => setCell(i, "montant", v)}
                  aria-label={`${t(section.title)} ${t("montant")} ${i + 1}`}
                />
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>{t("Total")}</td>
            <td className="r">{fmt(total)}</td>
          </tr>
        </tfoot>
      </table>
      <button type="button" className="add-row" onClick={() => setRows([...list, {}])}>
        {t("+ ajouter une ligne")}
      </button>
    </Box>
  );
}

export function BudgetPage({ month, data, set }) {
  const { t, lang } = useLang();
  const tot = budgetTotals(data);
  const totals = { revenus: tot.revenus, fixes: tot.fixes, variables: tot.variables, loisirs: tot.loisirs, epargne: tot.epargne };
  return (
    <>
      <SheetHeader>
        <h1 className="title month">{monthName(month, lang)}</h1>
        <div className="pill">{t("BUDGET ET BILAN")}</div>
      </SheetHeader>

      <div className="two">
        <div className="stack">
          {BUDGET_SECTIONS.slice(0, 2).map((s) => (
            <MoneyTable key={s.id} section={s} rows={data[s.id]} setRows={(v) => set(s.id, v)} total={totals[s.id]} />
          ))}
        </div>
        <div className="stack">
          {BUDGET_SECTIONS.slice(2, 4).map((s) => (
            <MoneyTable key={s.id} section={s} rows={data[s.id]} setRows={(v) => set(s.id, v)} total={totals[s.id]} />
          ))}
          <MoneyTable
            section={BUDGET_SECTIONS[4]}
            rows={data.epargne}
            setRows={(v) => set("epargne", v)}
            total={totals.epargne}
          />
        </div>
      </div>

      <div className="two">
        <Box title={t("Épargne du mois")}>
          <label className="row-field">
            <span>{t("Prévu ce mois")}</span>
            <NumInput value={data.prevu} onChange={(v) => set("prevu", v)} />
          </label>
          <label className="row-field">
            <span>{t("Mis de côté")}</span>
            <NumInput value={data.mis_de_cote} onChange={(v) => set("mis_de_cote", v)} />
          </label>
        </Box>
        <section className={`reste ${tot.reste < 0 ? "neg" : ""}`}>
          <span>{t("TOTAL RESTE À VIVRE")}</span>
          <strong>{fmt(tot.reste)}</strong>
          <small>{t("Revenus − charges − loisirs − épargne mise de côté")}</small>
        </section>
      </div>

      <Box title={t("Bilan du mois")}>
        <h4 className="sub">{t("Ce qui a marché")}</h4>
        <Lines rows={3} value={data.marche} onChange={(v) => set("marche", v)} />
        <h4 className="sub">{t("Mon petit pas pour le mois prochain")}</h4>
        <Lines rows={3} value={data.petit_pas} onChange={(v) => set("petit_pas", v)} />
      </Box>
    </>
  );
}

/* ---------- Bilan de l'année ---------- */

export function BilanAnnee({ data, set }) {
  const { t } = useLang();
  return (
    <>
      <SheetHeader>
        <h1 className="title">
          {t("Bilan de l’année")}
          <small>{YEAR}</small>
        </h1>
      </SheetHeader>
      <Box title={t("Mes objectifs atteints")}>
        <Lines rows={5} value={data.atteints} onChange={(v) => set("atteints", v)} />
      </Box>
      <Box title={t("Ce que j’ai aimé chez moi cette année")}>
        <Lines rows={4} value={data.aime_moi} onChange={(v) => set("aime_moi", v)} />
      </Box>
      <Box title={t("Ce que je veux améliorer en 2028")}>
        <Lines rows={4} value={data.ameliorer} onChange={(v) => set("ameliorer", v)} />
      </Box>
      <Box title={t("Ma plus grande fierté de l’année")}>
        <Lines rows={4} value={data.fierte} onChange={(v) => set("fierte", v)} />
      </Box>
      <Box title={t("Mon mot pour 2028")}>
        <input
          type="text"
          className="big-word"
          value={data.mot ?? ""}
          onChange={(e) => set("mot", e.target.value)}
        />
      </Box>
    </>
  );
}

/* ---------- Notes ---------- */

export function Notes({ data, set }) {
  const { t } = useLang();
  return (
    <>
      <SheetHeader>
        <h1 className="title">{t("Notes")}</h1>
      </SheetHeader>
      <Lines rows={26} value={data.notes} onChange={(v) => set("notes", v)} />
    </>
  );
}

/* ---------- Pages « conseils » et « guide » (statiques, pages 14 et 15 du PDF) ---------- */

export function ConseilsPage() {
  const { t } = useLang();
  const tips = [
    [
      t("Répondre trop tard"),
      t("Un client intéressé peut rapidement se tourner vers un autre vendeur s’il n’obtient pas de réponse."),
      [t("Répondre rapidement."), t("Accueillir chaque client poliment."), t("Préparer des réponses aux questions fréquentes.")],
    ],
    [
      t("Donner des informations incomplètes"),
      t("Un client hésite lorsqu’il ne comprend pas exactement ce que tu proposes."),
      [t("Présenter clairement le produit et son prix."), t("Expliquer la livraison et le paiement."), t("Répondre simplement aux questions.")],
    ],
    [
      t("Ne pas faire de suivi"),
      t("Certains clients sont intéressés, mais ne passent pas immédiatement commande."),
      [t("Recontacter poliment les clients intéressés."), t("Éviter d’envoyer trop de messages."), t("Respecter leur décision.")],
    ],
  ];
  return (
    <>
      <header className="sheet-head">
        <div className="kicker">{t("CONSEILS POUR MIEUX VENDRE")}</div>
        <h1 className="title small upper">{t("Comment mieux convertir tes clients ?")}</h1>
      </header>
      <p className="para">
        {t("Recevoir des messages de clients intéressés, c’est une bonne chose. Mais savoir les accompagner jusqu’à la commande, c’est encore plus important.")}
      </p>
      {tips.map(([title, text, items], i) => (
        <section className="box tip" key={i}>
          <h3 className="tip-title">
            <span className="num small">{i + 1}</span>
            {title}
          </h3>
          <p className="tip-text">{text}</p>
          <h4 className="box-title mini">{t("CONSEILS :")}</h4>
          <ul className="bullets">
            {items.map((it) => (
              <li key={it}>{it}</li>
            ))}
          </ul>
        </section>
      ))}
      <section className="takeaway">
        <h4 className="box-title">{t("À RETENIR")}</h4>
        <p>{t("Une bonne vente ne dépend pas uniquement du produit. La manière dont tu communiques avec tes clients peut aussi faire la différence.")}</p>
      </section>
      <p className="closing">
        {t("Tu peux aller encore plus loin. Pour développer ton activité, tu as besoin des bonnes méthodes, des bons outils et d’une stratégie claire.")}
      </p>
    </>
  );
}

export function OpportunitePage({ onGuide }) {
  const { t } = useLang();
  const contents = [
    t("Trouver tes premiers clients sur Facebook, TikTok et WhatsApp."),
    t("Présenter ton produit et ton offre de façon claire et rassurante."),
    t("Répondre aux clients avec confiance, grâce à 20 scripts WhatsApp prêts à copier."),
    t("Gérer les hésitations (« c’est cher », « je vais réfléchir ») et relancer poliment."),
    t("Transformer une demande en commande, étape par étape."),
    t("Calculer ton prix et ta marge avant de dépenser en publicité."),
    t("Te faire payer par Mobile Money en sécurité et éviter les pièges courants."),
    t("Suivre tes ventes avec un plan d’action de 30 jours."),
  ];
  return (
    <>
      <header className="sheet-head">
        <div className="kicker">{t("UNE OPPORTUNITÉ POUR ALLER PLUS LOIN")}</div>
        <h1 className="title small upper">{t("Et si tu développais aussi ton activité en ligne ?")}</h1>
      </header>
      <p className="para">
        {t("Que tu commences à vendre sur Internet ou que tu aies déjà une activité, ce guide t’aide à trouver des clients et à mieux les accompagner jusqu’à la commande.")}
      </p>
      <p className="para">
        {t("Que tu vendes avec ton propre stock ou sans stock, découvre des méthodes simples et pratiques pour avancer.")}
      </p>

      <section className="guide-hero">
        <h2>{t("LE GUIDE DU VENDEUR DIGITAL")}</h2>
        <p>{t("Des méthodes simples pour trouver des clients et les transformer en commandes.")}</p>
      </section>

      <h4 className="list-head">{t("CONTENU DU GUIDE")}</h4>
      <ol className="guide-list">
        {contents.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>

      <section className="bonus-box">
        <span>{t("BONUS OFFERT")}</span>
        <h3>{t("20 IDÉES DE BUSINESS À LANCER AU CAMEROUN")}</h3>
        <p>{t("Un bonus pour découvrir différentes possibilités d’activités et trouver des idées adaptées à ses moyens et à ses objectifs.")}</p>
      </section>

      <section className="price-card">
        <s>7 900 FCFA</s>
        <strong>5 900 FCFA</strong>
        <small>{t("TARIF EXCEPTIONNEL RÉSERVÉ AUX ACHETEURS DU PLANNER 2027")}</small>
      </section>

      <p className="center">
        <button type="button" className="gold-btn cta" onClick={onGuide}>
          {t("DÉCOUVRIR LE GUIDE")} →
        </button>
      </p>
      <p className="closing">{t("Un guide numérique complémentaire à ton Planner 2027.")}</p>
    </>
  );
}
