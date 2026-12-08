"use strict";
/* Carte du Tchad : provinces cliquables, noms (FR / AR), zoom (pincement, boutons, Ctrl + molette) et « Trouver ma province ». */

const SHADES = ["#fff3b0", "#f5e03a", "#7986cb", "#1a237e"]; // 1, 2, 3, 4 élus et plus
const shade = (n) => SHADES[Math.max(0, Math.min(SHADES.length, n) - 1)];
// Étiquettes françaises : lignes du nom et position (par défaut, le centre de la province).
// Le sud est serré : positions ajustées et texte plus petit (sm). Les positions servent aussi en arabe.
const LABELS = {
  "Ennedi Ouest": { lines: ["Ennedi", "Ouest"] }, "Ennedi Est": { lines: ["Ennedi", "Est"] },
  "Bahr el Gazel": { lines: ["Bahr el", "Gazel"], y: 540 }, "Wadi Fira": { lines: ["Wadi", "Fira"] },
  "Hadjer-Lamis": { lines: ["Hadjer-", "Lamis"], x: 150, y: 640 },
  "N'Djamena": { x: 50, y: 690, dot: true },
  "Chari-Baguirmi": { lines: ["Chari-", "Baguirmi"], x: 168, y: 724 },
  "Moyen-Chari": { lines: ["Moyen-", "Chari"], y: 822 },
  "Mayo-Kebbi Est": { lines: ["Mayo-Kebbi", "Est"], x: 116, y: 780, sm: true },
  "Mayo-Kebbi Ouest": { lines: ["Mayo-Kebbi", "Ouest"], x: 66, y: 834, sm: true },
  "Tandjilé": { x: 178, y: 818, sm: true },
  "Logone Occidental": { lines: ["Logone", "Occidental"], x: 128, y: 866, sm: true },
  "Logone Oriental": { lines: ["Logone", "Oriental"], x: 178, y: 904, sm: true },
  "Mandoul": { x: 238, y: 870, sm: true },
  "Lac": { x: 50, y: 582 },
};
// En arabe : coupure au dernier espace pour les noms longs.
const arLines = (p) => { const a = PROV_AR[p] || p, i = a.lastIndexOf(" "); return a.length > 8 && i > 0 ? [a.slice(0, i), a.slice(i + 1)] : [a]; };

function label(p, n, on) {
  const L = LABELS[p.nom] || {}, x = L.x ?? p.cx, y = L.y ?? p.cy;
  const lines = LANG === "ar" ? arLines(p.nom) : L.lines || [p.nom], lh = L.sm ? 13 : 16, y0 = y - ((lines.length - 1) * lh) / 2 + 5;
  const tspans = lines.map((t, i) => `<tspan x="${x}" y="${y0 + i * lh}">${esc(t)}${i === lines.length - 1 ? `<tspan class="n"> ${n}</tspan>` : ""}</tspan>`).join("");
  return `${L.dot ? `<line x1="${p.cx}" y1="${p.cy}" x2="${x + 30}" y2="${y - 5}" class="lead"/><circle cx="${p.cx}" cy="${p.cy}" r="4" class="dot"/>` : ""}
    <text class="lbl${L.sm ? " sm" : ""}${on ? " on" : ""}${n >= SHADES.length && !on ? " dk" : ""}" data-p="${esc(p.nom)}" style="transform-origin:${x}px ${y}px">${tspans}</text>`;
}

