"use strict";
/* Socle commun : utilitaires, langues (FR / AR), données et mise à jour à distance. */

/* ---------- Utilitaires ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pslug = (p) => String(p).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// Texte de recherche : sans accents ni signes diacritiques arabes, alif unifié, lettres latines et arabes conservées.
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ًͯ-ٰٟ]/g, "")
  .replace(/[آأإ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
  .toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, " ").trim();
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
  del(k) { try { localStorage.removeItem(k); } catch (_) {} },
  json(k, d) { try { return JSON.parse(this.get(k)) ?? d; } catch (_) { return d; } },
};
// Adresse publique de l'app (définie dans index.html), sinon l'adresse courante.
const BASE = () => window.APP_URL || location.href.split("#")[0];
const CAP = (window.Capacitor && window.Capacitor.Plugins) || {};
const isNative = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg; t.setAttribute("role", "status");
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}

/* ---------- Langues ---------- */
// Les textes arabes sont une première version, à faire relire par un arabophone (voir README).
const PROV_AR = {
  "Batha": "البطحاء", "Bahr el Gazel": "بحر الغزال", "Borkou": "بوركو", "Chari-Baguirmi": "شاري باقرمي",
  "Ennedi Est": "إنيدي الشرقية", "Ennedi Ouest": "إنيدي الغربية", "Guéra": "قيرا", "Hadjer-Lamis": "حجر لميس",
  "Kanem": "كانم", "Lac": "البحيرة", "Logone Occidental": "لوغون الغربي", "Logone Oriental": "لوغون الشرقي",
  "Mandoul": "ماندول", "Mayo-Kebbi Est": "مايو كيبي الشرقية", "Mayo-Kebbi Ouest": "مايو كيبي الغربية",
  "Moyen-Chari": "شاري الأوسط", "N'Djamena": "أنجمينا", "Ouaddaï": "وداي", "Salamat": "سلامات", "Sila": "سيلا",
  "Tandjilé": "تانجيلي", "Tibesti": "تيبستي", "Wadi Fira": "وادي فيرا",
};

