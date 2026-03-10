const ADMIN_PW="PHRJ4344***";
const DEFAULT_PRODUCTS=[
  {id:1,name:"Jeu Reine Doree",category:"jeu_de_bijoux",price:4500,image:"",desc:""},
  {id:2,name:"Collier Etoile Celeste",category:"collier",price:1850,image:"",desc:""},
  {id:3,name:"Bracelet Lumiere",category:"bracelet",price:1200,image:"",desc:""},
  {id:4,name:"Bague Solitaire",category:"bague",price:950,image:"",desc:""},
  {id:5,name:"Tour de Cou Royal",category:"tour_de_cou",price:6000,image:"",desc:""},
  {id:6,name:"Chevillere Cascade",category:"chevillere",price:800,image:"",desc:""}
];
const DEFAULT_SETTINGS={whatsapp:"50941641700",message:"Bonjour House of Meila, je souhaite commander",announcement:"Livraison disponible — Commandez directement via WhatsApp",instagram:"",facebook:"",tiktok:"",logoUrl:"",logoData:""};

let products=JSON.parse(localStorage.getItem('hom-products')||'null')||JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
const catMapOld={parures:'jeu_de_bijoux',boucles:'chevillere',montre:'tour_de_cou'};
products=products.map(p=>({...p,category:catMapOld[p.category]||p.category}));

let settings=JSON.parse(localStorage.getItem('hom-settings')||'null')||JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
const legacyCfg=JSON.parse(localStorage.getItem('hom-cfg')||'null')||{};
if(!settings.logoData&&!settings.logoUrl&&legacyCfg.logo) settings.logoUrl=legacyCfg.logo;
if(!settings.instagram&&legacyCfg.instagram) settings.instagram=legacyCfg.instagram;
if(!settings.facebook&&legacyCfg.facebook) settings.facebook=legacyCfg.facebook;
if(!settings.tiktok&&legacyCfg.tiktok) settings.tiktok=legacyCfg.tiktok;
let currentImgUrl="";

function save(){
  try{
    localStorage.setItem('hom-products',JSON.stringify(products));
    localStorage.setItem('hom-settings',JSON.stringify(settings));
    localStorage.setItem('hom-cfg',JSON.stringify({logo:settings.logoData||settings.logoUrl||'',instagram:settings.instagram||'',facebook:settings.facebook||'',tiktok:settings.tiktok||''}));
    return true;
  }catch(e){
    toast('Espace memoire plein. Utilisez un logo plus leger ou URL.','error');
    return false;
  }
}
function nextId(){return products.length?Math.max(...products.map(p=>p.id))+1:1}
function fmt(p){return Number(p).toLocaleString('fr-FR')+' HTG'}
function normCat(v){return String(v||'autres').trim().toLowerCase().replace(/\s+/g,'_')}
function catLabel(v){return String(v||'Autres').replace(/_/g,' ').replace(/\b\w/g,m=>m.toUpperCase())}
function normalizeImageUrl(url){
  const raw=String(url||'').trim();if(!raw)return '';
  let out=raw;
  if(/^www\./i.test(out))out='https://'+out;
  const m1=out.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  const m2=out.match(/[?&]id=([a-zA-Z0-9_-]+)/i);
  if(m1)return 'https://drive.google.com/uc?export=view&id='+m1[1];
  if(m2)return 'https://drive.google.com/uc?export=view&id='+m2[1];
  return out;
}

/* LOGIN */
function doLogin(){
  if(document.getElementById('pw-input').value===ADMIN_PW){
    document.getElementById('login-screen').style.display='none';
    document.getElementById('app').style.display='flex';
    document.getElementById('mob-topbar').style.display='flex';
    initApp();
  }else{
    document.getElementById('login-err').style.display='block';
    document.getElementById('pw-input').value='';
    document.getElementById('pw-input').focus();
  }
}
function doLogout(){
  document.getElementById('app').style.display='none';
  document.getElementById('mob-topbar').style.display='none';
  document.getElementById('login-screen').style.display='flex';
  document.getElementById('pw-input').value='';
}
document.getElementById('pw-input').addEventListener('keydown',e=>{if(e.key==='Enter')doLogin()});

