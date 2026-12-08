"use strict";
/* Affiches à partager (image 1080×1080 au style des fiches du Sénat) : fiche d'un élu et score du quiz. */

const POSTER = { W: 1080, H: 1080, bleu: "#1a237e", jaune: "#f5e03a", rouge: "#e53935", font: 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans Arabic", sans-serif' };

function loadImg(src) {
  return new Promise((ok, ko) => {
    const im = new Image();
    if (/^https?:/.test(src) && !src.startsWith(location.origin)) im.crossOrigin = "anonymous";
    im.onload = () => ok(im); im.onerror = ko; im.src = src;
  });
}

// Écrit un texte centré en réduisant la police jusqu'à ce qu'il tienne dans maxW.
function fitText(ctx, text, x, y, maxW, size, weight = "800", min = 28) {
  do { ctx.font = `${weight} ${size}px ${POSTER.font}`; size -= 2; } while (ctx.measureText(text).width > maxW && size > min);
  ctx.fillText(text, x, y);
}

function drawFlag(ctx, x, y, w) {
  const h = (w * 2) / 3;
  ["#002664", "#fecb00", "#c60c30"].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x + (i * w) / 3, y, w / 3, h); });
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
}

function drawFooter(ctx) {
  const { W, H } = POSTER;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, H - 110, W, 110);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = POSTER.bleu;
  ctx.font = `800 40px ${POSTER.font}`;
  const label = T().posterFoot, tw = ctx.measureText(label).width;
  drawFlag(ctx, W / 2 - tw / 2 - 74, H - 76, 54);
  ctx.fillStyle = POSTER.bleu;
  ctx.fillText(label, W / 2 + 12, H - 56);
}

async function posterSenateur(s) {
  const { W, H } = POSTER, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  ctx.direction = T().dir;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
  const img = await loadImg(photoUrl(s));
  // Photo en haut, recadrée pour couvrir 1080×760.
  const ph = 760, r = Math.max(W / img.width, ph / img.height), iw = img.width * r, ih = img.height * r;
  ctx.drawImage(img, (W - iw) / 2, (ph - ih) * 0.25, iw, ih);
  // Bandeau rouge (titre), bandeau jaune (nom), bandeau bleu (province) : même gabarit que les fiches.
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const tag = s.genre === "F" ? T().posterTitleF : T().posterTitleM;
  ctx.font = `italic 800 38px ${POSTER.font}`;
  const tagW = Math.max(280, ctx.measureText(tag).width + 70), tagX = LANG === "ar" ? W - 115 - tagW : 115;
  ctx.fillStyle = POSTER.rouge; ctx.fillRect(tagX, 700, tagW, 60);
  ctx.fillStyle = "#fff"; ctx.fillText(tag, tagX + tagW / 2, 731);
  ctx.fillStyle = POSTER.jaune; ctx.fillRect(55, 760, W - 110, 140);
  ctx.fillStyle = POSTER.bleu; fitText(ctx, LANG === "ar" ? personName(s) : s.nom.toUpperCase(), W / 2, 832, W - 170, 74);
  ctx.font = `600 32px ${POSTER.font}`;
  const pv = T().posterProv(LANG === "ar" ? provName(s.province) : s.province.toUpperCase()), pw = Math.max(440, ctx.measureText(pv).width + 80);
  ctx.fillStyle = POSTER.bleu; ctx.fillRect((W - pw) / 2, 906, pw, 58);
  ctx.fillStyle = "#fff"; ctx.fillText(pv, W / 2, 936);
  drawFooter(ctx);
  return c;
}

function posterScore(score, total) {
  const { W, H } = POSTER, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  ctx.direction = T().dir;
  ctx.fillStyle = POSTER.bleu; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = POSTER.jaune; ctx.fillRect(55, 170, W - 110, 150);
  ctx.fillStyle = POSTER.bleu; fitText(ctx, T().posterQuiz, W / 2, 245, W - 170, 64);
  ctx.fillStyle = "#fff"; ctx.font = `600 44px ${POSTER.font}`; ctx.fillText(T().posterQuizSub, W / 2, 410);
  ctx.font = `900 260px ${POSTER.font}`; ctx.fillText(T().posterScore(score, total), W / 2, 600);
  ctx.fillStyle = POSTER.rouge; ctx.fillRect(W / 2 - 160, 770, 320, 14);
  drawFooter(ctx);
  return c;
}

// Partage une image : feuille de partage Android dans l'app, partage de fichier du navigateur sinon,
// et en dernier recours l'image affichée en grand pour l'enregistrer d'un appui long.
async function shareCanvas(canvas, text, name) {
  let dataUrl;
  try { dataUrl = canvas.toDataURL("image/jpeg", 0.9); } catch (_) { toast(T().imgFail); return; }
  if (isNative && CAP.Filesystem && CAP.Share) {
    try {
      const { uri } = await CAP.Filesystem.writeFile({ path: name + ".jpg", data: dataUrl.split(",")[1], directory: "CACHE" });
      await CAP.Share.share({ title: T().shareImgTitle, text, files: [uri], dialogTitle: T().shareImgTitle });
      return;
    } catch (e) {
      if (String(e && e.message).toLowerCase().includes("cancel")) return;
    }
  }
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], name + ".jpg", { type: "image/jpeg" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  showImageOverlay(dataUrl);
}

function showImageOverlay(src) {
  const o = document.createElement("div");
  o.className = "overlay"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true");
  o.innerHTML = `<div class="overlay-box"><img src="${src}" alt=""><p>${esc(T().saveHint)}</p><button class="btn p">${esc(T().close)}</button></div>`;
  const close = () => { o.remove(); removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  o.querySelector("button").onclick = close;
  o.addEventListener("click", (e) => { if (e.target === o) close(); });
  addEventListener("keydown", onKey);
  document.body.appendChild(o);
  o.querySelector("button").focus();
}
