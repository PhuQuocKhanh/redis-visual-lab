'use strict';
const $=id=>document.getElementById(id);
const W=window.RedisWorkbench;
const M=window.RedisMotion;
const articles=window.REDIS_KNOWLEDGE||[];
const groups=['Nền tảng Redis','Cache với .NET','Tìm kiếm & index','Đồng thời','Hiệu năng & độ bền','Vận hành nâng cao'];
const labNames=['TTL và expiration','Đo bộ nhớ','String và Hash','Noeviction và OOM','Cache-aside .NET',null,'SCAN benchmark','Index Set và ZSet','Cache stampede','Khóa có token','Timeout .NET','Load và resilience','RDB và AOF','Pub/Sub và Streams'];
const escapeMap={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const e=s=>String(s??'').replace(/[&<>"']/g,c=>escapeMap[c]);
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
const p=s=>'<p>'+e(s)+'</p>';
const list=s=>'<ul class="compare">'+s.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>';
const https=s=>{try{const u=new URL(s);return u.protocol==='https:'?u.href:'';}catch{return '';}};
const source=(x)=>{const u=https(x.url);return u?'<a href="'+e(u)+'" target="_blank" rel="noopener noreferrer">'+e(x.title)+'</a>':e(x.title);};
const storeKey='redis-visual-lab-read-v1';
let learned=new Set();
try{const saved=JSON.parse(localStorage.getItem(storeKey)||'[]');if(Array.isArray(saved))learned=new Set(saved.filter(id=>articles.some(a=>a.id===id)));}catch{}
const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify([...learned]));}catch{}};
const ids=W.ids;
let timer=null,state=null,beforeState=null,lastOp=null,step=0,practiceId=null,openedMobile=false;
const by=id=>articles.find(x=>x.id===id);
const defaultArticle=()=>articles.find(x=>!learned.has(x.id)&&x.id!=='01')||by('01');
function diagram(parts,small=false){
 const c={plain:['#e8eee3','#bccab7','#d3ddcd'],lime:['#d7e7a6','#a1bd70','#b8d38c'],accent:['#f5a77b','#c85d39','#e88859']};
 const content=parts.map((part,i)=>{
   const x=45+i*205, y=118+(i===1?-18:0), [title,value,tone]=part,pal=c[tone];
   return '<g class="diagram-node" transform="translate('+x+','+y+')"><path fill="#3a5b3e" opacity=".12" d="M-13 72l81 28 93-37-63-19z"/><path stroke="#52745e" stroke-width="1.4" fill="'+pal[0]+'" d="M0 0l69-30 85 28-68 30z"/><path stroke="#52745e" stroke-width="1.4" fill="'+pal[1]+'" d="M0 0v53l86 28V28z"/><path stroke="#52745e" stroke-width="1.4" fill="'+pal[2]+'" d="M86 28v53l68-30V-2z"/><text x="69" y="108" text-anchor="middle" class="node-title">'+e(title)+'</text><text x="69" y="129" text-anchor="middle" class="node-value">'+e(value)+'</text></g>';
 }).join('');
 return '<svg '+(small?'aria-hidden="true"':'role="img" aria-label="'+e(parts.map(x=>x[0]+': '+x[1]).join('; '))+'"')+' viewBox="0 0 660 290"><path d="M65 169L565 169" stroke="#77947d" stroke-width="2" stroke-dasharray="4 7"/>'+content+'</svg>';
}
function toggleMobile(){
 openedMobile=!openedMobile;
 $('sidebar').classList.toggle('open',openedMobile);
 const button=$('mobile-menu');if(button)button.setAttribute('aria-expanded',String(openedMobile));
 if(openedMobile)$('sidebar').querySelector('summary')?.focus();
}
function sidebar(active,inPlay=false){
 const groupsHtml=groups.map((title,i)=>{
  const part=articles.slice(i*4,i*4+4), isOpen=i===0||part.some(x=>x.id===active);
  return '<details class="group" '+(isOpen?'open':'')+'><summary>Tuần '+(i+1)+' · '+e(title)+'</summary><ul>'+part.map(x=>'<li><a href="#'+(inPlay?'play':'learn')+'/'+x.id+'" '+(x.id===active?'aria-current="page"':'')+'><span class="num">'+x.id+'</span><span>'+e(x.title)+'</span>'+(learned.has(x.id)?'<span class="ok" aria-label="Đã học">✓</span>':'')+'</a></li>').join('')+'</ul></details>';
 }).join('');
 $('sidebar').innerHTML='<p class="sidebar-title">'+(inPlay?'Lộ trình Playground':'Bản đồ kiến thức')+'</p><div class="stats">'+learned.size+' / '+articles.length+' đã học · lưu trên thiết bị này<div class="meter" aria-hidden="true"><span style="width:'+(100*learned.size/Math.max(articles.length,1))+'%"></span></div></div>'+groupsHtml;
}
function mobileButton(){return '<button class="btn mobile-toggle" id="mobile-menu" aria-controls="sidebar" aria-expanded="'+openedMobile+'">Menu 24 chủ đề</button>';}
function home(){
 const go=defaultArticle();
 const cards=groups.map((g,i)=>{const a=articles[i*4];return '<a class="card" href="#learn/'+(a?.id||'01')+'"><span class="eyebrow">TUẦN '+(i+1)+'</span><strong>'+e(g)+'</strong><p>'+articles.slice(i*4,i*4+4).map(x=>e(x.title)).join(' · ')+'</p></a>';}).join('');
 return mobileButton()+'<section class="hero"><div class="hero-copy"><p class="eyebrow">Redis thực hành · .NET Backend</p><h1>Hiểu Redis bằng cách nhìn nó chạy.</h1><p>Từ một key có hạn dùng đến cache, luồng sự kiện và khả năng phục hồi. Đọc cơ chế, thử thay đổi trạng thái, rồi thử thao tác trên Redis cục bộ.</p><div class="hero-actions"><a class="btn primary" href="#learn/'+(go?.id||'02')+'">Vào '+(go?'buổi '+go.id:'lộ trình')+'</a><a class="btn" href="#play/02">Thử OOM</a></div></div><div class="hero-art">'+diagram([['Ứng dụng','đọc sản phẩm','plain'],['Redis','cache hit','accent'],['Kho giả','dữ liệu gốc','lime']],true)+'</div></section><div class="section-title"><h2>Học theo lộ trình</h2><p>24 chủ đề · 6 tuần</p></div><div class="grid">'+cards+'</div><div class="section-title"><h2>Playground tương tác</h2><p>24 mô phỏng trong trình duyệt, không chạy Redis thật</p></div><div class="grid">'+ids.map(k=>'<a class="card" href="#play/'+k+'"><span class="eyebrow">BUỔI '+k+'</span><strong>'+e(W.definitions[k].title)+'</strong><p>'+e(W.definitions[k].hint)+'</p></a>').join('')+'</div><p class="site-foot">Tiến độ bạn đánh dấu chỉ lưu trên trình duyệt này. Site không ghi nhận kết quả chạy Redis thật.</p>';
}
function learn(a){
 const i=articles.indexOf(a);
 const nav='<div class="article-nav">'+(i>0?'<a class="btn" href="#learn/'+articles[i-1].id+'">Buổi '+articles[i-1].id+'</a>':'<a class="btn" href="#home">Bản đồ</a>')+(i+1<articles.length?'<a class="btn" href="#learn/'+articles[i+1].id+'">Buổi '+articles[i+1].id+'</a>':'')+'</div>';
 const labLinks=a.labs.map(id=>'<li>Lab '+id+' · '+e(labNames[Number(id)-1]||'Thực hành')+'</li>').join('');
 return mobileButton()+'<p class="eyebrow">Kiến thức / Tuần '+Math.ceil(Number(a.id)/4)+' / Buổi '+a.id+'</p><h1>'+e(a.title)+'</h1><p class="lede">'+e(a.summary)+'</p><div class="chips">'+a.terms.map(x=>'<span class="pill">'+e(x)+'</span>').join('')+'</div>'+
 '<div class="content-layout article"><div><section class="panel" id="mechanism"><h2>Cơ chế hoạt động</h2>'+a.mechanism.map(p).join('')+'</section><section class="panel" id="decisions"><h2>Khi nào nên dùng?</h2>'+list(a.decision)+'</section><section class="panel" id="pitfalls"><h2>Lỗi hay gặp</h2>'+list(a.pitfalls)+'<div class="exercise-box"><h2>Tự kiểm tra</h2>'+p(a.question)+'<details><summary>Xem gợi ý trả lời</summary>'+p(a.answer)+'</details></div></section>'+nav+'</div>'+
 '<aside class="aside" aria-label="Tài liệu bài này"><section class="panel"><h2>Tự thực hành</h2>'+(W.definitions[a.id]?'<p><a class="btn primary" href="#play/'+a.id+'">Mở playground</a></p>':'')+(a.labs.length?'<p>Đề xuất bài lab để thực hành:</p><ul>'+labLinks+'</ul>':'<p>Thực hành độc lập trong ví dụ. Không có bài kiểm thử tự động riêng cho buổi này.</p>')+'<p><a href="#labs">Xem hướng dẫn thực hành</a></p><button class="btn" id="mark-read" aria-pressed="'+learned.has(a.id)+'">'+(learned.has(a.id)?'Đã học · bỏ đánh dấu':'Đánh dấu đã học')+'</button></section><section class="panel"><h2>Nguồn đọc thêm</h2><ul>'+a.sources.map(x=>'<li>'+source(x)+'</li>').join('')+'</ul></section></aside></div>';
}
function labs(){
 const rows=labNames.map((name,i)=>name?'<tr><td>Lab '+String(i+1).padStart(2,'0')+'</td><td>'+e(name)+'</td></tr>':'').join('');
 return mobileButton()+'<p class="eyebrow">THỰC HÀNH TRÊN MÁY</p><h1>Thử với Redis thật.</h1><p class="lede">Playground là mô phỏng. Nếu đã có Docker, thử Redis cục bộ để đối chiếu với Buổi 01. Dùng dữ liệu giả, không dùng máy chủ đang phục vụ ứng dụng.</p><section class="panel"><h2>Thử TTL trong Redis tạm</h2><p>Mở một Redis cục bộ mới. Đặt một key thử với thời hạn 15 giây, rồi kiểm tra số giây còn lại. Đọc key sau khi hết hạn: giá trị không còn và TTL trả về −2.</p><p><a href="#learn/01">Đọc lý thuyết TTL</a> · <a href="#play/01">Mở mô phỏng TTL</a></p></section><div class="panel scroll"><table class="lab-table"><caption class="eyebrow">Danh mục thực hành theo lộ trình</caption><thead><tr><th scope="col">Lab</th><th scope="col">Chủ đề</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
}
function play(id){
 const a=by(id), d=W.definitions[id], design=M.labels[id];
 if(practiceId!==id){practiceId=id;state=W.initial(id);beforeState=state;lastOp=null;step=0;}
 const ordinal=ids.indexOf(id), openTheory=!!a.playTheory;
 const selectors=groups.map((g,i)=>'<optgroup label="Tuần '+(i+1)+' · '+e(g)+'">'+ids.slice(i*4,i*4+4).map(k=>'<option value="'+k+'"'+(k===id?' selected':'')+'>Buổi '+k+' · '+e(W.definitions[k].title)+'</option>').join('')+'</optgroup>').join('');
 const next=ordinal<ids.length-1?'<a class="btn onward" href="#play/'+ids[ordinal+1]+'">Buổi '+ids[ordinal+1]+' <span aria-hidden="true">→</span></a>':'<a class="btn onward" href="#home">Về lộ trình <span aria-hidden="true">→</span></a>';
 return '<section class="studio-top" aria-label="Playground"><div class="studio-heading"><p class="eyebrow">PLAYGROUND <span aria-hidden="true">/</span> TUẦN '+Math.ceil(Number(id)/4)+'</p><h1>'+e(design.heading)+'</h1></div><label class="studio-picker"><span>Chọn Playground (24 buổi)</span><select id="select-play">'+selectors+'</select></label></section>'+
 '<div class="guided-shell"><section class="guided-main" aria-label="Sân khấu mô phỏng"><div class="stage-head"><span class="live-mark" aria-hidden="true"></span><span>Sân khấu</span><span class="stage-meta">Mô phỏng · Buổi '+id+'</span></div><div class="guided-stage" id="motion-canvas"></div>'+
 '<div class="guided-controls"><div class="transport"><button class="btn primary" id="auto-step" aria-pressed="false">Chạy minh họa</button><button class="btn" id="back-step" aria-label="Lùi một bước">← Lùi</button><button class="btn" id="next-step">Bước tiếp →</button></div><div class="timeline" id="timeline" aria-label="Các bước"></div></div>'+
 (d.actions.length?'<details class="freeplay"><summary>Tự thử lệnh</summary><div class="actions">'+d.actions.map(([k,label])=>'<button class="action" data-action="'+k+'">'+e(label)+'</button>').join('')+'</div></details>':'')+'</section>'+
 '<aside class="guided-aside panel explanation" aria-label="Giải thích và kiến thức"><div class="inspector-tabs" role="group" aria-label="Nội dung bên cạnh mô phỏng"><button type="button" id="show-guide" aria-pressed="true" aria-controls="guide-panel">Giải thích</button><button type="button" id="show-theory" aria-pressed="false" aria-controls="theory-panel">Kiến thức</button></div>'+
 '<div class="inspector-body" id="guide-panel"><div class="explanation-label"><span class="eyebrow" id="current-step"></span><span id="command-pill"></span></div><div id="explain" aria-live="polite"></div><ol class="practice-steps" id="steps"></ol><div class="inspector-actions"><button class="btn" id="reset-step">Đặt lại</button>'+next+'</div></div>'+
 '<div class="inspector-body theory-inspector" id="theory-panel" hidden>'+(openTheory?'<h2>Nắm ý chính trước khi chạy</h2><dl class="theory-points">'+a.playTheory.map(([title,body])=>'<dt>'+e(title)+'</dt><dd>'+e(body)+'</dd>').join('')+'</dl>':'<h2>'+e(a.title)+'</h2>'+p(a.summary)+'<details><summary>Cơ chế hoạt động</summary>'+a.mechanism.map(p).join('')+'</details>')+'<a class="btn" href="#learn/'+id+'">Đọc toàn bộ bài</a></div>'+
 '<details class="log-panel"><summary>Nhật ký mô phỏng</summary><div class="terminal" id="lab-log" role="log" aria-live="polite"></div></details></aside></div>';
}
function inspector(theory){
 $('theory-panel').hidden=!theory;$('guide-panel').hidden=theory;
 $('show-theory').setAttribute('aria-pressed',String(theory));
 $('show-guide').setAttribute('aria-pressed',String(!theory));
}
function updateScene(){
 const d=W.definitions[state.id], st=M.story(state.id,lastOp,state);
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 $('motion-canvas').innerHTML=M.render(state.id,beforeState||state,state,lastOp,!reduced);
 $('lab-log').innerHTML=state.log.length?state.log.map(x=>'<p>&gt; '+e(x)+'</p>').join(''):'<p class="empty">Chưa có bước nào.</p>';
 $('current-step').textContent=step===0?'CHUẨN BỊ':'BƯỚC '+step+' / '+d.steps.length;
 $('command-pill').innerHTML=st[2]?'<span class="signal-pill '+st[3]+'">'+e(st[2])+'</span>':'';
 $('explain').innerHTML='<h2>'+e(st[0])+'</h2><p>'+e(st[1])+'</p>';
 $('steps').innerHTML=d.steps.map(([,label],i)=>'<li'+(i===step-1?' class="current" aria-current="step"':'')+'>'+e(label)+'</li>').join('');
 $('timeline').innerHTML=d.steps.map(([,label],i)=>'<button type="button" class="step-button '+(i+1===step?'active':i+1<step?'past':'')+'" data-step="'+(i+1)+'" '+(i+1===step?'aria-current="step"':'')+' aria-label="Bước '+(i+1)+': '+e(label)+'">'+(i+1)+'</button>').join('');
 $('next-step').disabled=step>=d.steps.length;
 $('back-step').disabled=step<=0;
 $('auto-step').textContent=timer?'Tạm dừng':'Chạy minh họa';
 $('auto-step').setAttribute('aria-pressed',String(!!timer));
}
function stop(){if(timer){clearInterval(timer);timer=null;}}
function stepTo(k){
 const d=W.definitions[practiceId];step=Math.max(0,Math.min(k,d.steps.length));state=W.initial(practiceId);beforeState=state;lastOp=null;
 for(let i=0;i<step;i++){beforeState=state;lastOp=d.steps[i][0];state=W.shift(state,lastOp);}
 if(step>=d.steps.length)stop();
 updateScene();
}
function render(focus=false){
 stop();const [view,id]=(location.hash.slice(1)||'play/02').split('/');
 const a=view==='learn'?by(id):null, sim=view==='play'&&W.definitions[id]?id:null;
 let html=a?learn(a):sim?play(sim):view==='labs'?labs():home();
 $('main').innerHTML=html;
 document.body.classList.toggle('studio-view',!!sim);
 sidebar(a?.id||sim,!!sim);
 if(openedMobile)$('sidebar').classList.add('open');
 for(const link of $('topnav').querySelectorAll('a')){
   const section=link.getAttribute('href');const selected=sim?section==='#play/02':view==='labs'?section==='#labs':section==='#home';
   if(selected)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 }
 $('mobile-menu')?.addEventListener('click',toggleMobile);
 if(a){
   $('mark-read').addEventListener('click',()=>{if(learned.has(a.id))learned.delete(a.id);else learned.add(a.id);save();const b=$('mark-read');b.textContent=learned.has(a.id)?'Đã học · bỏ đánh dấu':'Đánh dấu đã học';b.setAttribute('aria-pressed',String(learned.has(a.id)));sidebar(a.id);});
 }
 if(sim){
 $('select-play').addEventListener('change',ev=>{location.hash='play/'+ev.target.value;});
 $('show-guide').addEventListener('click',()=>inspector(false));
 $('show-theory').addEventListener('click',()=>inspector(true));
 if(by(sim).playTheory)inspector(true);
 updateScene();
 $('main').querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>{stop();beforeState=state;lastOp=b.dataset.action;state=W.shift(state,lastOp);step=0;updateScene();}));
 $('next-step').addEventListener('click',()=>{inspector(false);stop();stepTo(step+1);});
 $('back-step').addEventListener('click',()=>{stop();stepTo(step-1);});
 $('reset-step').addEventListener('click',()=>{stop();stepTo(0);});
 $('timeline').addEventListener('click',ev=>{const b=ev.target.closest('[data-step]');if(b){const k=Number(b.dataset.step);inspector(false);stop();stepTo(k);$('timeline').querySelector('[data-step="'+k+'"]')?.focus();}});
 $('auto-step').addEventListener('click',()=>{
  if(timer){stop();updateScene();return;}
  inspector(false);
  if(step>=W.definitions[sim].steps.length)stepTo(0);
  timer=setInterval(()=>stepTo(step+1),2850);
  stepTo(step+1);
 });
 }
 document.title=(a?a.title:sim?W.definitions[sim].title:view==='labs'?'Lab chạy thật':'Bản đồ học')+' · Redis Visual Lab';
 if(focus){window.scrollTo(0,0);$('main').focus({preventScroll:true});}
}
const indexed=articles.map(a=>[a,norm([a.id,a.title,a.summary,...a.terms,...a.mechanism,...a.decision,...a.pitfalls].join(' '))]);
function search(){
 const q=norm($('search').value).trim(), tokens=q.split(/\s+/).filter(Boolean);
 const matching=indexed.filter(([,source])=>tokens.every(t=>source.includes(t))).sort(([a],[b])=>Number(norm(b.title).includes(q))-Number(norm(a.title).includes(q)));
 $('search-counter').textContent=q?(matching.length+' chủ đề phù hợp'):'Gõ từ khóa, hoặc mở một chủ đề dưới đây.';
 $('search-results').innerHTML=matching.map(([a])=>'<li><a href="#learn/'+a.id+'"><span class="num">'+a.id+'</span> '+e(a.title)+'<small>'+e(a.summary)+'</small></a></li>').join('');
}
function openSearch(){search();if(!$('search-dialog').open)$('search-dialog').showModal();$('search').focus();}
$('open-search').addEventListener('click',openSearch);
document.addEventListener('keydown',event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();openSearch();}if(event.key==='Enter'&&document.activeElement===$('search')){const a=$('search-results').querySelector('a');if(a){event.preventDefault();a.click();}}});
$('search').addEventListener('input',search);
$('search-results').addEventListener('click',evt=>{if(evt.target.closest('a'))$('search-dialog').close();});
$('sidebar').addEventListener('click',evt=>{if(evt.target.closest('a')){openedMobile=false;$('sidebar').classList.remove('open');}});
window.addEventListener('hashchange',()=>render(true));
render();
