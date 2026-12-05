// 정비일지 서비스 워커: 화면 파일은 네트워크 우선(최신 버전), 오프라인이면 저장해 둔 것으로 열기
const CACHE_NAME = 'housework-v1';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e=>{
  e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(ASSETS)).catch(()=>{}));
  self.skipWaiting();
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e=>{
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.hostname === 'api.github.com') return; // 데이터는 항상 앱이 직접 받아옴
  // 구글 폰트 등 외부 정적 파일: 캐시 우선
  if(url.origin !== self.location.origin){
    e.respondWith(caches.match(req).then(hit=> hit || fetch(req).then(res=>{
      const copy = res.clone(); caches.open(CACHE_NAME).then(c=>c.put(req, copy)); return res;
    })));
    return;
  }
  e.respondWith(
    fetch(req, {cache:'no-store'}).then(res=>{
      if(res.ok){ const copy = res.clone(); caches.open(CACHE_NAME).then(c=>c.put(req, copy)); }
      return res;
    }).catch(()=> caches.match(req).then(hit=> hit || caches.match('./index.html')))
  );
});
