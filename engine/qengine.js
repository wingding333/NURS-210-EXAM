/* Question engine: mc, sata (+/-), mx (matrix single), mxm (matrix multiple, +/-), cloze, bow (bowtie), hl (highlight +/-).
   Item: {id,tp,fmt,stem,ex?,o|rows+cols|s+b|c+a+m|p, st, src}
   Option tuple: [text, correct(1/0), rationale] */
const QRES=store.get('qres',{}); // id -> [score,max]
function saveRes(id,s,m){QRES[id]=[s,m];store.set('qres',QRES)}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const TOPIC=id=>G.find(t=>t.id===id);
function fmtLabel(f){return{num:'Calculation',mc:'Multiple choice',sata:'Select all that apply',mx:'Matrix',mxm:'Matrix (multiple response)',cloze:'Drop-down cloze',bow:'Bowtie',hl:'Highlight'}[f]}
function exhibitHTML(ex,uid){if(!ex)return'';const tabs=ex.map((t,i)=>`<button class="xt${i?'':' on'}" onclick="xtab('${uid}',${i})">${esc(t[0])}</button>`).join('');
  return `<div class=exhibit id="x-${uid}"><div class=xtabs>${tabs}</div>${ex.map((t,i)=>`<div class="xp${i?' hidden':''}">${wrapTables(t[1])}</div>`).join('')}</div>`}
function xtab(uid,i){const r=document.getElementById('x-'+uid);r.querySelectorAll('.xt').forEach((b,j)=>b.classList.toggle('on',i===j));r.querySelectorAll('.xp').forEach((p,j)=>p.classList.toggle('hidden',i!==j))}
let QN=0;
function renderQ(q,host,opts={}){const uid='q'+(++QN);const st={sel:{},done:false};
  const ord=(q.o)?shuffle(q.o.map((x,i)=>i)):null;
  const rowOrd=(q.rows)?shuffle(q.rows.map((x,i)=>i)):null;
  const bOrd=(q.b)?q.b.map(bl=>shuffle(bl.map((x,i)=>i))):null;
  const bow=(q.fmt==='bow')?{c:shuffle(q.c.map((x,i)=>i)),a:shuffle(q.a.map((x,i)=>i)),m:shuffle(q.m.map((x,i)=>i))}:null;
  const t=TOPIC(q.tp);
  host.innerHTML=`<div class="q card" id="${uid}"><div class=qmeta><span class="pill ${t?CH[t.ch].cls:''}">${t?('Ch '+t.ch+' · '+label(t)):''}</span><span class=pill>${fmtLabel(q.fmt)}</span>${opts.counter?`<span class=qcount>${opts.counter}</span>`:''}</div>
  ${exhibitHTML(q.ex,uid)}<div class=stem>${q.stem}</div><div class=qbody></div><div class=qact><button class="btn primary sub">Submit</button></div><div class=qres></div></div>`;
  const root=document.getElementById(uid),body=root.querySelector('.qbody');
  const f=q.fmt;
  if(f==='mc'||f==='sata'){body.innerHTML=(f==='sata'&&!/select all that apply/i.test(q.stem)?'<p class=hint>Select all that apply.</p>':'')+ord.map((i,k)=>`<button class=opt data-i=${i}><span class=box>${f==='sata'?'':String.fromCharCode(65+k)}</span><span>${q.o[i][0]}</span></button>`).join('');
    body.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(st.done)return;const i=+b.dataset.i;
      if(f==='mc'){st.sel={};body.querySelectorAll('.opt').forEach(x=>x.classList.remove('on'))}
      st.sel[i]=!st.sel[i];b.classList.toggle('on',!!st.sel[i])})}
  if(f==='mx'||f==='mxm'){body.innerHTML=`<div class=tablewrap><table class="t mxt"><tr><th>${q.rowHead||'Finding'}</th>${q.cols.map(c=>`<th class=c>${c}</th>`).join('')}</tr>${rowOrd.map(r=>`<tr data-r=${r}><td>${q.rows[r][0]}</td>${q.cols.map((c,ci)=>`<td class=c data-l="${esc(c)}"><button class="cell ${f}" data-r=${r} data-c=${ci} aria-label="${esc(c)}"></button></td>`).join('')}</tr>`).join('')}</table></div>`;
    body.querySelectorAll('.cell').forEach(b=>b.onclick=()=>{if(st.done)return;const r=+b.dataset.r,c=+b.dataset.c;st.sel[r]=st.sel[r]||{};
      if(f==='mx'){st.sel[r]={};body.querySelectorAll(`.cell[data-r="${r}"]`).forEach(x=>x.classList.remove('on'))}
      st.sel[r][c]=!st.sel[r][c];b.classList.toggle('on',!!st.sel[r][c])})}
  if(f==='cloze'){let html=q.s;q.b.forEach((bl,bi)=>{html=html.replace('{'+bi+'}',`<select class=dd data-b=${bi}><option value="">Select…</option>${bOrd[bi].map(i=>`<option value=${i}>${bl[i][0]}</option>`).join('')}</select>`)});
    body.innerHTML=`<p class=cloze>${html}</p>`;body.querySelectorAll('.dd').forEach(s=>s.onchange=()=>{st.sel[s.dataset.b]=s.value===''?null:+s.value})}
  if(f==='bow'){const col=(k,lab,n)=>`<div class=bcol><b>${lab}</b><small>Choose ${n}</small>${bow[k].map(i=>`<button class=opt data-k=${k} data-i=${i}><span class=box></span><span>${q[k][i][0]}</span></button>`).join('')}</div>`;
    body.innerHTML=`<div class=bowfig><div class=bslot>Action to take</div><div class=bslot>Action to take</div><div class="bslot mid">Condition most likely experiencing</div><div class=bslot>Parameter to monitor</div><div class=bslot>Parameter to monitor</div></div><div class=bowgrid>${col('a','Actions to take',2)}${col('c','Potential conditions',1)}${col('m','Parameters to monitor',2)}</div>`;
    st.sel={a:{},c:{},m:{}};body.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(st.done)return;const k=b.dataset.k,i=+b.dataset.i,lim=k==='c'?1:2;
      if(st.sel[k][i]){delete st.sel[k][i];b.classList.remove('on');return}
      if(Object.keys(st.sel[k]).length>=lim){if(lim===1){st.sel[k]={};body.querySelectorAll(`.opt[data-k=c]`).forEach(x=>x.classList.remove('on'))}else return}
      st.sel[k][i]=true;b.classList.add('on')})}
  if(f==='hl'){body.innerHTML=`<p class=hint>Click to highlight. Click again to remove.</p><div class=hlp>${q.p.map((s,i)=>typeof s==='string'?`<span>${s}</span>`:`<button class=hlx data-i=${i}>${s[0]}</button>`).join(' ')}</div>`;
    body.querySelectorAll('.hlx').forEach(b=>b.onclick=()=>{if(st.done)return;const i=+b.dataset.i;st.sel[i]=!st.sel[i];b.classList.toggle('on',!!st.sel[i])})}
  if(f==='num'){body.innerHTML=`<div class=numrow><input class=numin type=text inputmode=decimal placeholder="Your answer" aria-label="Your answer"><span class=numu>${q.unit||''}</span></div><p class=hint>${q.hint||'Round as the question directs.'}</p>`;
    body.querySelector('.numin').oninput=e=>{st.sel.v=e.target.value.replace(/,/g,'').trim()}}
  root.querySelector('.sub').onclick=()=>{if(st.done)return;const r=grade(q,st);if(r===null){root.querySelector('.qres').innerHTML='<p class=warnmsg>Answer every part before submitting.</p>';return}
    st.done=true;root.querySelector('.qact').remove();root.classList.add('graded');saveRes(q.id,r.s,r.m);
    root.querySelector('.qres').innerHTML=r.html+(q.st?`<p class=strat><b>Test-taking strategy:</b> ${q.st}</p>`:'')+(q.src?`<p class=srcl>Source: ${q.src}</p>`:'')+
      `<div class=scoreline>Score: <b>${r.s}/${r.m}</b></div>`;
    if(typeof Gx!=='undefined')Gx.award(r.s,r.m,host);if(opts.onDone)opts.onDone(r.s,r.m);if(typeof Intr!=='undefined')Intr.tick()};
  return uid}
