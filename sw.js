const C='surv-v2',F=['./','index.html','core.js','manifest.json','icon.svg','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'];
oninstall=e=>{skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))};
onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!=C).map(n=>caches.delete(n)))));
onfetch=e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