const I18N = {
  fr: {
    dir: "ltr", appName: "Mes Sénateurs", subtitle: (n, p) => `Tchad · ${n} élus, ${p} provinces`, langBtn: "عربي", langLabel: "Lire en arabe",
    tabs: { annuaire: "Annuaire", carte: "Carte", quiz: "Quiz", stats: "Chiffres" },
    footer: "Initiative citoyenne d'information. Visuels et données : publications du Sénat du Tchad (décembre 2026). Ce site n'est pas le site officiel du Sénat.",
    loadFail: "Impossible de charger les données. Ouvrez l'application via un serveur web (voir README).",
    dirTitle: "Annuaire des sénateurs", search: "Rechercher un nom ou une province…", allProv: "Toutes les provinces",
    allGender: "Femmes et hommes", women: "Sénateures", men: "Sénateurs", results: (n) => `${n} résultat${n > 1 ? "s" : ""}`,
    noResult: "Aucun résultat.", myFavs: "Mes sénateurs", province: "Province", titleF: "Sénateure", titleM: "Sénateur",
    back: "← Annuaire", notFound: "Fiche introuvable.", fonction: "Fonction", commission: "Commission", lien: "Page officielle",
    share: "Partager le lien", shareImg: "Partager en image", whatsapp: "WhatsApp", follow: "☆ Ajouter à mes sénateurs", following: "★ Dans mes sénateurs",
    alsoIn: (p) => `Autres élus de la province : ${p}`,
    shareText: (s) => `${s.titre} ${s.nom}, province : ${s.province}. Découvrez les sénateurs du Tchad :`,
    linkCopied: "Lien copié", photoAlt: (n) => `Photo de ${n}`,
    mapTitle: "Carte des provinces", mapHelp: "Touchez une province pour voir ses élus. Pincez ou utilisez + et − pour zoomer.",
    mapNone: "Aucune province sélectionnée.", elus: (n) => `${n} élu${n > 1 ? "s" : ""}`, keyElus: "élus",
    zoomIn: "Zoomer", zoomOut: "Dézoomer", reset: "Recentrer", findMe: "📍 Trouver ma province", locating: "Recherche de votre position…",
    locFail: "Position indisponible. Autorisez la localisation, ou choisissez votre province sur la carte.",
    locOut: "Vous semblez être hors du Tchad : choisissez votre province sur la carte.", locFound: (p) => `Vous êtes dans la province : ${p}`,
    mapAria: "Carte des 23 provinces du Tchad",
    quizTitle: "Connais-tu tes sénateurs ?", quizIntro: (n) => `${n} questions : reconnaître un visage ou retrouver la province d'un élu.`,
    level: "Niveau", levels: { easy: "Facile", medium: "Moyen", hard: "Difficile" }, scope: "Questions sur",
    scopeAll: "Tout le Tchad", scopeNear: (p) => `${p} et provinces voisines`, best: (b, n) => `Meilleur score : ${b}/${n}`, start: "Commencer",
    qOf: (i, n, sc) => `Question ${i} / ${n} · Score ${sc}`, who: () => "Qui est-ce ?",
    whichProv: (s) => `Quelle province représente ${s.genre === "F" ? "la sénateure" : "le sénateur"} ${s.nom} ?`,
    quizImgAlt: "Photo à identifier", bravo: "Bravo !", answer: "Réponse :", seeFiche: "voir la fiche", next: "Suivante", seeResult: "Voir le résultat",
    result: "Résultat", msgHigh: "Excellent, vous connaissez vos élus !", msgMid: "Pas mal ! Encore un petit effort.",
    msgLow: "Parcourez l'annuaire et retentez votre chance.", again: "Rejouer", challenge: "Défier un ami",
    challengeText: (sc, n) => `J'ai fait ${sc}/${n} au quiz « Connais-tu tes sénateurs ? »`,
    statsTitle: "Le Sénat en chiffres", kElus: "élus présentés", kProv: "provinces", kWomen: "de femmes", gender: "Femmes et hommes",
    nWomen: "sénateures", nMen: "sénateurs", byProv: "Élus par province",
    byProvHelp: "Rouge : sénateures · Bleu : sénateurs. Touchez une province pour voir ses élus.",
    statsNote: (n) => `Chiffres calculés à partir des ${n} fiches publiées par le Sénat ; ils ne couvrent que les élus présentés.`,
    dataDate: (d) => `Données du ${d}.`, updated: "Données mises à jour",
    posterProv: (p) => `PROVINCE : ${p}`, posterFoot: "Mes Sénateurs — Tchad", posterScore: (sc, n) => `${sc} / ${n}`,
    posterQuiz: "Connais-tu tes sénateurs ?", posterQuizSub: "Mon score au quiz", posterTitleF: "SÉNATEURE", posterTitleM: "SÉNATEUR",
    saveHint: "Appui long (ou clic droit) sur l'image pour l'enregistrer, puis partagez-la.", close: "Fermer", imgFail: "Impossible de créer l'image.",
    shareImgTitle: "Partager l'image",
  },
  ar: {
    dir: "rtl", appName: "مجلس الشيوخ", subtitle: (n, p) => `تشاد · ${n} عضوًا، ${p} ولاية`, langBtn: "Français", langLabel: "Lire en français",
    tabs: { annuaire: "الدليل", carte: "الخريطة", quiz: "مسابقة", stats: "أرقام" },
    footer: "مبادرة مواطنية للإعلام. الصور والبيانات: منشورات مجلس الشيوخ التشادي (ديسمبر 2026). هذا ليس الموقع الرسمي لمجلس الشيوخ.",
    loadFail: "تعذّر تحميل البيانات.",
    dirTitle: "دليل أعضاء مجلس الشيوخ", search: "ابحث عن اسم أو ولاية…", allProv: "كل الولايات",
    allGender: "نساء ورجال", women: "عضوات", men: "أعضاء", results: (n) => `${n} نتيجة`,
    noResult: "لا توجد نتائج.", myFavs: "أعضائي", province: "الولاية", titleF: "عضوة مجلس الشيوخ", titleM: "عضو مجلس الشيوخ",
    back: "→ الدليل", notFound: "البطاقة غير موجودة.", fonction: "المنصب", commission: "اللجنة", lien: "الصفحة الرسمية",
    share: "مشاركة الرابط", shareImg: "مشاركة كصورة", whatsapp: "واتساب", follow: "☆ أضف إلى أعضائي", following: "★ ضمن أعضائي",
    alsoIn: (p) => `أعضاء آخرون من ولاية ${p}`,
    shareText: (s) => `${s.titreAr} ${s.nomAff}، ولاية ${s.provAr}. تعرّفوا على أعضاء مجلس الشيوخ التشادي:`,
    linkCopied: "تم نسخ الرابط", photoAlt: (n) => `صورة ${n}`,
    mapTitle: "خريطة الولايات", mapHelp: "المس ولاية لرؤية أعضائها. استخدم إصبعين أو + و − للتكبير.",
    mapNone: "لم يتم اختيار أي ولاية.", elus: (n) => `${n} ${n > 2 && n < 11 ? "أعضاء" : "عضو"}`, keyElus: "أعضاء",
    zoomIn: "تكبير", zoomOut: "تصغير", reset: "إعادة الضبط", findMe: "📍 حدد ولايتي", locating: "جارٍ تحديد موقعك…",
    locFail: "الموقع غير متاح. اسمح بتحديد الموقع أو اختر ولايتك على الخريطة.",
    locOut: "يبدو أنك خارج تشاد: اختر ولايتك على الخريطة.", locFound: (p) => `أنت في ولاية ${p}`,
    mapAria: "خريطة ولايات تشاد الثلاث والعشرين",
    quizTitle: "هل تعرف أعضاء مجلس الشيوخ؟", quizIntro: (n) => `${n} أسئلة: تعرّف على الوجه أو على ولاية العضو.`,
    level: "المستوى", levels: { easy: "سهل", medium: "متوسط", hard: "صعب" }, scope: "الأسئلة عن",
    scopeAll: "كل تشاد", scopeNear: (p) => `${p} والولايات المجاورة`, best: (b, n) => `أفضل نتيجة: ${b}/${n}`, start: "ابدأ",
    qOf: (i, n, sc) => `السؤال ${i} / ${n} · النتيجة ${sc}`, who: (s) => (s.genre === "F" ? "من هذه؟" : "من هذا؟"),
    whichProv: (s) => `ما الولاية التي ${s.genre === "F" ? "تمثلها" : "يمثلها"} ${s.nomAff}؟`,
    quizImgAlt: "صورة للتعرف عليها", bravo: "أحسنت!", answer: "الإجابة:", seeFiche: "عرض البطاقة", next: "التالي", seeResult: "عرض النتيجة",
    result: "النتيجة", msgHigh: "ممتاز، أنت تعرف ممثليك!", msgMid: "جيد! القليل من الجهد بعد.",
    msgLow: "تصفح الدليل ثم أعد المحاولة.", again: "العب مرة أخرى", challenge: "تحدَّ صديقًا",
    challengeText: (sc, n) => `حصلت على ${sc}/${n} في مسابقة «هل تعرف أعضاء مجلس الشيوخ؟»`,
    statsTitle: "مجلس الشيوخ بالأرقام", kElus: "عضوًا معروضًا", kProv: "ولاية", kWomen: "نساء", gender: "نساء ورجال",
    nWomen: "عضوات", nMen: "أعضاء", byProv: "الأعضاء حسب الولاية",
    byProvHelp: "الأحمر: العضوات · الأزرق: الأعضاء. المس ولاية لرؤية أعضائها.",
    statsNote: (n) => `أرقام محسوبة من ${n} بطاقة نشرها مجلس الشيوخ؛ وهي تشمل الأعضاء المعروضين فقط.`,
    dataDate: (d) => `بيانات بتاريخ ${d}.`, updated: "تم تحديث البيانات",
    posterProv: (p) => `الولاية: ${p}`, posterFoot: "أعضاء مجلس الشيوخ — تشاد", posterScore: (sc, n) => `${sc} / ${n}`,
    posterQuiz: "هل تعرف أعضاء مجلس الشيوخ؟", posterQuizSub: "نتيجتي في المسابقة", posterTitleF: "عضوة مجلس الشيوخ", posterTitleM: "عضو مجلس الشيوخ",
    saveHint: "اضغط مطولًا على الصورة لحفظها ثم شاركها.", close: "إغلاق", imgFail: "تعذّر إنشاء الصورة.",
    shareImgTitle: "مشاركة الصورة",
  },
};
let LANG = store.get("lang") === "ar" ? "ar" : "fr";
const T = () => I18N[LANG];
const provName = (p) => (LANG === "ar" ? PROV_AR[p] || p : p);
const personName = (s) => (LANG === "ar" && s.nom_ar ? s.nom_ar : s.nom);
const titleOf = (s) => (s.genre === "F" ? T().titleF : T().titleM);
// Objet enrichi pour les textes à trous (nom et province dans la langue choisie).
const forText = (s) => ({ ...s, nomAff: personName(s), provAr: PROV_AR[s.province] || s.province, titreAr: s.genre === "F" ? I18N.ar.titleF : I18N.ar.titleM });
const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString(LANG === "ar" ? "ar" : "fr-FR", { day: "numeric", month: "long", year: "numeric" }); } catch (_) { return iso; } };