/* MOBILE SIDEBAR */
function toggleMobSidebar(){
  document.getElementById('sidebar').classList.toggle('mob-open');
  document.getElementById('sidebar-overlay').classList.toggle('open');
}

/* NAVIGATION */
const TITLES={overview:'Vue <em>d\'ensemble</em>',products:'Catalogue de <em>produits</em>',add:'Ajouter un <em>produit</em>',settings:'<em>Parametres</em> du site'};
function showPanel(name,el){
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  document.getElementById('panel-'+name).classList.add('active');
  if(el)el.classList.add('active');
  document.getElementById('page-title').innerHTML=TITLES[name]||name;
  if(name==='products')renderTable();
  if(name==='overview')renderStats();
  if(name==='settings')loadSettings();
  if(name==='add')clearForm();
  document.getElementById('sidebar').classList.remove('mob-open');
  document.getElementById('sidebar-overlay').classList.remove('open');
}

/* STATS */
function renderStats(){
  const cats=[...new Set(products.map(p=>p.category))].length;
  const total=products.reduce((s,p)=>s+p.price,0);
  const imgs=products.filter(p=>p.image).length;
  document.getElementById('stats-row').innerHTML=`
    <div class="stat-card"><div class="stat-val">${products.length}</div><div class="stat-label">Produits actifs</div></div>
    <div class="stat-card"><div class="stat-val">${cats}</div><div class="stat-label">Categories</div></div>
    <div class="stat-card"><div class="stat-val">${fmt(total)}</div><div class="stat-label">Valeur catalogue</div></div>
    <div class="stat-card"><div class="stat-val">${imgs}/${products.length}</div><div class="stat-label">Avec photos</div></div>`;
}

