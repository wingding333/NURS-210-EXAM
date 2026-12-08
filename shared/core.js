const store={get(k,d){try{const v=localStorage.getItem(COURSE.prefix+k);return v==null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem(COURSE.prefix+k,JSON.stringify(v))}catch(e){}}};
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const label=t=>CH[t.ch]?CH[t.ch].short:'';
function wrapTables(h){return h}
const VIEWS={};
const curView=()=>location.hash.slice(1)||'mock';
function route(){const v=curView(),fn=VIEWS[v]||VIEWS.mock;document.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-current',b.dataset.v===v||(v==='mockrun'&&b.dataset.v==='mock')?'page':'false'));
  $('#main').innerHTML='<div class=wrap>'+fn()+'</div>';$('#main').scrollTop=0;if(fn.after)fn.after()}
window.addEventListener('hashchange',route);
