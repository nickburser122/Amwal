const prefix = 'addad:'+self.registration.scope+':';
const version = prefix+'16.0';
const files = ['index.html','css/style.css','css/identity.css','images/logo.svg',...['light','regular','medium','semibold','bold'].map(n=>'fonts/'+n+'.ttf'),...['rubik-arabic','rubik-latin','plex-arabic-400','plex-arabic-500','plex-arabic-600','plex-latin-400','plex-latin-500','plex-latin-600'].map(n=>'fonts/'+n+'.woff2'),...['data','xlsx','ui','coins','timeline','engine','picker','people','filters','io','report','activity','views','stats','app'].map(n=>'js/'+n+'.js')];
const assets = new Set(files.map(f=>new URL(f,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(files.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'}))))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET') return;
  const url = new URL(event.request.url);
  if(event.request.mode==='navigate') url.search='';
  if(url.href===self.registration.scope) url.pathname+='index.html';
  if(assets.has(url.href)) event.respondWith(caches.open(version).then(cache=>cache.match(url.href)).then(hit=>hit||fetch(event.request)));
});