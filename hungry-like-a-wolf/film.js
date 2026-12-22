// Film sequences. With the key they come from the reference film, encrypted at rest. Without it our own stand-ins play.
(function(){
let key=null;const h=new URLSearchParams(location.hash.slice(1));if(h.get('film')){key=h.get('film');try{localStorage.setItem('hlaw-film',key);}catch(e){}history.replaceState(null,'',location.pathname+location.search);}
if(!key)try{key=localStorage.getItem('hlaw-film');}catch(e){}
const OWN={lake:'img/himmel.webp',mist:'img/meer.webp',canopy:'img/wald.webp',stream:'img/pool.webp',leaves:'img/wiese.webp',clay:'img/nadel.webp',hands:'img/bandana.webp',gold:'img/feder.webp',brush:'img/lino.webp',pattern:'img/schablone.webp',moon:'img/glitzer.webp',shade:'img/indigo.webp',paper:'img/kragen.webp',ginkgo:'img/kranich.webp',thread:'img/m65naht.webp'};
const root=window.ROOT||'';let ck;const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));const got={};
const F=window.FILM={ref:false,url(n){return got[n]||(got[n]=(async()=>{if(key&&crypto.subtle)try{ck=ck||crypto.subtle.importKey('raw',bytes(key),'AES-GCM',false,['decrypt']);const b=new Uint8Array(await(await fetch(root+'film/'+n+'.bin')).arrayBuffer());const p=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},await ck,b.slice(12));F.ref=true;return URL.createObjectURL(new Blob([p],{type:'video/mp4'}));}catch(e){}if(window.PICS){const m=/img\/(.+)\.webp/.exec(OWN[n]);return PICS[m[1]];}return root+OWN[n];})());},
async put(host,n,o={}){const u=await F.url(n),vid=u.startsWith('blob:')||/\.mp4$/.test(u),e=document.createElement(vid?'video':'img');if(vid){e.muted=e.loop=e.playsInline=true;e.setAttribute('playsinline','');e.setAttribute('muted','');e.autoplay=true;}e.src=u;e.alt='';host.prepend(e);if(vid)e.play().catch(()=>{});return e;}};
})();
