/* app.js — Flujo: 1 Catálogo → 2 Edición → 3 Descarga (más acceso y registro).
   Depende de auth.js (api) y formatos.js (FORMATS). */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const iso=()=>new Date().toISOString().slice(0,10);
const fdate=v=>{const[y,m,d]=v.split('-');return new Date(y,m-1,d).toLocaleDateString('es-MX',{day:'numeric',month:'long',year:'numeric'})};
let mode='login',user=null,cur=null,vals={},catSel='Todos',step=1;

function tab(m){mode=m;$('msg').textContent='';$('tLogin').classList.toggle('on',m==='login');$('tReg').classList.toggle('on',m==='reg');$('fName').classList.toggle('hide',m==='login');$('fPass2').classList.toggle('hide',m==='login');$('go').textContent=m==='login'?'Entrar':'Crear cuenta'}
async function submitAuth(){
  const name=$('name').value.trim(),email=$('email').value.trim().toLowerCase(),p=$('pass').value;
  try{
    if(!/^\S+@\S+\.\S+$/.test(email))throw 'Correo no válido';
    if(mode==='reg'){if(!name)throw 'Escribe tu nombre';if(p.length<6)throw 'Mínimo 6 caracteres en la contraseña';if(p!==$('pass2').value)throw 'Las contraseñas no coinciden';await api.register(name,email,p)}
    enter(await api.login(email,p));
  }catch(e){$('msg').textContent=e}
}
function enter(u){
  user=u;$('auth').classList.add('hide');$('app').classList.remove('hide');$('who').textContent='Hola, '+u.name;
  const cats=['Todos',...new Set(FORMATS.map(f=>f.cat))];
  $('chips').querySelectorAll('.chip').forEach(c=>c.remove());
  cats.reverse().forEach(c=>{const b=document.createElement('button');b.className='chip'+(c===catSel?' on':'');b.textContent=c;b.onclick=()=>{catSel=c;enter(user)};$('chips').prepend(b)});
  render();go(1);
}
function render(){
  const q=$('q').value.toLowerCase();
  $('grid').innerHTML=FORMATS.filter(f=>(catSel==='Todos'||f.cat===catSel)&&(f.t+f.d).toLowerCase().includes(q))
    .map(f=>`<div class="item" onclick="openF(${f.id})"><span class="tag">${f.cat}</span><h3>${f.t}</h3><p>${f.d}</p><span class="go">Editar formato →</span></div>`).join('')||'<p>Sin resultados.</p>';
}
function logout(){api.setSession(null);user=null;cur=null;$('app').classList.add('hide');$('auth').classList.remove('hide');$('pass').value=''}

function openF(id){
  cur=FORMATS.find(f=>f.id===id);vals={};
  cur.f.forEach(([k,,,d])=>vals[k]=d==='@user'?user.name:d==='@hoy'?iso():d);
    $('form').innerHTML='<p>Complete los datos; el documento se actualiza al instante.</p>'+cur.f.map(([k,l,t])=>{
    const a=`id="f_${k}" value="${esc(vals[k])}" oninput="vals.${k}=this.value;draw()"`;
    return `<label>${l}</label>`+(t==='a'?`<textarea id="f_${k}" oninput="vals.${k}=this.value;draw()">${esc(vals[k])}</textarea>`:`<input ${a} type="${t==='d'?'date':t==='n'?'number':'text'}" ${t==='n'?'min="0" step="any"':''}>`);
  }).join('');
  draw();go(2);
}
function draw(){
  const types=Object.fromEntries(cur.f.map(([k,,t])=>[k,t]));
  $('doc').innerHTML=cur.b.replace(/\{\{(\w+)\}\}/g,(_,k)=>{
    let v=(vals[k]||'').trim();
    if(!v)return '<span class="bl">__________</span>';
    if(types[k]==='d')v=fdate(v);
    else if(types[k]==='n')v=Number(v).toLocaleString('es-MX');
    return esc(v).replace(/\n/g,'<br>');
  });
}
function go(n){
  step=n;
  $('vCatalog').classList.toggle('hide',n!==1);
  $('vWork').classList.toggle('hide',n===1);
  $('form').classList.toggle('hide',n===3);
  document.querySelectorAll('.step').forEach(b=>{const k=+b.dataset.s;b.classList.toggle('on',k===n);b.classList.toggle('done',k<n);b.disabled=k>1&&!cur});
  if(n>1){
    $('wtitle').textContent=cur.t;
    $('wact').innerHTML=n===2
      ?'<button class="btn sec" onclick="go(1)">← Catálogo</button><button class="btn" onclick="go(3)">Continuar a descarga →</button>'
      :'<button class="btn sec" onclick="go(2)">← Seguir editando</button><button class="btn sec" onclick="go(1)">Otro formato</button><button class="btn sec" onclick="window.print()">Imprimir / PDF</button><button class="btn" onclick="download()">Descargar Word</button>';
    const blanks=$('doc').querySelectorAll('.bl').length;
    $('wnote').innerHTML=n===2?'Complete los datos en el panel izquierdo; el documento se actualiza al instante.'
      :(blanks?`Aún hay <b>${blanks}</b> campo(s) sin llenar (resaltados en amarillo). Puede volver a editar o completarlos a mano.`:'Documento completo. Ya puede descargarlo o imprimirlo.');
  }
  window.scrollTo(0,0);
}
function download(){
  const html='<html xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>body{font-family:"Times New Roman",serif;line-height:1.6;text-align:justify}.r{text-align:right}.c{text-align:center}h2{text-align:center;text-transform:uppercase;border-bottom:1px solid #000}.sig div{display:inline-block;width:45%;border-top:1px solid #000;text-align:center;margin:40px 2% 0}</style></head><body>'+$('doc').innerHTML.replace(/class="bl"/g,'')+'</body></html>';
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+html],{type:'application/msword'}));
  a.download=cur.t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-')+'.doc';
  a.click();URL.revokeObjectURL(a.href);
}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!$('auth').classList.contains('hide'))submitAuth()});
const s=api.session();if(s)enter(s);
