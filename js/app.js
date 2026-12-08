"use strict";
/* Écrans de l'application (annuaire, fiche, quiz, chiffres), navigation et démarrage. */

const view = document.getElementById("view");
const state = { q: "", province: "", genre: "", carteSel: "" };

function card(s) {
  const t = T();
  return `<a class="card" href="#senateur-${esc(s.id)}">
    <img src="${esc(photoUrl(s, true))}" alt="${esc(t.photoAlt(personName(s)))}" loading="lazy" width="480" height="307">
    <div class="body"><span class="tag">${esc(titleOf(s))}</span>
      ${s.fonction ? `<span class="fonction">${esc(s.fonction)}</span>` : ""}
      <span class="nom">${esc(personName(s))}</span><span class="prov">${esc(t.province)} : ${esc(provName(s.province))}</span></div></a>`;
}

/* ---------- Annuaire ---------- */
function renderAnnuaire() {
  const t = T();
  const provOpts = DATA.provinces.map((p) => `<option value="${esc(p)}" ${p === state.province ? "selected" : ""}>${esc(provName(p))}</option>`).join("");
  view.innerHTML = `<h1>${esc(t.dirTitle)}</h1>
    <div class="filters">
      <input id="q" type="search" placeholder="${esc(t.search)}" value="${esc(state.q)}" aria-label="${esc(t.search)}">
      <select id="fp" aria-label="${esc(t.province)}"><option value="">${esc(t.allProv)}</option>${provOpts}</select>
      <select id="fg" aria-label="${esc(t.allGender)}">
        <option value="">${esc(t.allGender)}</option>
        <option value="F" ${state.genre === "F" ? "selected" : ""}>${esc(t.women)}</option>
        <option value="M" ${state.genre === "M" ? "selected" : ""}>${esc(t.men)}</option>
      </select>
    </div>
    <section id="favs"></section>
    <p class="count" id="count" aria-live="polite"></p>
    <div class="grid" id="grid"></div>`;
  const draw = () => {
    const q = norm(state.q);
    const list = DATA.senateurs.filter((s) =>
      (!q || norm([s.nom, s.nom_ar, s.province, PROV_AR[s.province], s.fonction].join(" ")).includes(q)) &&
      (!state.province || s.province === state.province) &&
      (!state.genre || s.genre === state.genre));
    // « Mes sénateurs » en tête, seulement quand aucun filtre n'est actif.
    const f = favs(), mine = DATA.senateurs.filter((s) => f.has(s.id));
    document.getElementById("favs").innerHTML = mine.length && !q && !state.province && !state.genre
      ? `<h2>★ ${esc(t.myFavs)}</h2><div class="grid">${mine.map(card).join("")}</div><hr>` : "";
    document.getElementById("grid").innerHTML = list.map(card).join("") || `<p class="muted">${esc(t.noResult)}</p>`;
    document.getElementById("count").textContent = t.results(list.length);
  };
  document.getElementById("q").addEventListener("input", (e) => { state.q = e.target.value; draw(); });
  document.getElementById("fp").addEventListener("change", (e) => { state.province = e.target.value; draw(); });
  document.getElementById("fg").addEventListener("change", (e) => { state.genre = e.target.value; draw(); });
  draw();
}

