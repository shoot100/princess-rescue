/* 공주를 구해라! — 한 번 열고 나면 인터넷 없이도 실행되게 파일을 휴대폰에 보관.
   열 때마다 보관한 것을 먼저 보여 주고, 뒤에서 새 버전을 받아 두었다가 다음에 열 때 바꿔 줌. */
const V='princess-12-11';
const CORE=['./','./index.html','./en.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);
  const mine=u.origin===location.origin,font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(!mine&&!font)return;
  e.respondWith(caches.open(V).then(async c=>{
    const key=req.mode==='navigate'&&(u.pathname.endsWith('/'))?'./index.html':req;
    const hit=await c.match(key,{ignoreSearch:true});
    const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(key,r.clone());return r}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    return (await net)||new Response('',{status:504})
  }))
});
