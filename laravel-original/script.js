const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let db=null,albums=[],cfg={id:'cfg',n1:'',n2:'',since:''},lb=null;
const uid=()=>'a'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const fmt=d=>d?new Date(d+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'}):'';

function openDB(){return new Promise((res,rej)=>{try{const r=indexedDB.open('kenangan-kita',1);
r.onupgradeneeded=()=>r.result.createObjectStore('s',{keyPath:'id'});
r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
function put(o){if(!db)return;try{db.transaction('s','readwrite').objectStore('s').put(o)}catch(e){toast('Gagal menyimpan')}}
function del(id){if(!db)return;try{db.transaction('s','readwrite').objectStore('s').delete(id)}catch(e){}}
function loadAll(){return new Promise(res=>{try{const q=db.transaction('s').objectStore('s').getAll();q.onsuccess=()=>res(q.result);q.onerror=()=>res([])}catch(e){res([])}})}
function toast(t){const e=document.createElement('div');e.className='toast';e.textContent=t;document.body.appendChild(e);setTimeout(()=>e.remove(),2400)}

function modal(h){const m=$('#modal');m.innerHTML='<div class="box" role="dialog" aria-modal="true">'+h+'</div>';m.hidden=false;const f=m.querySelector('input,textarea');if(f)f.focus()}
function closeModal(){$('#modal').hidden=true;$('#modal').innerHTML=''}
function ask(msg,label,fn){modal('<h2>'+esc(msg)+'</h2><div class="btns"><button class="btn ghost" id="x">Batal</button><button class="btn danger" id="ok">'+esc(label)+'</button></div>');$('#x').onclick=closeModal;$('#ok').onclick=()=>{closeModal();fn()}}

function days(){if(!cfg.since)return null;const a=new Date(cfg.since+'T00:00:00'),n=new Date();n.setHours(0,0,0,0);return Math.max(0,Math.round((n-a)/864e5))}
const cover=a=>a.photos.find(p=>p.id===a.cover)||a.photos[0];

function home(){
 const total=albums.reduce((n,a)=>n+a.photos.length,0);
 const favs=[];albums.forEach(a=>a.photos.forEach(p=>p.fav&&favs.push([a,p])));
 const d=days(),names=[cfg.n1,cfg.n2].filter(Boolean).join(' & ');
 const sorted=[...albums].sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.created-a.created);
 $('#app').innerHTML=
 '<header class="hero"><div class="wrap">'+
 (d===null?'<h1 style="color:var(--onnav);font-size:clamp(2.2rem,7vw,3.6rem)">Tempat kecil untuk semua cerita kita</h1><p class="sub">Atur nama dan tanggal jadian untuk mulai menghitung hari.</p><button class="btn" id="hSet">Atur detail kita</button>'
 :'<div class="names">'+esc(names||'Kita')+'</div><div class="big">'+d.toLocaleString('id-ID')+'</div><div class="sub">hari bersama sejak '+fmt(cfg.since)+'</div>')+
 '<div class="stats"><div><b>'+albums.length+'</b>album</div><div><b>'+total+'</b>foto</div><div><b>'+favs.length+'</b>favorit</div></div></div></header>'+
 (favs.length?'<section class="alt"><div class="wrap"><div class="row"><h2>Foto favorit</h2></div><div class="favs">'+favs.slice(0,12).map(([a,p])=>'<button data-a="'+a.id+'" data-p="'+p.id+'" aria-label="Buka foto favorit"><img src="'+p.src+'" alt="'+esc(p.cap||'Foto favorit')+'"></button>').join('')+'</div></div></section>':'')+
 '<section><div class="wrap"><div class="row"><h2>Album kita</h2><button class="btn" id="hNew">Buat album</button></div>'+
 (sorted.length?'<div class="grid">'+sorted.map(a=>{const c=cover(a);return '<button class="pol" data-open="'+a.id+'"><div class="img">'+(c?'<img src="'+c.src+'" alt="Sampul '+esc(a.title)+'">':'Belum ada foto')+'</div><h3>'+esc(a.title)+'</h3><small>'+(a.date?fmt(a.date)+', ':'')+a.photos.length+' foto</small></button>'}).join('')+'</div>'
 :'<div class="empty"><h3>Belum ada album</h3><p>Mulai dengan satu album, misalnya liburan pertama atau hari jadian, lalu tambahkan foto-fotonya.</p><button class="btn" id="eNew">Buat album pertama</button></div>')+
 '</div></section>';
 ['hSet'].forEach(i=>$('#'+i)&&($('#'+i).onclick=settings));
 ['hNew','eNew'].forEach(i=>$('#'+i)&&($('#'+i).onclick=()=>albumForm()));
 document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>location.hash='album-'+b.dataset.open);
 document.querySelectorAll('.favs button').forEach(b=>b.onclick=()=>{location.hash='album-'+b.dataset.a;setTimeout(()=>openLb(b.dataset.a,b.dataset.p),50)});
}

function albumPage(id){
 const a=albums.find(x=>x.id===id);if(!a){location.hash='';return}
 $('#app').innerHTML='<div class="wrap"><div class="ahead"><button class="back" id="bk">‹ Semua album</button><h1>'+esc(a.title)+'</h1>'+(a.date?'<div class="date">'+fmt(a.date)+'</div>':'')+(a.desc?'<p>'+esc(a.desc).replace(/\n/g,'<br>')+'</p>':'')+
 '<div class="actions"><button class="btn" id="add">Tambah foto</button><button class="btn ghost" id="ed">Ubah album</button><button class="btn ghost" id="rm">Hapus album</button></div><input type="file" id="file" accept="image/*" multiple hidden></div>'+
 (a.photos.length?'<div class="masonry">'+a.photos.map(p=>'<button data-p="'+p.id+'" aria-label="Lihat foto"><img src="'+p.src+'" alt="'+esc(p.cap||'Foto')+'" loading="lazy">'+(p.fav?'<span class="heart">♥</span>':'')+'</button>').join('')+'</div>':'<div class="empty"><h3>Album ini masih kosong</h3><p>Pilih beberapa foto dari galeri untuk mengisinya.</p><button class="btn" id="add2">Tambah foto</button></div>')+'</div>';
 $('#bk').onclick=()=>location.hash='';
 const pick=()=>$('#file').click();$('#add').onclick=pick;$('#add2')&&($('#add2').onclick=pick);
 $('#file').onchange=e=>addPhotos(a,[...e.target.files]);
 $('#ed').onclick=()=>albumForm(a);
 $('#rm').onclick=()=>ask('Hapus album “'+a.title+'” beserta '+a.photos.length+' fotonya?','Hapus album',()=>{albums=albums.filter(x=>x.id!==a.id);del(a.id);location.hash='';toast('Album dihapus')});
 document.querySelectorAll('.masonry button').forEach(b=>b.onclick=()=>openLb(a.id,b.dataset.p));
}

function shrink(file){return new Promise((res,rej)=>{const r=new FileReader();r.onerror=rej;r.onload=()=>{const i=new Image();i.onerror=rej;i.onload=()=>{const m=1400,s=Math.min(1,m/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*s);c.height=Math.round(i.height*s);c.getContext('2d').drawImage(i,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.82))};i.src=r.result};r.readAsDataURL(file)})}
async function addPhotos(a,files){
 if(!files.length)return;let n=0;
 for(const f of files){toast('Menyimpan foto '+(n+1)+' dari '+files.length+'…');
  try{a.photos.push({id:uid(),src:await shrink(f),cap:'',fav:false,added:Date.now()});n++}catch(e){}}
 put(a);toast(n+' foto ditambahkan');albumPage(a.id);
}

function albumForm(a){
 modal('<h2>'+(a?'Ubah album':'Album baru')+'</h2><label for="t">Judul album</label><input type="text" id="t" value="'+esc(a?.title)+'" placeholder="Liburan ke Bali"><label for="d">Tanggal kejadian</label><input type="date" id="d" value="'+esc(a?.date)+'"><label for="s">Cerita singkat</label><textarea id="s" placeholder="Apa yang bikin hari itu spesial?">'+esc(a?.desc)+'</textarea><div class="btns"><button class="btn ghost" id="x">Batal</button><button class="btn" id="ok">Simpan album</button></div>');
 $('#x').onclick=closeModal;
 $('#ok').onclick=()=>{const t=$('#t').value.trim();if(!t){$('#t').focus();toast('Isi judul album dulu');return}
  const o=a||{id:uid(),photos:[],created:Date.now()};o.title=t;o.date=$('#d').value;o.desc=$('#s').value.trim();
  if(!a)albums.push(o);put(o);closeModal();if(a)albumPage(o.id);else location.hash='album-'+o.id}
}

function settings(){
 modal('<h2>Detail kita</h2><label for="n1">Nama kamu</label><input type="text" id="n1" value="'+esc(cfg.n1)+'"><label for="n2">Nama pasangan</label><input type="text" id="n2" value="'+esc(cfg.n2)+'"><label for="sn">Tanggal jadian</label><input type="date" id="sn" value="'+esc(cfg.since)+'"><div class="btns"><button class="btn ghost" id="x">Batal</button><button class="btn" id="ok">Simpan</button></div>');
 $('#x').onclick=closeModal;
 $('#ok').onclick=()=>{cfg.n1=$('#n1').value.trim();cfg.n2=$('#n2').value.trim();cfg.since=$('#sn').value;put(cfg);closeModal();route()}
}

function openLb(aid,pid){const a=albums.find(x=>x.id===aid);if(!a)return;lb={a,i:Math.max(0,a.photos.findIndex(p=>p.id===pid))};drawLb()}
function drawLb(){
 const {a,i}=lb,p=a.photos[i],L=$('#lb');if(!p){closeLb();return}
 L.hidden=false;
 L.innerHTML='<img src="'+p.src+'" alt="'+esc(p.cap||'Foto')+'">'+(a.photos.length>1?'<button class="nav2" style="left:12px" id="pv" aria-label="Sebelumnya">‹</button><button class="nav2" style="right:12px" id="nx" aria-label="Berikutnya">›</button>':'')+
 '<div class="lbbar"><input type="text" id="cap" placeholder="Tulis caption atau kenangan di foto ini" value="'+esc(p.cap)+'" aria-label="Caption"><div class="lbbtns"><button class="btn sm '+(p.fav?'':'ghost onnav')+'" id="fv">'+(p.fav?'♥ Favorit':'♡ Favorit')+'</button><button class="btn sm ghost onnav" id="cv">'+(a.cover===p.id?'Sampul album':'Jadikan sampul')+'</button><button class="btn sm ghost onnav" id="dl">Hapus</button><button class="btn sm ghost onnav" id="cl">Tutup</button></div></div>';
 $('#cap').onchange=e=>{p.cap=e.target.value.trim();put(a)};
 $('#fv').onclick=()=>{p.fav=!p.fav;put(a);drawLb()};
 $('#cv').onclick=()=>{a.cover=p.id;put(a);toast('Sampul diganti');drawLb()};
 $('#dl').onclick=()=>{a.photos.splice(i,1);if(a.cover===p.id)a.cover=null;put(a);lb.i=Math.min(i,a.photos.length-1);if(!a.photos.length)closeLb();else drawLb();albumPage(a.id)};
 $('#cl').onclick=closeLb;
 if($('#pv')){$('#pv').onclick=()=>step(-1);$('#nx').onclick=()=>step(1)}
}
function step(d){lb.i=(lb.i+d+lb.a.photos.length)%lb.a.photos.length;drawLb()}
function closeLb(){$('#lb').hidden=true;$('#lb').innerHTML='';lb=null;route()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(lb)closeLb();else closeModal()}
 if(lb&&document.activeElement.id!=='cap'){if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)}});

function route(){const h=location.hash.slice(1);if(h.startsWith('album-'))albumPage(h.slice(6));else home();if(!lb)window.scrollTo(0,0)}
window.addEventListener('hashchange',route);
$('#bNew').onclick=()=>albumForm();$('#bSet').onclick=settings;

(async()=>{
 try{db=await openDB();const all=await loadAll();all.forEach(o=>o.id==='cfg'?cfg=o:albums.push(o))}
 catch(e){$('#note').textContent='Penyimpanan peramban tidak tersedia, data hilang saat halaman ditutup.'}
 route();
})();