/* ---------- Fiche ---------- */
function renderFiche(id) {
  const t = T(), s = DATA.senateurs.find((x) => x.id === id);
  if (!s) { view.innerHTML = `<a class="back" href="#annuaire">${esc(t.back)}</a><p>${esc(t.notFound)}</p>`; return; }
  const collegues = DATA.senateurs.filter((x) => x.province === s.province && x.id !== s.id);
  const url = BASE() + "#senateur-" + s.id;
  const texte = t.shareText(forText(s));
  const bio = LANG === "ar" && s.bio_ar ? s.bio_ar : s.bio;
  const fav = favs().has(s.id);
  view.innerHTML = `<a class="back" href="#annuaire">${esc(t.back)}</a>
    <article class="fiche">
      <img src="${esc(photoUrl(s))}" alt="${esc(t.photoAlt(personName(s)))}" width="1080" height="685">
      <div class="bandeau">
        <span class="tag">${esc(titleOf(s))}</span>
        <h1 class="nomj">${esc(personName(s))}</h1>
        ${LANG === "ar" && s.nom_ar ? `<p class="nom-lat">${esc(s.nom)}</p>` : ""}
        <a class="provb" href="#carte-${pslug(s.province)}">${esc(t.province)} : ${esc(provName(s.province))}</a>
        ${s.fonction || s.commission ? `<dl class="infos">
          ${s.fonction ? `<dt>${esc(t.fonction)}</dt><dd>${esc(s.fonction)}</dd>` : ""}
          ${s.commission ? `<dt>${esc(t.commission)}</dt><dd>${esc(s.commission)}</dd>` : ""}</dl>` : ""}
        ${bio ? `<p class="bio">${esc(bio)}</p>` : ""}
        ${/^https?:\/\//.test(s.lien || "") ? `<p><a class="lien" href="${esc(s.lien)}" target="_blank" rel="noopener">${esc(t.lien)} ↗</a></p>` : ""}
        ${s.aVerifier ? `<p class="note">${esc(s.aVerifier)}</p>` : ""}
        <div class="actions">
          <button class="btn p" id="share-img">${esc(t.shareImg)}</button>
          <a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texte + " " + url)}">${esc(t.whatsapp)}</a>
          <button class="btn s" id="share">${esc(t.share)}</button>
          <button class="btn s fav${fav ? " on" : ""}" id="fav" aria-pressed="${fav}">${esc(fav ? t.following : t.follow)}</button>
        </div>
      </div>
    </article>
    ${collegues.length ? `<h2>${esc(t.alsoIn(provName(s.province)))}</h2><div class="grid">${collegues.map(card).join("")}</div>` : ""}`;
  document.getElementById("share").addEventListener("click", async () => {
    if (navigator.share && !isNative) { try { await navigator.share({ title: personName(s), text: texte, url }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    if (isNative && CAP.Share) { try { await CAP.Share.share({ title: personName(s), text: texte, url }); return; } catch (_) { return; } }
    try { await navigator.clipboard.writeText(url); toast(t.linkCopied); } catch (_) { toast(url); }
  });
  document.getElementById("share-img").addEventListener("click", async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try { await shareCanvas(await posterSenateur(s), texte + " " + url, "senateur-" + s.id); } catch (_) { toast(t.imgFail); }
    b.disabled = false;
  });
  document.getElementById("fav").addEventListener("click", (e) => {
    const on = toggleFav(s.id), b = e.currentTarget;
    b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); b.textContent = on ? t.following : t.follow;
  });
}

/* ---------- Quiz ---------- */
let quiz = null;
const quizCfg = { level: store.get("quiz-level") || "medium", scope: store.get("quiz-scope") || "" };

// Les 4 provinces les plus proches (centres sur la carte), pour le mode « ma province et ses voisines »
// et pour des fausses réponses plausibles.
function nearestProvinces(p, n) {
  const c = CARTE.provinces.find((x) => x.nom === p); if (!c) return [];
  return CARTE.provinces.filter((x) => x.nom !== p).sort((a, b) => Math.hypot(a.cx - c.cx, a.cy - c.cy) - Math.hypot(b.cx - c.cx, b.cy - c.cy)).slice(0, n).map((x) => x.nom);
}
// Ressemblance de deux élus (pour le niveau difficile) : mots du nom en commun et même province.
const likeness = (a, b) => a.nom.toLowerCase().split(/[\s-]+/).filter((w) => b.nom.toLowerCase().split(/[\s-]+/).includes(w)).length * 2 + (a.province === b.province ? 1 : 0);

function nameChoices(s, level) {
  let pool = DATA.senateurs.filter((x) => x.id !== s.id);
  if (level !== "easy") pool = pool.filter((x) => x.genre === s.genre);
  if (level === "hard") pool = shuffle(pool).sort((a, b) => likeness(s, b) - likeness(s, a)).slice(0, 6);
  return shuffle([s, ...shuffle(pool).slice(0, 3)]).map((x) => ({ v: x.id, label: personName(x) }));
}
function provinceChoices(s, level) {
  const pool = level === "easy" ? shuffle(DATA.provinces.filter((p) => p !== s.province)).slice(0, 3)
    : shuffle(nearestProvinces(s.province, level === "hard" ? 3 : 8)).slice(0, 3);
  return shuffle([s.province, ...pool]).map((p) => ({ v: p, label: provName(p) }));
}

function newQuiz() {
  const scopeProv = quizCfg.scope && DATA.provinces.includes(quizCfg.scope) ? quizCfg.scope : "";
  const zone = scopeProv ? new Set([scopeProv, ...nearestProvinces(scopeProv, 4)]) : null;
  const picks = shuffle(DATA.senateurs.filter((s) => !zone || zone.has(s.province))).slice(0, 10);
  quiz = { i: 0, score: 0, level: quizCfg.level, total: picks.length, questions: picks.map((s, k) => k % 2 === 0
    ? { s, type: "nom", answer: s.id, options: nameChoices(s, quizCfg.level) }
    : { s, type: "province", answer: s.province, options: provinceChoices(s, quizCfg.level) }) };
}

function renderQuiz() {
  const t = T();
  if (!quiz) {
    const best = store.get("quiz-best-" + quizCfg.level);
    const mine = store.get("ma-province");
    const scopeOpts = [`<option value="">${esc(t.scopeAll)}</option>`]
      .concat(DATA.provinces.map((p) => `<option value="${esc(p)}" ${p === quizCfg.scope ? "selected" : ""}>${esc(t.scopeNear(provName(p)))}${p === mine ? " 📍" : ""}</option>`)).join("");
    view.innerHTML = `<div class="quiz center"><h1>${esc(t.quizTitle)}</h1>
      <p>${esc(t.quizIntro(10))}</p>
      <div class="seg" role="radiogroup" aria-label="${esc(t.level)}">${["easy", "medium", "hard"].map((l) =>
        `<button role="radio" aria-checked="${l === quizCfg.level}" class="${l === quizCfg.level ? "on" : ""}" data-l="${l}">${esc(t.levels[l])}</button>`).join("")}</div>
      <label class="scope">${esc(t.scope)}<select id="scope">${scopeOpts}</select></label>
      ${best !== null ? `<p class="muted">${esc(t.best(best, 10))}</p>` : ""}
      <button class="btn p" id="start">${esc(t.start)}</button></div>`;
    view.querySelectorAll(".seg button").forEach((b) => b.onclick = () => { quizCfg.level = b.dataset.l; store.set("quiz-level", b.dataset.l); renderQuiz(); });
    document.getElementById("scope").onchange = (e) => { quizCfg.scope = e.target.value; store.set("quiz-scope", e.target.value); };
    document.getElementById("start").onclick = () => { newQuiz(); renderQuiz(); };
    return;
  }
  if (quiz.i >= quiz.total) return renderQuizEnd();
  const q = quiz.questions[quiz.i], st = forText(q.s);
  view.innerHTML = `<div class="quiz">
    <p class="muted">${esc(t.qOf(quiz.i + 1, quiz.total, quiz.score))} · ${esc(t.levels[quiz.level])}</p>
    <div class="progress"><i style="width:${(quiz.i / quiz.total) * 100}%"></i></div>
    <img class="q-img" src="${esc(photoUrl(q.s, true))}" alt="${esc(t.quizImgAlt)}">
    <h2>${esc(q.type === "nom" ? t.who(st) : t.whichProv(LANG === "ar" ? st : q.s))}</h2>
    <div class="choices">${q.options.map((o) => `<button class="choice" data-o="${esc(o.v)}">${esc(o.label)}</button>`).join("")}</div>
    <div id="next" class="center" style="margin-top:14px"></div></div>`;
  view.querySelectorAll(".choice").forEach((b) => b.addEventListener("click", () => {
    const ok = b.dataset.o === q.answer;
    if (ok) quiz.score++;
    view.querySelectorAll(".choice").forEach((c) => { c.disabled = true; if (c.dataset.o === q.answer) c.classList.add("ok"); });
    if (!ok) b.classList.add("ko");
    const good = q.options.find((o) => o.v === q.answer).label;
    document.getElementById("next").innerHTML = `<p>${ok ? esc(t.bravo) : `${esc(t.answer)} <b>${esc(good)}</b>`} — <a href="#senateur-${esc(q.s.id)}">${esc(t.seeFiche)}</a></p>
      <button class="btn p" id="nx">${esc(quiz.i + 1 < quiz.total ? t.next : t.seeResult)}</button>`;
    const nx = document.getElementById("nx");
    nx.focus();
    nx.onclick = () => { quiz.i++; renderQuiz(); scrollTo(0, 0); };
  }));
}

function renderQuizEnd() {
  const t = T(), key = "quiz-best-" + quiz.level;
  const best = Math.max(quiz.score, Number(store.get(key) || 0));
  store.set(key, best);
  const ratio = quiz.score / quiz.total;
  const msg = ratio >= 0.8 ? t.msgHigh : ratio >= 0.5 ? t.msgMid : t.msgLow;
  view.innerHTML = `<div class="quiz center"><h1>${esc(t.result)}</h1>
    <div class="score-big">${quiz.score} / ${quiz.total}</div><p>${esc(msg)}</p>
    <p class="muted">${esc(t.levels[quiz.level])} · ${esc(t.best(best, quiz.total))}</p>
    <div class="actions" style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
      <button class="btn p" id="again">${esc(t.again)}</button>
      <button class="btn wa" id="challenge">${esc(t.challenge)}</button>
    </div></div>`;
  document.getElementById("again").onclick = () => { newQuiz(); renderQuiz(); };
  document.getElementById("challenge").onclick = async (e) => {
    e.currentTarget.disabled = true;
    await shareCanvas(posterScore(quiz.score, quiz.total), t.challengeText(quiz.score, quiz.total) + " " + BASE() + "#quiz", "quiz-score");
    e.currentTarget.disabled = false;
  };
}

/* ---------- Statistiques ---------- */
function renderStats() {
  const t = T(), S = DATA.senateurs, f = S.filter((s) => s.genre === "F").length, m = S.length - f;
  const bp = byProvince();
  const rows = DATA.provinces.map((p) => ({ p, n: (bp[p] || []).length, f: (bp[p] || []).filter((s) => s.genre === "F").length }))
    .sort((a, b) => b.n - a.n || a.p.localeCompare(b.p));
  const max = rows[0].n;
  view.innerHTML = `<h1>${esc(t.statsTitle)}</h1>
    <div class="kpis">
      <div class="kpi"><b>${S.length}</b><span>${esc(t.kElus)}</span></div>
      <div class="kpi"><b>${DATA.provinces.length}</b><span>${esc(t.kProv)}</span></div>
      <div class="kpi"><b>${Math.round((f / S.length) * 100)} %</b><span>${esc(t.kWomen)}</span></div>
    </div>
    <h2>${esc(t.gender)}</h2>
    <div class="split" role="img" aria-label="${f} ${esc(t.nWomen)}, ${m} ${esc(t.nMen)}">
      <div class="f" style="flex:${f}"></div><div class="m" style="flex:${m}"></div></div>
    <div class="split-leg"><span>■ <b style="color:var(--rouge)">${f}</b> ${esc(t.nWomen)}</span><span><b style="color:var(--bleu)">${m}</b> ${esc(t.nMen)} ■</span></div>
    <h2>${esc(t.byProv)}</h2>
    <p class="muted" style="font-size:.85rem">${esc(t.byProvHelp)}</p>
    <div class="bars">${rows.map((r) => `<a class="bar" href="#carte-${pslug(r.p)}">
      <span>${esc(provName(r.p))}</span>
      <span class="t" style="width:${(r.n / max) * 100}%">${r.f ? `<i class="f" style="flex:${r.f}"></i>` : ""}${r.n - r.f ? `<i class="m" style="flex:${r.n - r.f}"></i>` : ""}</span>
      <b>${r.n}</b></a>`).join("")}</div>
    <p class="muted" style="font-size:.8rem;margin-top:16px">${esc(t.statsNote(S.length))} ${DATA.version ? esc(t.dataDate(fmtDate(DATA.version))) : ""}</p>`;
}

/* ---------- Langue, navigation ---------- */
function applyLang() {
  const t = T();
  document.documentElement.lang = LANG; document.documentElement.dir = t.dir;
  document.title = t.appName + (LANG === "ar" ? " — تشاد" : " — Tchad");
  document.getElementById("app-name").textContent = t.appName;
  document.getElementById("app-sub").textContent = t.subtitle(DATA.senateurs.length, DATA.provinces.length);
  document.querySelectorAll(".tabs a").forEach((a) => (a.textContent = t.tabs[a.dataset.tab]));
  document.getElementById("foot").textContent = t.footer;
  const lb = document.getElementById("lang");
  lb.textContent = t.langBtn; lb.setAttribute("aria-label", t.langLabel); lb.lang = LANG === "ar" ? "fr" : "ar";
}

function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || "annuaire";
  const m = h.match(/^(senateur|carte)[-/](.+)$/);
  const tab = m ? m[1] : h, arg = m ? m[2] : "";
  const active = tab === "senateur" ? "annuaire" : tab;
  document.querySelectorAll(".tabs a").forEach((a) => a.classList.toggle("on", a.dataset.tab === active));
  if (tab === "senateur") renderFiche(arg);
  else if (tab === "carte") renderCarte(arg ? (DATA.provinces.find((p) => pslug(p) === pslug(arg)) || "") : undefined);
  else if (tab === "quiz") renderQuiz();
  else if (tab === "stats") renderStats();
  else renderAnnuaire();
  if (tab !== "annuaire") scrollTo(0, 0);
}
const quizRunning = () => quiz && quiz.i < quiz.total && location.hash.startsWith("#quiz");