/* TABLE */
const GEM=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="12,2 22,8 22,16 12,22 2,16 2,8"/></svg>`;
function renderTable(){
  if(!products.length){
    document.getElementById('product-tbody').innerHTML='<tr><td colspan="5" style="text-align:center;padding:48px;color:var(--mist);font-family:Cormorant Garamond,serif;font-size:18px;font-weight:300">Aucun produit. Ajoutez votre premier bijou !</td></tr>';
    return;
  }
  document.getElementById('product-tbody').innerHTML=products.map(p=>`
    <tr id="row-${p.id}">
      <td><div class="product-thumb">${p.image?`<img src="${p.image}" alt="" onerror="this.parentNode.innerHTML='${GEM.replace(/'/g,"\\'")}'">`:`${GEM}`}</div></td>
      <td><div class="table-name">${p.name}</div>${p.desc?`<div style="font-size:11px;color:var(--mist);margin-top:3px;max-width:280px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.desc}</div>`:''}</td>
      <td><span class="table-cat">${catLabel(p.category)}</span></td>
      <td><span class="table-price">${fmt(p.price)}</span></td>
      <td><div class="table-actions">
        <button class="btn-icon" onclick="toggleEdit(${p.id})" title="Modifier"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4z"/></svg></button>
        <button class="btn-icon red" onclick="deleteProduct(${p.id})" title="Supprimer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg></button>
      </div></td>
    </tr>
    <tr class="edit-inline" id="edit-${p.id}">
      <td colspan="5">
        <div class="form-grid">
          <div class="form-field"><label class="form-label">Nom</label><input class="form-input" id="e-name-${p.id}" value="${escHtml(p.name)}"></div>
          <div class="form-field"><label class="form-label">Prix (HTG)</label><input class="form-input" id="e-price-${p.id}" type="number" value="${p.price}"></div>
          <div class="form-field">
            <label class="form-label">Categorie</label>
            <select class="form-select" id="e-cat-${p.id}">
              <option value="jeu_de_bijoux"${p.category==='jeu_de_bijoux'?' selected':''}>Jeu de bijoux</option>
              <option value="collier"${p.category==='collier'?' selected':''}>Collier</option>
              <option value="bracelet"${p.category==='bracelet'?' selected':''}>Bracelet</option>
              <option value="bague"${p.category==='bague'?' selected':''}>Bague</option>
              <option value="chevillere"${p.category==='chevillere'?' selected':''}>Chevillere</option>
              <option value="tour_de_cou"${p.category==='tour_de_cou'?' selected':''}>Tour de cou</option>
              <option value="montre"${p.category==='montre'?' selected':''}>Montre</option>
              <option value="valise"${p.category==='valise'?' selected':''}>Valise</option>
              <option value="lunettes"${p.category==='lunettes'?' selected':''}>Lunettes</option>
              <option value="autres"${p.category==='autres'?' selected':''}>Autres</option>
            </select>
          </div>
          <div class="form-field span2"><label class="form-label">Description</label><textarea class="form-textarea" id="e-desc-${p.id}">${escHtml(p.desc||'')}</textarea></div>
          <div class="form-field span2">
            <label class="form-label">Photo du produit</label>
            <div class="method-tabs" style="margin-bottom:0">
              <button class="method-tab active" onclick="switchEditTab(${p.id},'gdrive',this)">&#x1F4C1; Google Drive</button>
              <button class="method-tab" onclick="switchEditTab(${p.id},'url',this)">&#x1F517; URL web</button>
              <button class="method-tab" onclick="switchEditTab(${p.id},'upload',this)">&#x1F4F7; Ma Galerie</button>
            </div>
            <div class="method-panel active" id="etab-gdrive-${p.id}">
              <input class="form-input" id="e-gdrive-${p.id}" placeholder="Collez le lien Google Drive..." oninput="autoConvertEditGdrive(${p.id},this.value)" style="margin-bottom:6px">
              <div class="convert-result" id="e-gdrive-result-${p.id}" style="display:none"></div>
            </div>
            <div class="method-panel" id="etab-url-${p.id}">
              <input class="form-input" id="e-img-${p.id}" value="${escHtml(p.image&&!p.image.startsWith('data:')&&!p.image.includes('drive.google')?p.image:'')}" placeholder="https://exemple.com/photo.jpg" oninput="previewEditImg(${p.id})">
            </div>
            <div class="method-panel" id="etab-upload-${p.id}">
              <div class="drop-zone" style="padding:20px" onclick="document.getElementById('e-file-${p.id}').click()" ondragover="event.preventDefault();this.classList.add('drag-over')" ondragleave="this.classList.remove('drag-over')" ondrop="handleEditDrop(event,${p.id})">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:28px;height:28px;margin-bottom:8px"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                <p style="font-size:12px;color:var(--mist);font-weight:300">Cliquez ou glissez une photo</p>
              </div>
              <input type="file" id="e-file-${p.id}" accept="image/*" style="display:none" onchange="handleEditImgUpload(this,${p.id})">
            </div>
            <div id="e-prev-wrap-${p.id}" style="${p.image?'display:flex':'display:none'};margin-top:10px;gap:12px;align-items:center;padding:10px;background:rgba(26,92,53,.05);border:1px solid rgba(26,92,53,.18)">
              <div style="width:60px;height:60px;overflow:hidden;border:1px solid var(--border);flex-shrink:0;background:var(--champagne)">
                <img id="e-prev-${p.id}" src="${escHtml(p.image||'')}" style="width:100%;height:100%;object-fit:cover" onerror="this.style.opacity='.3'">
              </div>
              <div style="flex:1;min-width:0">
                <div style="font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--success);font-weight:700;margin-bottom:4px">&#x2705; Image enregistree — visible sur le site</div>
                <div id="e-prev-url-${p.id}" style="font-size:10.5px;color:var(--mist);word-break:break-all">${escHtml((p.image||'').substring(0,60)+(p.image&&p.image.length>60?'...':''))}</div>
              </div>
              <button onclick="clearEditImg(${p.id})" style="background:none;border:1px solid var(--border);color:var(--mist);padding:5px 10px;font-size:9px;cursor:pointer;font-family:Jost,sans-serif;text-transform:uppercase;letter-spacing:.1em;flex-shrink:0" title="Retirer">&#x2715;</button>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:10px;margin-top:16px">
          <button class="btn btn-success" onclick="saveEdit(${p.id})">Sauvegarder</button>
          <button class="btn btn-ghost" onclick="toggleEdit(${p.id})">Annuler</button>
        </div>
      </td>
    </tr>`).join('');
}
function escHtml(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function toggleEdit(id){document.getElementById('edit-'+id).classList.toggle('open')}

const editImgs={};

function switchEditTab(id,tab,btn){
  btn.closest('.method-tabs').querySelectorAll('.method-tab').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  ['gdrive','url','upload'].forEach(t=>{
    const el=document.getElementById('etab-'+t+'-'+id);
    if(el) el.style.display=(t===tab)?'block':'none';
    if(el) el.classList.toggle('active',t===tab);
  });
}

function autoConvertEditGdrive(id,val){
  if(!val.trim())return;
  let gid='';
  const patterns=[/\/file\/d\/([a-zA-Z0-9_-]+)/,/id=([a-zA-Z0-9_-]+)/,/^([a-zA-Z0-9_-]{25,})$/];
  for(const p of patterns){const m=val.match(p);if(m){gid=m[1];break;}}
  if(!gid)return;
  const url='https://drive.google.com/uc?export=view&id='+gid;
  editImgs[id]=url;
  showEditPreview(id,url,'Google Drive');
  const res=document.getElementById('e-gdrive-result-'+id);
  if(res){res.textContent='Converti : '+url;res.style.display='block';}
}

function previewEditImg(id){
  const url=normalizeImageUrl(document.getElementById('e-img-'+id).value);
  if(url){editImgs[id]=url;showEditPreview(id,url);}
  else clearEditImg(id);
}

function handleEditImgUpload(input,id){
  const file=input.files[0];if(!file)return;
  compressImg(file,data=>{editImgs[id]=data;showEditPreview(id,data,'Photo importee');});
}
function handleEditDrop(e,id){
  e.preventDefault();e.currentTarget.classList.remove('drag-over');
  const file=e.dataTransfer.files[0];
  if(file&&file.type.startsWith('image/')){compressImg(file,data=>{editImgs[id]=data;showEditPreview(id,data,'Photo importee');});}
}

function showEditPreview(id,src,label){
  const wrap=document.getElementById('e-prev-wrap-'+id);
  const img=document.getElementById('e-prev-'+id);
  const urlEl=document.getElementById('e-prev-url-'+id);
  if(wrap)wrap.style.display='flex';
  if(img){img.src=src;img.style.opacity='1';}
  if(urlEl)urlEl.textContent=src.startsWith('data:')?'Image locale ('+label+')':(src.length>60?src.substring(0,60)+'...':src);
}
function clearEditImg(id){
  delete editImgs[id];
  const wrap=document.getElementById('e-prev-wrap-'+id);
  if(wrap)wrap.style.display='none';
  const img=document.getElementById('e-prev-'+id);if(img)img.src='';
  const urlInput=document.getElementById('e-img-'+id);if(urlInput)urlInput.value='';
  const gdriveInput=document.getElementById('e-gdrive-'+id);if(gdriveInput)gdriveInput.value='';
  const res=document.getElementById('e-gdrive-result-'+id);if(res)res.style.display='none';
}

function saveEdit(id){
  const p=products.find(x=>x.id===id);
  p.name=document.getElementById('e-name-'+id).value.trim();
  p.price=Number(document.getElementById('e-price-'+id).value)||0;
  p.category=document.getElementById('e-cat-'+id).value||'autres';
  p.desc=document.getElementById('e-desc-'+id).value.trim();
  if(editImgs[id]!==undefined) p.image=editImgs[id];
  save();renderTable();renderStats();
  toast('Produit mis a jour — visible sur le site','success');
}
function deleteProduct(id){
  if(!confirm('Supprimer ce produit definitivement ?'))return;
  products=products.filter(p=>p.id!==id);
  save();renderTable();renderStats();
  toast('Produit supprime');
}

/* ADD */
function addProduct(){
  const name=document.getElementById('new-name').value.trim();
  const price=document.getElementById('new-price').value;
  if(!name||!price){toast('Nom et prix requis','error');return;}
  products.push({
    id:nextId(),name,
    category:document.getElementById('new-cat').value||'autres',
    price:Number(price),
    desc:document.getElementById('new-desc').value.trim(),
    image:currentImgUrl
  });
  save();clearForm();renderStats();
  toast('"'+name+'" ajoute — visible sur le site public','success');
  showPanel('products',document.querySelectorAll('.nav-item')[2]);
}
function clearForm(){
  ['new-name','new-price','new-desc'].forEach(id=>{const el=document.getElementById(id);if(el)el.value=''});
  document.getElementById('new-cat').value='';
  clearImg();
}

/* IMAGE - AJOUT PRODUIT */
function setImg(urlOrData,label){
  currentImgUrl=urlOrData;
  document.getElementById('new-img-url').value=urlOrData;
  document.getElementById('img-preview-el').src=urlOrData;
  const display=urlOrData.startsWith('data:')?'Photo importee ('+label+')':(urlOrData.length>68?urlOrData.substring(0,68)+'...':urlOrData);
  document.getElementById('img-preview-url').textContent=display;
  document.getElementById('img-preview').classList.add('show');
}
function clearImg(){
  currentImgUrl='';
  document.getElementById('new-img-url').value='';
  document.getElementById('img-preview').classList.remove('show');
  document.getElementById('img-preview-el').src='';
  document.getElementById('gdrive-input').value='';
  document.getElementById('gdrive-result').style.display='none';
  document.getElementById('url-direct').value='';
  document.getElementById('file-upload-input').value='';
  document.getElementById('upload-progress').style.display='none';
}
function setImgFromUrl(val){
  const v=val.trim();
  if(!v){clearImg();return;}
  const normalized=normalizeImageUrl(v);
  setImg(normalized,'URL');
}

/* TABS */
function switchTab(tab,btn){
  document.querySelectorAll('.method-tab').forEach(b=>b.classList.remove('active'));
  document.querySelectorAll('.method-panel').forEach(p=>p.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('tab-'+tab).classList.add('active');
}

/* AUTO-CONVERT GOOGLE DRIVE */
function autoConvertGdrive(val){
  if(!val.trim())return;
  let id='';
  const patterns=[/\/file\/d\/([a-zA-Z0-9_-]+)/,/id=([a-zA-Z0-9_-]+)/,/^([a-zA-Z0-9_-]{25,})$/];
  for(const p of patterns){const m=val.match(p);if(m){id=m[1];break;}}
  if(!id)return;
  const url='https://drive.google.com/uc?export=view&id='+id;
  const res=document.getElementById('gdrive-result');
  res.textContent='✓ Converti automatiquement : '+url;
  res.style.display='block';
  setImg(url,'Google Drive');
  toast('Google Drive converti !','success');
}

/* COMPRESSION IMAGE */
function compressImg(file,callback){
  const progress=document.getElementById('upload-progress');
  const bar=document.getElementById('upload-bar');
  if(progress){progress.style.display='block';bar.style.width='20%';}
  const reader=new FileReader();
  reader.onload=e=>{
    if(bar)bar.style.width='50%';
    const img=new Image();
    img.onload=()=>{
      if(bar)bar.style.width='75%';
      const maxSide=1200;
      const ratio=Math.min(1,maxSide/Math.max(img.width,img.height));
      const w=Math.max(1,Math.round(img.width*ratio));
      const h=Math.max(1,Math.round(img.height*ratio));
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      canvas.getContext('2d').drawImage(img,0,0,w,h);
      let data=canvas.toDataURL('image/webp',.85);
      if(data.length>800000) data=canvas.toDataURL('image/jpeg',.78);
      if(data.length>600000) data=canvas.toDataURL('image/jpeg',.65);
      if(bar)bar.style.width='100%';
      setTimeout(()=>{if(progress)progress.style.display='none';callback(data);},300);
    };
    img.onerror=()=>toast('Image invalide','error');
    img.src=e.target.result;
  };
  reader.readAsDataURL(file);
}

function handleProductImgUpload(input){
  const file=input.files[0];if(!file)return;
  compressImg(file,data=>{
    setImg(data,'Photo galerie');
    toast('Photo importee et compressée !','success');
  });
}
function handleDrop(e){
  e.preventDefault();e.currentTarget.classList.remove('drag-over');
  const file=e.dataTransfer.files[0];
  if(file&&file.type.startsWith('image/')){handleProductImgUpload({files:[file]});}
}

/* SETTINGS */
function loadSettings(){
  document.getElementById('s-whatsapp').value=settings.whatsapp||'';
  document.getElementById('s-msg').value=settings.message||'';
  document.getElementById('s-announcement').value=settings.announcement||'';
  document.getElementById('s-instagram').value=settings.instagram||'';
  document.getElementById('s-facebook').value=settings.facebook||'';
  document.getElementById('s-tiktok').value=settings.tiktok||'';
  document.getElementById('settings-logo-url').value=settings.logoUrl||'';
  const src=settings.logoData||settings.logoUrl;
  if(src){const img=document.getElementById('logo-preview-img');img.src=src;img.style.display='block';}
}
function saveSettings(){
  settings.whatsapp=document.getElementById('s-whatsapp').value.trim();
  settings.message=document.getElementById('s-msg').value.trim();
  settings.announcement=document.getElementById('s-announcement').value.trim();
  settings.instagram=document.getElementById('s-instagram').value.trim();
  settings.facebook=document.getElementById('s-facebook').value.trim();
  settings.tiktok=document.getElementById('s-tiktok').value.trim();
  const lu=document.getElementById('settings-logo-url').value.trim();
  if(lu){settings.logoUrl=lu;settings.logoData='';}
  if(save()) toast('Parametres enregistres','success');
}
function handleLogoUpload(input){
  const file=input.files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=e=>{
    const raw=e.target.result;
    const img=new Image();
    img.onload=()=>{
      const maxSide=900;
      const ratio=Math.min(1,maxSide/Math.max(img.width,img.height));
      const w=Math.max(1,Math.round(img.width*ratio));
      const h=Math.max(1,Math.round(img.height*ratio));
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      canvas.getContext('2d').drawImage(img,0,0,w,h);
      let data=canvas.toDataURL('image/webp',.88);
      if(data.length>1200000)data=canvas.toDataURL('image/jpeg',.82);
      settings.logoData=data;settings.logoUrl='';
      if(save()){
        const el=document.getElementById('logo-preview-img');el.src=data;el.style.display='block';
        const sm=document.getElementById('sidebar-mono');
        sm.innerHTML='<img src="'+data+'" style="width:100%;height:100%;object-fit:contain">';
        toast('Logo importe','success');
      }
    };
    img.onerror=()=>toast('Image invalide','error');
    img.src=raw;
  };
  reader.readAsDataURL(file);
}

/* TOAST */
let tTimer;
function toast(msg,type='success'){
  const el=document.getElementById('toast');
  document.getElementById('toast-text').textContent=msg;
  el.className='toast show '+type;
  clearTimeout(tTimer);
  tTimer=setTimeout(()=>el.classList.remove('show'),3500);
}

/* INIT */
function initApp(){
  renderStats();
  const src=settings.logoData||settings.logoUrl;
  const sm=document.getElementById('sidebar-mono');
  if(src)sm.innerHTML='<img src="'+src+'" style="width:100%;height:100%;object-fit:contain">';
  else sm.textContent='M';
}
