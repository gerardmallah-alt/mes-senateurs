// Service worker : garde une copie de l'app pour l'utiliser hors connexion.
// - Pages, scripts, styles et données : d'abord le réseau (on voit toujours la dernière version publiée),
//   la copie ne sert que sans connexion.
// - Photos et icônes : d'abord la copie (elles changent rarement), le réseau sinon.
// CACHE est remplacé automatiquement à chaque publication par scripts/build_pages.sh.
const CACHE = "mes-senateurs-20261208084125";
const PRECACHE = [
 "./",
 "index.html",
 "css/style.css",
 "js/core.js",
 "js/poster.js",
 "js/carte.js",
 "js/app.js",
 "data/senateurs.json",
 "data/carte-tchad.json",
 "manifest.webmanifest",
 "icons/icon.svg",
 "icons/icon-192.png",
 "photos/thumbs/abakar-ben-dogo.jpg",
 "photos/thumbs/abakar-moussa-kalle.jpg",
 "photos/thumbs/abakar-youssouf-abdou.jpg",
 "photos/thumbs/abdallah-darkallah-sidi.jpg",
 "photos/thumbs/abdelkerim-mahamat-abdelkerim.jpg",
 "photos/thumbs/abderahim-breme-hamid.jpg",
 "photos/thumbs/abdraman-ali-mahamat.jpg",
 "photos/thumbs/achta-saleh-damane.jpg",
 "photos/thumbs/ali-baharadine-brahim.jpg",
 "photos/thumbs/ali-hamdane-iguemir.jpg",
 "photos/thumbs/ali-moussa-torbo.jpg",
 "photos/thumbs/amne-al-djidey-moussa.jpg",
 "photos/thumbs/assileck-abdelkerim-abakar.jpg",
 "photos/thumbs/awatif-ousman-ali-fadil.jpg",
 "photos/thumbs/bongoro-theophile.jpg",
 "photos/thumbs/borkou-louise-ngaradoumri.jpg",
 "photos/thumbs/charfadine-dicko.jpg",
 "photos/thumbs/daicouni-bollot-bonoblim.jpg",
 "photos/thumbs/djiddi-saleh-kedelaye.jpg",
 "photos/thumbs/djimasbaye-nangwog-nan.jpg",
 "photos/thumbs/djimtibaye-lapia-neldjita.jpg",
 "photos/thumbs/doki-mahamat-warou.jpg",
 "photos/thumbs/fatime-djadda-kampard.jpg",
 "photos/thumbs/flavien-ali-tobio.jpg",
 "photos/thumbs/goni-ahmat-goni-bichara.jpg",
 "photos/thumbs/halime-bouye.jpg",
 "photos/thumbs/halime-moussa-rozi.jpg",
 "photos/thumbs/hassane-saline.jpg",
 "photos/thumbs/ibrahim-wanglaouna-foullah.jpg",
 "photos/thumbs/issa-mardo-djabir.jpg",
 "photos/thumbs/issakha-abakari.jpg",
 "photos/thumbs/kadre-saleh-kana.jpg",
 "photos/thumbs/keimbadje-betoudji-denise.jpg",
 "photos/thumbs/khadidja-nassour-hassan.jpg",
 "photos/thumbs/madidjian-padja-ruth.jpg",
 "photos/thumbs/mahamat-adoum-doutoum.jpg",
 "photos/thumbs/mahamat-assileck-abakar.jpg",
 "photos/thumbs/mahamat-oki-yaya-kebir.jpg",
 "photos/thumbs/mariam-mahamat-moussa.jpg",
 "photos/thumbs/mariam-mahamat-nour.jpg",
 "photos/thumbs/mbaigolmem-sebastien.jpg",
 "photos/thumbs/mbaiong-malloum-nee-ronel-doubangar.jpg",
 "photos/thumbs/ndjenon-moguena-micheline.jpg",
 "photos/thumbs/ori-ndigui-florence.jpg",
 "photos/thumbs/oumar-ibn-daoud.jpg",
 "photos/thumbs/pabong-dagou.jpg",
 "photos/thumbs/shoulba-fouda.jpg",
 "photos/thumbs/wanda-gnomon-fanga.jpg",
 "photos/thumbs/zakaria-mahamat-saleh.jpg",
 "photos/thumbs/zara-dillo.jpg",
 "photos/thumbs/zara-moussa-darkallah.jpg",
 "photos/thumbs/zenaba-mahamat-adoum.jpg"
];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
const put = (req, res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; };
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const isMedia = /\/(photos|icons)\//.test(url.pathname);
  e.respondWith(isMedia
    ? caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => put(e.request, res)))
    : fetch(e.request, { cache: "no-cache" }).then((res) => put(e.request, res))
        .catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || caches.match("index.html"))));
});