/* ---------- Données ---------- */
let DATA = { version: "", provinces: [], senateurs: [] };
let CARTE = null;
let EMBEDDED_IDS = new Set(); // élus présents dans l'app installée (leurs photos sont locales)
// Photo d'un élu : locale s'il est embarqué, sinon depuis l'adresse de mise à jour.
const photoUrl = (s, thumb) => {
  const p = thumb ? s.vignette : s.photo;
  return EMBEDDED_IDS.has(s.id) || !window.REMOTE_BASE ? p : window.REMOTE_BASE + p;
};
const byProvince = () => {
  const m = Object.fromEntries(DATA.provinces.map((p) => [p, []]));
  DATA.senateurs.forEach((s) => (m[s.province] || (m[s.province] = [])).push(s));
  return m;
};
const validData = (d) => d && typeof d.version === "string" && Array.isArray(d.senateurs) && Array.isArray(d.provinces) && d.senateurs.length > 0;

async function loadData() {
  const [embedded, carte] = await Promise.all(["data/senateurs.json", "data/carte-tchad.json"].map((u) => fetch(u).then((r) => r.json())));
  EMBEDDED_IDS = new Set(embedded.senateurs.map((s) => s.id));
  CARTE = carte;
  // Une version téléchargée plus tôt, si elle est plus récente que celle de l'app installée.
  const saved = store.json("data-remote", null);
  DATA = validData(saved) && saved.version > (embedded.version || "") ? saved : embedded;
}

// Télécharge en arrière-plan la dernière version des données ; renvoie true si elle a changé.
async function checkRemoteData() {
  if (!window.REMOTE_BASE) return false;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(window.REMOTE_BASE + "data/senateurs.json?t=" + Date.now(), { signal: ctrl.signal, cache: "no-store" });
    if (!r.ok) return false;
    const d = await r.json();
    if (!validData(d) || d.version <= (DATA.version || "")) return false;
    store.set("data-remote", JSON.stringify(d));
    DATA = d;
    return true;
  } catch (_) {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- Favoris ---------- */
const favs = () => new Set(store.json("favs", []));
function toggleFav(id) {
  const f = favs();
  f.has(id) ? f.delete(id) : f.add(id);
  store.set("favs", JSON.stringify([...f]));
  return f.has(id);
}
