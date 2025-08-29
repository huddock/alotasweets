
const CACHE = "orchid-desserts-v1";
const ASSETS = [
  "/",
  "/index.html",
  "/css/styles.css",
  "/js/app.js",
  "/data/products.json",
  "/data/menu_schedules.json",
  "/data/delivery_zones.json",
  "/assets/images/vanilla-bean-classic.svg"
];

self.addEventListener("install", (e)=>{
  e.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener("activate", (e)=>{
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.map(k => k!==CACHE ? caches.delete(k): null)))
  );
});

self.addEventListener("fetch", (e)=>{
  const url = new URL(e.request.url);
  if(url.origin === location.origin){
    e.respondWith(caches.match(e.request).then(res => res || fetch(e.request)));
  }
});