const YR=(sel,cor)=>sel?`<b class=${cor?'yc':'yi'}>Your response is ${cor?'correct':'incorrect'}:</b> `:`<b class=nc>Not selected (${cor?'this option is correct':'this option is incorrect'}):</b> `;
function optRow(text,cor,sel,rat){return `<div class="ro ${cor?'rc':'ri'}"><div class=rohead><span class="badge ${cor?'bc':'bi'}">${cor?'CORRECT':'INCORRECT'}</span>${sel?'<span class="badge my">My Answer</span>':''}<span class=rot>${text}</span></div><div class=rorat>${YR(sel,cor)}${rat}</div></div>`}
function tally(nc,cs,ni,ci){return `<div class=tally>There were ${nc} correct responses, and you correctly selected ${cs} of those.<br>There were ${ni} incorrect responses, and you correctly identified ${ci} of those.</div>`}
function grade(q,st){const f=q.fmt;let s=0,m=0,html='';
  if(f==='num'){const v=parseFloat(st.sel.v);if(isNaN(v))return null;m=1;const ok=Math.abs(v-q.ans)<=(q.tol||0);s=ok?1:0;
    html=`<div class="ro ${ok?'rc':'ri'}"><div class=rohead><span class="badge ${ok?'bc':'bi'}">${ok?'CORRECT':'INCORRECT'}</span><span class="badge my">My Answer</span><span class=rot>${esc(st.sel.v)} ${q.unit||''}</span></div><div class=rorat><b class=${ok?'yc':'yi'}>Your response is ${ok?'correct':'incorrect'}:</b> the answer is <b>${q.ans.toLocaleString()} ${q.unit||''}</b>.</div></div><div class=steps>${q.steps}</div>`;
    return{s,m,html}}
  if(f==='mc'){const i=Object.keys(st.sel).find(k=>st.sel[k]);if(i==null)return null;m=1;s=q.o[i][1]?1:0;
    html=q.o.map((o,j)=>optRow(o[0],o[1],+i===j,o[2])).join('')}
  if(f==='sata'){if(!Object.values(st.sel).some(Boolean))return null;let cs=0,wi=0,nc=0,ni=0;
    q.o.forEach((o,j)=>{const sel=!!st.sel[j];if(o[1]){nc++;if(sel)cs++}else{ni++;if(sel)wi++}});m=nc;s=Math.max(0,cs-wi);
    html=tally(nc,cs,ni,ni-wi)+q.o.map((o,j)=>optRow(o[0],o[1],!!st.sel[j],o[2])).join('')}
  if(f==='hl'){const keys=q.p.map((x,i)=>typeof x==='string'?null:i).filter(x=>x!=null);if(!keys.some(i=>st.sel[i]))return null;let cs=0,wi=0,nc=0,ni=0;
    keys.forEach(i=>{const sel=!!st.sel[i];if(q.p[i][1]){nc++;if(sel)cs++}else{ni++;if(sel)wi++}});m=nc;s=Math.max(0,cs-wi);
    html=tally(nc,cs,ni,ni-wi)+keys.map(i=>optRow(q.p[i][0],q.p[i][1],!!st.sel[i],q.p[i][2])).join('')}
  if(f==='mx'){if(q.rows.some((r,i)=>!st.sel[i]||!Object.values(st.sel[i]).some(Boolean)))return null;m=q.rows.length;
    html=q.rows.map((r,i)=>{const pick=+Object.keys(st.sel[i]).find(k=>st.sel[i][k]);const ok=pick===r[1];if(ok)s++;
      return `<div class="ro ${ok?'rc':'ri'}"><div class=rohead><span class="badge ${ok?'bc':'bi'}">${ok?'CORRECT':'INCORRECT'}</span><span class=rot>${r[0]}</span></div><div class=rorat><b class=${ok?'yc':'yi'}>Your response is ${ok?'correct':'incorrect'}:</b> you chose <b>${q.cols[pick]}</b>; the answer is <b>${q.cols[r[1]]}</b>. ${r[2]}</div></div>`}).join('')}
  if(f==='mxm'){if(!q.rows.some((r,i)=>st.sel[i]&&Object.values(st.sel[i]).some(Boolean)))return null;let cs=0,wi=0,nc=0,ni=0;
    html=q.rows.map((r,i)=>{const picks=q.cols.map((c,ci)=>!!(st.sel[i]&&st.sel[i][ci]));const cor=q.cols.map((c,ci)=>r[1].includes(ci));
      picks.forEach((p,ci)=>{if(cor[ci]){nc++;if(p)cs++}else{ni++;if(p)wi++}});const ok=picks.every((p,ci)=>p===cor[ci]);
      return `<div class="ro ${ok?'rc':'ri'}"><div class=rohead><span class="badge ${ok?'bc':'bi'}">${ok?'CORRECT':'INCORRECT'}</span><span class=rot>${r[0]}</span></div><div class=rorat><b class=${ok?'yc':'yi'}>Your response is ${ok?'correct':'incorrect'}:</b> you chose <b>${q.cols.filter((c,ci)=>picks[ci]).join(', ')||'nothing'}</b>; the answer is <b>${q.cols.filter((c,ci)=>cor[ci]).join(', ')}</b>. ${r[2]}</div></div>`}).join('');
    m=nc;s=Math.max(0,cs-wi);html=tally(nc,cs,ni,ni-wi)+html}
  if(f==='cloze'){if(q.b.some((b,i)=>st.sel[i]==null))return null;m=q.b.length;
    html=q.b.map((bl,bi)=>{const pick=st.sel[bi];const ok=!!bl[pick][1];if(ok)s++;const right=bl.findIndex(o=>o[1]);
      return `<div class=clz><b>Blank ${bi+1}</b>${bl.map((o,j)=>optRow(o[0],o[1],j===pick,o[2])).join('')}</div>`}).join('')}
  if(f==='bow'){const ks=['a','c','m'],need={a:2,c:1,m:2};if(ks.some(k=>Object.keys(st.sel[k]).length!==need[k]))return null;m=5;
    const nm={a:'Actions to take',c:'Condition most likely',m:'Parameters to monitor'};
    html=ks.map(k=>`<div class=clz><b>${nm[k]}</b>${q[k].map((o,j)=>{const sel=!!st.sel[k][j];if(sel&&o[1])s++;return optRow(o[0],o[1],sel,o[2])}).join('')}</div>`).join('')}
  return{s,m,html}}