document.getElementById("lang").addEventListener("click", () => {
  LANG = LANG === "ar" ? "fr" : "ar"; store.set("lang", LANG);
  applyLang(); route();
});

loadData()
  .then(() => {
    applyLang(); addEventListener("hashchange", route); route();
    // Mise à jour des données en arrière-plan (sans interrompre une partie de quiz en cours).
    checkRemoteData().then((changed) => { if (!changed) return; applyLang(); if (!quizRunning()) route(); toast(T().updated); });
  })
  .catch(() => { view.innerHTML = `<p>${esc(T().loadFail)}</p>`; });

/* ---------- App Android ---------- */
// La touche Retour revient à l'écran précédent, et ne quitte l'app que depuis le premier écran.
if (CAP.App) CAP.App.addListener("backButton", ({ canGoBack }) => (canGoBack ? history.back() : CAP.App.exitApp()));
// Icônes claires dans la barre d'état quand la page passe dessous (fond bleu), sombres sinon.
function syncStatusBar() {
  if (!CAP.SystemBars) return;
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;visibility:hidden;height:var(--sat)";
  document.body.appendChild(probe);
  const underBar = probe.getBoundingClientRect().height > 0;
  probe.remove();
  CAP.SystemBars.setStyle({ style: underBar ? "DARK" : "LIGHT", bar: "StatusBar" }).catch(() => {});
  CAP.SystemBars.setStyle({ style: "LIGHT", bar: "NavigationBar" }).catch(() => {});
}
if (CAP.SystemBars) { syncStatusBar(); setTimeout(syncStatusBar, 800); addEventListener("resize", syncStatusBar); }

// Pas de service worker dans un cadre (hébergement claude.ai, où il est refusé) ni dans l'app Android (fichiers déjà locaux).
if ("serviceWorker" in navigator && location.protocol.startsWith("http") && window.self === window.top && !window.Capacitor) {
  // Quand une nouvelle version du site s'installe, on recharge une fois pour l'afficher tout de suite
  // (pas au tout premier chargement, où aucune ancienne version n'était active).
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").then((r) => r.update()).catch(() => {}));
}