/* ---------- Zoom ---------- */
let mapView = null; // cadrage courant { x, y, w, h }, conservé entre deux affichages de la carte
function enableZoom(svg) {
  const full = svg.viewBox.baseVal, F = { x: full.x, y: full.y, w: full.width, h: full.height };
  let vb = mapView ? { ...mapView } : { ...F };
  const apply = () => {
    vb.w = Math.min(F.w, Math.max(F.w / 6, vb.w)); vb.h = vb.w * (F.h / F.w);
    vb.x = Math.min(F.x + F.w - vb.w, Math.max(F.x, vb.x)); vb.y = Math.min(F.y + F.h - vb.h, Math.max(F.y, vb.y));
    svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    const zoomed = vb.w < F.w - 0.5;
    // Non zoomée, un doigt fait défiler la page ; zoomée, il déplace la carte.
    svg.style.touchAction = zoomed ? "none" : "pan-y";
    // À un zoom ×z, les noms sont réduits de z^-0.6 : à l'écran ils ne grossissent que de z^0.4.
    svg.style.setProperty("--lz", Math.pow(vb.w / F.w, 0.6).toFixed(3));
    svg.closest(".map").classList.toggle("zoomed", zoomed);
    mapView = zoomed ? { ...vb } : null;
  };
  // Zoom d'un facteur k autour d'un point (coordonnées de la carte).
  const zoomAt = (k, cx, cy) => { const nw = vb.w / k; vb.x = cx - ((cx - vb.x) * nw) / vb.w; vb.y = cy - ((cy - vb.y) * nw) / vb.w; vb.w = nw; apply(); };
  const toMap = (px, py) => { const r = svg.getBoundingClientRect(); return [vb.x + ((px - r.left) / r.width) * vb.w, vb.y + ((py - r.top) / r.height) * vb.h]; };
  const center = () => [vb.x + vb.w / 2, vb.y + vb.h / 2];

  const pts = new Map();
  let start = null, moved = false;
  svg.addEventListener("pointerdown", (e) => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = false;
    start = { vb: { ...vb }, pts: new Map([...pts].map(([k, v]) => [k, { ...v }])) };
  });
  svg.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId) || !start) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = svg.getBoundingClientRect(), u = start.vb.w / r.width; // unités de carte par pixel
    const list = [...pts.values()], s0 = [...start.pts.values()];
    if (list.length >= 2 && s0.length >= 2) {
      const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const k = d(list[0], list[1]) / d(s0[0], s0[1]);
      const mx = (s0[0].x + s0[1].x) / 2, my = (s0[0].y + s0[1].y) / 2, nx = (list[0].x + list[1].x) / 2, ny = (list[0].y + list[1].y) / 2;
      const cx = start.vb.x + (mx - r.left) * u, cy = start.vb.y + (my - r.top) * u, nw = start.vb.w / k;
      vb = { x: cx - (nx - r.left) * (nw / r.width), y: cy - (ny - r.top) * (nw / r.width), w: nw, h: 0 };
      moved = true; apply();
    } else if (list.length === 1 && s0.length === 1 && start.vb.w < F.w - 0.5) {
      const dx = list[0].x - s0[0].x, dy = list[0].y - s0[0].y;
      if (!moved && Math.hypot(dx, dy) < 8) return;
      if (!moved) { moved = true; try { svg.setPointerCapture(e.pointerId); } catch (_) {} }
      vb = { ...start.vb, x: start.vb.x - dx * u, y: start.vb.y - dy * u }; apply();
    }
  });
  const end = (e) => {
    pts.delete(e.pointerId);
    start = pts.size ? { vb: { ...vb }, pts: new Map([...pts].map(([k, v]) => [k, { ...v }])) } : null;
  };
  svg.addEventListener("pointerup", end);
  svg.addEventListener("pointercancel", end);
  // Après un déplacement ou un pincement, le relâchement ne doit pas sélectionner de province.
  svg.addEventListener("click", (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  // Ctrl + molette (et pincement du pavé tactile) : zoom autour du curseur.
  svg.addEventListener("wheel", (e) => { if (!e.ctrlKey) return; e.preventDefault(); const [x, y] = toMap(e.clientX, e.clientY); zoomAt(Math.exp(-e.deltaY / 200), x, y); }, { passive: false });

  const box = svg.closest(".map");
  box.querySelector("[data-zoom=in]").onclick = () => zoomAt(1.6, ...center());
  box.querySelector("[data-zoom=out]").onclick = () => zoomAt(1 / 1.6, ...center());
  box.querySelector("[data-zoom=reset]").onclick = () => { vb = { ...F }; apply(); };
  apply();
  return { focus(p) { // cadre une province (utilisé par « Trouver ma province »)
    const el = svg.querySelector(`path[data-p="${CSS.escape(p)}"]`); if (!el) return;
    const b = el.getBBox(), w = Math.max(b.width, b.height * (F.w / F.h)) * 2.2;
    vb = { x: b.x + b.width / 2 - w / 2, y: b.y + b.height / 2 - (w * F.h / F.w) / 2, w, h: 0 }; apply();
  } };
}

/* ---------- Trouver ma province (calcul local, la position n'est envoyée nulle part) ---------- */
let RINGS = null;
const ringsOf = () => RINGS || (RINGS = CARTE.provinces.map((p) => ({ nom: p.nom,
  rings: p.d.split("Z").filter(Boolean).map((r) => r.replace(/^M/, "").split("L").map((xy) => xy.trim().split(/\s+/).map(Number))) })));
function inRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function provinceAt(lat, lon) {
  const { k, minx, miny, s } = CARTE.proj, x = (lon * k - minx) * s, y = (-lat - miny) * s;
  const hit = ringsOf().find((p) => p.rings.some((r) => inRing(x, y, r)));
  if (hit) return hit.nom;
  // Juste à côté d'une frontière (imprécision du tracé) : la province la plus proche à moins de ~15 km.
  let best = null, bd = 9;
  ringsOf().forEach((p) => p.rings.forEach((r) => r.forEach(([px, py]) => { const d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = p.nom; } })));
  return best;
}
const canLocate = () => (isNative && !!CAP.Geolocation) || ("geolocation" in navigator && window.self === window.top);
async function getPosition() {
  if (isNative && CAP.Geolocation) {
    const perm = await CAP.Geolocation.requestPermissions({ permissions: ["coarseLocation"] });
    if (perm.coarseLocation !== "granted" && perm.location !== "granted") throw new Error("denied");
    // Position approximative d'abord (réseau, rapide) ; à défaut, un second essai en mode précis (GPS).
    try { return (await CAP.Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 })).coords; }
    catch (_) { return (await CAP.Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20000, maximumAge: 600000 })).coords; }
  }
  return new Promise((ok, ko) => navigator.geolocation.getCurrentPosition((p) => ok(p.coords), ko, { enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 }));
}

