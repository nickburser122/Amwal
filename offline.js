const prefix = 'addad:'+self.registration.scope+':';
const version = prefix+'17.1';
const files = ['index.html','css/style.css','css/identity.css','images/logo.svg',...['light','regular','medium','semibold','bold'].map(n=>'fonts/'+n+'.ttf'),...['rubik-arabic','rubik-latin','plex-arabic-400','plex-arabic-500','plex-arabic-600','plex-latin-400','plex-latin-500','plex-latin-600'].map(n=>'fonts/'+n+'.woff2'),...['data','xlsx','worker','ui','coins','timeline','engine','picker','people','filters','io','report','activity','views','stats','app'].map(n=>'js/'+n+'.js')];
const assets = new Set(files.map(f=>new URL(f,self.registration.scope).href));
const home = new URL('index.html',self.registration.scope).href;
const cached = href=>caches.open(version).then(cache=>cache.match(href)).catch(()=>undefined);
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(files.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'}))))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET') return;
  const url = new URL(event.request.url), page = event.request.mode==='navigate';
  if(page) url.search='';
  if(url.href===self.registration.scope) url.pathname+='index.html';
  if(!page&&!assets.has(url.href)) return;
  event.respondWith(cached(url.href).then(hit=>hit||fetch(event.request).catch(async error=>{
    const fallback = page&&await cached(home);
    if(fallback) return fallback;
    throw error;
  })));
});