/* ---------- Écran Carte ---------- */
function renderCarte(sel) {
  if (sel !== undefined) state.carteSel = sel;
  const bp = byProvince(), t = T();
  const shapes = CARTE.provinces.map((p) => {
    const n = (bp[p.nom] || []).length, on = p.nom === state.carteSel;
    return `<path d="${p.d}" class="prov${on ? " on" : ""}" fill="${on ? "#e53935" : shade(n)}" data-p="${esc(p.nom)}"
      role="button" tabindex="0" aria-label="${esc(provName(p.nom))} : ${esc(t.elus(n))}"><title>${esc(provName(p.nom))}</title></path>`;
  }).join("");
  const labels = CARTE.provinces.map((p) => label(p, (bp[p.nom] || []).length, p.nom === state.carteSel)).join("");
  const sp = state.carteSel && bp[state.carteSel];
  view.innerHTML = `<h1>${esc(t.mapTitle)}</h1>
    <p class="muted">${esc(t.mapHelp)}</p>
    ${canLocate() ? `<button class="btn s locate" id="locate">${esc(t.findMe)}</button>` : ""}
    <div class="carte-wrap">
      <figure class="map">
        <div class="zoom-ctl"><button data-zoom="in" aria-label="${esc(t.zoomIn)}">+</button><button data-zoom="out" aria-label="${esc(t.zoomOut)}">−</button><button data-zoom="reset" aria-label="${esc(t.reset)}" title="${esc(t.reset)}">⟲</button></div>
        <svg viewBox="${CARTE.viewBox}" role="group" aria-label="${esc(t.mapAria)}"><g class="shapes">${shapes}</g><g class="labels" aria-hidden="true">${labels}</g></svg>
        <figcaption><span class="key"><i style="background:${SHADES[0]}"></i>1 <i style="background:${SHADES[1]}"></i>2
          <i style="background:${SHADES[2]}"></i>3 <i style="background:${SHADES[3]}"></i>4 ${esc(t.keyElus)}</span>
          <small>${esc(CARTE.attribution)}</small></figcaption>
      </figure>
      <section id="sel">${sp ? `<h2>${esc(provName(state.carteSel))} — ${esc(t.elus(sp.length))}</h2><div class="grid">${sp.map(card).join("")}</div>`
        : `<p class="muted">${esc(t.mapNone)}</p>`}</section>
    </div>`;

  const svg = view.querySelector(".map svg"), zoom = enableZoom(svg);
  // Survol (souris), toucher (doigt) ou focus clavier : le nom de la province grossit et passe au premier plan.
  const layer = view.querySelector(".labels");
  const hot = (p) => layer.querySelectorAll(".lbl").forEach((el) => {
    const on = el.dataset.p === p;
    el.classList.toggle("hot", on);
    if (on) layer.appendChild(el);
  });
  const pick = (p, scroll = true) => {
    try { history.replaceState(null, "", "#carte-" + pslug(p)); } catch (_) {}
    const z = renderCarte(p);
    if (scroll && innerWidth < 900) document.getElementById("sel").scrollIntoView({ behavior: "smooth" });
    return z;
  };
  const selLbl = layer.querySelector(".lbl.on"); if (selLbl) layer.appendChild(selLbl);
  svg.querySelectorAll("[data-p]").forEach((el) => {
    el.addEventListener("pointerenter", () => hot(el.dataset.p));
    el.addEventListener("pointerdown", () => hot(el.dataset.p));
    el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hot(null); });
    el.addEventListener("focus", () => hot(el.dataset.p));
    el.addEventListener("blur", () => hot(null));
    el.addEventListener("click", () => pick(el.dataset.p));
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(el.dataset.p); } });
  });

  const btn = document.getElementById("locate");
  if (btn) btn.onclick = async () => {
    btn.disabled = true; btn.textContent = t.locating;
    try {
      const c = await getPosition(), p = provinceAt(c.latitude, c.longitude);
      if (!p) { toast(t.locOut); btn.disabled = false; btn.textContent = t.findMe; return; }
      store.set("ma-province", p);
      toast(t.locFound(provName(p)));
      pick(p, false).focus(p);
      document.getElementById("sel").scrollIntoView({ behavior: "smooth" });
    } catch (_) {
      toast(t.locFail); btn.disabled = false; btn.textContent = t.findMe;
    }
  };
  return zoom;
}
