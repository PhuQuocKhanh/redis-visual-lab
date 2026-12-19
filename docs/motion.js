(function(root){
'use strict';
const e=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const labels={
  '02':{
    label:'Eviction & OOM', heading:'Redis đầy bộ nhớ thì sao?',
    start:['Bộ nhớ đang đầy','Ba ô đều có key. Chính sách noeviction không cho Redis tự bỏ key để lấy chỗ. Bấm Chạy minh họa để theo dõi lệnh ghi đầu tiên.'],
    ops:{
      write:s=>s.log[0]?.startsWith('OOM')?['Lệnh ghi bị từ chối','Gói SET đến Redis nhưng không vào được: bộ nhớ đầy, không có ô nào được phép giải phóng. Các key cũ vẫn nguyên.','SET','error']:['Lệnh ghi thành công','Redis đặt key mới vào ô trống hoặc thay key được policy chọn. So sánh bảng ô với bước ngay trước đó.','SET','ok'],
      read:()=>['Đọc vẫn được','GET không cần cấp chỗ cho một key mới. Redis trả dữ liệu đã lưu dù lệnh ghi ở bước trước thất bại.','GET','ok'],
      del:()=>['Một ô được giải phóng','Bạn chủ động xóa một key bằng DEL. noeviction không cấm xóa key; lệnh ghi kế tiếp có thể dùng chỗ vừa trống.','DEL','ok'],
      none:()=>['Đổi sang noeviction','Redis không tự loại key để nhường chỗ. Ghi tiếp khi đầy có thể nhận OOM.','CONFIG','info'],
      volatile:()=>['Đổi sang volatile-lru','Chỉ key có TTL là ứng viên bị loại. Khi không có key có TTL, ghi tiếp có thể vẫn nhận OOM.','CONFIG','info'],
      all:()=>['Đổi sang allkeys-lru','Mọi key đều có thể là ứng viên. Mô hình này chọn key ít dùng gần đây nhất; Redis thật dùng LRU gần đúng.','CONFIG','info']
    }
  },
  '01':{
    label:'TTL',heading:'Theo dõi vòng đời một key',
    start:['Key chưa tồn tại','Bắt đầu bằng SET EX 30 để tạo key có thời hạn. Vạch thời gian sẽ thay đổi khi bạn tiến đồng hồ.'],
    ops:{
      ex:()=>['Bắt đầu đếm thời gian','EX 30 đặt thời điểm hết hạn sau 30 giây kể từ lệnh này.','SET EX','ok'],
      time:s=>s.value===null?['Key đã hết hạn','Khi tới hạn, GET xem key như không còn tồn tại; TTL báo -2.','+10s','info']:['Thời gian còn lại giảm','Vạch đếm lùi trong Redis giảm khi đồng hồ tiến thêm 10 giây.','+10s','info'],
      keep:()=>['Giữ mốc hết hạn','KEEPTTL không cộng lại 30 giây. Nó giữ nguyên mốc hết hạn của key nếu trước đó key có TTL.','KEEPTTL','ok'],
      plain:()=>['Gỡ thời hạn cũ','SET thường ghi đè giá trị và bỏ TTL cũ; TTL trả -1 khi key vẫn tồn tại.','SET','ok'],
      read:()=>['Đọc TTL','TTL trả số giây còn lại, -1 nếu không có hạn, -2 nếu không có key.','TTL','info']
    }
  },
  '06':{
    label:'Cache-aside',heading:'Theo dấu cache hit và miss',
    start:['Cache đang trống','Nhìn đường đi từ Client qua Redis. Nếu không có key, ứng dụng phải đọc kho gốc rồi lấp cache.'],
    ops:{
      get:s=>s.log[0]?.startsWith('MISS')?['Cache miss: phải đọc kho gốc','Redis không có giá. Ứng dụng đọc kho giả, ghi lại vào cache và trả kết quả.','MISS','info']:['Cache hit: quay về ngay','Redis đã có giá, nên bỏ qua kho giả. Đây là chỗ cache tiết kiệm một lượt đọc.','HIT','ok'],
      update:()=>['Giá trong kho đã đổi','Cache không tự đổi khi kho gốc đổi giá. Nếu không xóa, lượt đọc tiếp có thể vẫn thấy giá cũ.','UPDATE','info'],
      invalidate:()=>['Cache bị xóa','Ứng dụng xóa bản cache sau cập nhật kho. Lần đọc kế tiếp phải nạp giá mới.','DEL','ok'],
      expire:()=>['TTL kết thúc','Cache mất hiệu lực khi tới hạn. Lần đọc sau gặp miss và có thể nạp cache lại.','EXPIRE','info']
    }
  },
  '09':{
    label:'SCAN cursor',heading:'Quét từng trang với SCAN',
    start:['Con trỏ bắt đầu ở 0','Mỗi lần bấm SCAN tiếp, dữ liệu được quét qua một trang minh họa. Trang rỗng không có nghĩa là đã xong.'],
    ops:{
      next:s=>s.cursor==='0'?['Cursor 0: xong một vòng','Chỉ khi server trả cursor 0 thì vòng lặp mới kết thúc. Có thể cần khử trùng kết quả nếu dùng trong một quy trình thực.','SCAN','ok']:s.cursor==='4'?['Trang rỗng nhưng chưa xong','Không key nào khớp trang này, nhưng cursor khác 0. Phải tiếp tục truy vấn với cursor mới.','SCAN','info']:['Đọc thêm một trang','MATCH lọc key trong phần được quét; COUNT chỉ gợi ý nỗ lực mỗi lượt, không cam kết kích thước trang.','SCAN','ok'],
      index:()=>['Tra theo index có sẵn','Nếu đã duy trì index từ lúc ghi, bạn có thể đọc thẳng tập ID cần tìm mà không phải quét cả keyspace.','INDEX','ok']
    }
  }
};
const extra=root.RedisScenarios||root.RedisWorkbench.scenarios;
for(const [id,row] of Object.entries(extra))labels[id]={label:row.title,heading:row.title};
function story(id,op,s){
 if(Object.hasOwn(extra,id)){
  const frame=extra[id].steps[s.frame-1];
  return frame?[frame[0],frame[1],'','info']:['Trước khi bắt đầu',extra[id].hint,'','info'];
 }
 const row=labels[id];
 if(!op||!row.ops[op])return [...row.start,'','info'];
 return row.ops[op](s);
}
function packet(word,path,color,delay=0,ms=700){
 return '<g class="signal" opacity="0"><rect x="-26" y="-13" width="52" height="26" rx="9" fill="'+color+'"/><text y="4" text-anchor="middle" font-size="10" font-weight="800" fill="white">'+e(word)+'</text><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur="'+ms+'ms" begin="'+delay+'ms" fill="remove"/><animateMotion path="'+path+'" dur="'+ms+'ms" begin="'+delay+'ms" fill="remove"/></g>';
}
function node(x,y,name,value,tone,previous){
 return '<g transform="translate('+x+' '+y+')"><path d="M-24 7L0-8l88 0 28 15-27 30H2z" fill="#efdfcf"/><rect width="96" height="57" x="0" y="-24" rx="10" fill="'+tone+'" stroke="#776475" stroke-width="1.3"/><text x="48" y="0" text-anchor="middle" class="scene-name">'+e(name)+'</text><text x="48" y="17" text-anchor="middle" class="scene-value">'+e(value)+'</text>'+ (previous!==undefined?'<text x="48" y="52" text-anchor="middle" class="scene-caption">'+e(previous)+'</text>':'')+'</g>';
}
function memory(before,after,op,move){
 const from=before.entries,to=after.entries, write=op==='write',del=op==='del',render=op?from:to;
 const oldNames=from.map(k=>k.name),newNames=to.map(k=>k.name);
 const get=op==='read';
 const deleted=(del||write)?oldNames.find(k=>!newNames.includes(k)):null, added=write?newNames.find(k=>!oldNames.includes(k)):null;
 const slots=Array.from({length:3},(_,i)=>{
  const a=to[i],z=render[i],display=get?a:z,x=290+i*93;
  const tile=(k,cls)=>'<g class="'+cls+'"><rect x="'+(x+12)+'" y="114" width="66" height="55" rx="11" fill="'+(k.ttl?'#dff0ce':'#ffd9ba')+'" stroke="'+(k.ttl?'#609176':'#d98b67')+'"/><text x="'+(x+45)+'" y="139" text-anchor="middle" class="scene-name">'+e(k.name)+'</text><text x="'+(x+45)+'" y="155" text-anchor="middle" class="scene-value">'+(k.ttl?'Có TTL':'Không TTL')+'</text></g>';
  let contents='';
  if(move&&op&&(del||write)&&!get){
   if(z&&(!a||a.name!==z.name))contents+=tile(z,(z.name===deleted?'tile-out':'tile-swap'));
   if(a&&(!z||a.name!==z.name))contents+=tile(a,(a.name===added?'tile-in':'tile-next'));
   if(a&&z&&a.name===z.name)contents+=tile(a,'');
  }else if(a||display)contents+=tile(a||display,'');
  return '<rect x="'+x+'" y="103" width="89" height="77" rx="13" fill="#fffaf1" stroke="#b99c86" stroke-dasharray="5 4"/>'+contents;
 }).join('');
 return '<path d="M110 135H290" stroke="#9a8fa1" stroke-width="2" stroke-dasharray="5 6"/><path d="M257 97l39-28h253l43 28-40 99H298z" fill="#f2dfc9" stroke="#d9b394"/><text x="422" y="86" class="scene-caption" text-anchor="middle">REDIS · '+e(after.policy)+'</text>'+node(43,135,'Ứng dụng','Gửi lệnh','#fff9f1')+slots+'<text x="422" y="214" text-anchor="middle" class="scene-caption">Bộ nhớ: '+to.length+' / 3 ô</text>';
}
function render(id,before,after,op,move){
 const st=story(id,op,after), color=st[3]==='error'?'#a22b3e':st[3]==='ok'?'#11705e':'#915117';
 let base='',sig='';
 if(Object.hasOwn(extra,id)){
  const row=extra[id], frame=row.steps[after.frame-1], prev=row.steps[before.frame-1];
  const values=frame?.[4]||row.initial||row.nodes.map(()=>'—');
  const earlier=prev?.[4]||row.initial||row.nodes.map(()=>'—');
  const pos=i=>86+i*(484/(row.nodes.length-1));
  const [from,to]=frame?.slice(2,4)||[];
  base='<path d="M86 132H570" stroke="#a49aab" stroke-width="2" stroke-dasharray="5 6"/>'+
   row.nodes.map((name,i)=>{
    const x=pos(i), changed=values[i]!==earlier[i];
    return '<g class="scenario-node '+(move&&changed?'scenario-change':'')+'" transform="translate('+x+' 145)"><rect x="-63" y="-30" width="126" height="68" rx="12" fill="'+(i===to?'#f8d5b9':i===from?'#e4eed0':'#fff9f1')+'" stroke="#776475"/><text y="-5" text-anchor="middle" class="scene-name">'+e(name)+'</text><text y="17" text-anchor="middle" class="scene-value">'+e(values[i])+'</text></g>';
   }).join('')+'<text x="328" y="218" text-anchor="middle" class="scene-caption">'+(after.frame?'Bước '+after.frame+' / '+row.steps.length:'Trạng thái ban đầu')+'</text>';
  if(frame)sig=packet('Bước '+after.frame,'M'+pos(from)+' 95 Q'+((pos(from)+pos(to))/2)+' 42 '+pos(to)+' 95',color,0,850);
 }else if(id==='02'){base=memory(before,after,op,move);if(op==='write')sig=packet(st[2],st[3]==='error'?'M140 135L273 135L210 135':'M140 135L370 135',color);
 else if(op==='read')sig=packet('GET','M140 125L280 125',color,0,550)+packet('DATA','M280 154L140 154',color,480,580);
 else if(op==='del')sig=packet('DEL','M140 135L321 135',color,0,680);
 else if(op)sig=packet(st[2],'M140 135L270 135',color);
 } else if(id==='06'){
 base='<path d="M138 130H517" stroke="#a49aab" stroke-width="2" stroke-dasharray="5 6"/>'+
  node(43,130,'Ứng dụng','Hit '+after.hit+' / Miss '+after.miss,'#fff9f1')+
  node(276,130,'Redis',after.cache===null?'Trống':'Giá '+after.cache,'#ffd9ba')+
  node(519,130,'Kho giả','Giá '+after.price,'#dff0ce');
 if(op==='get'){sig=packet('GET','M140 116L266 116',color,0,510);
 if(st[2]==='MISS')sig+=packet('MISS','M377 116L511 116',color,470,580)+packet('DATA','M513 151L152 151','#11705e',930,720);
 else sig+=packet('HIT','M269 152L145 152',color,480,630);}
 else if(op==='update')sig=packet('UPDATE','M145 116L514 116',color,0,960);
 else if(op)sig=packet(st[2],'M140 116L270 116',color);
 } else if(id==='01'){
 const ttl=root.RedisWorkbench.ttl(after), width=Math.max(0, Math.min(270, ttl*9));
 base=node(50,121,'Ứng dụng','SET / TTL','#fff9f1')+
 node(276,121,'Redis',after.value?'Có key':'Không có key','#ffd9ba')+
 node(510,121,'TTL',String(ttl)+(ttl>=0?'s':''),'#dff0ce')+
 '<path d="M148 121H275M376 121H508" stroke="#a49aab" stroke-width="2" stroke-dasharray="5 6"/>'+
 '<rect x="193" y="197" width="270" height="13" rx="6" fill="#e9d8c8"/><rect class="'+(op==='time'?'clock-fill':'')+'" x="193" y="197" width="'+width+'" height="13" rx="6" fill="#18836a" style="--previous-width:'+Math.max(0, Math.min(270, root.RedisWorkbench.ttl(before)*9))+'px;--next-width:'+width+'px"/>';
 if(op)sig=packet(st[2],op==='time'?'M375 108L508 108':'M143 107L274 107',color);
 }else {
 base='<path d="M72 125H580" stroke="#a49aab" stroke-width="2" stroke-dasharray="5 6"/>'+[1,2,3,4].map((k,i)=>node(55+i*149,130,'Trang '+k,after.page===k?'Đang xem':after.page>k?'Đã quét':'Chưa quét',after.page===k?'#ffd9ba':'#fff9f1')).join('')+
 '<text x="325" y="210" text-anchor="middle" class="scene-caption">Cursor: '+e(after.cursor)+' · Đã thấy '+after.matches.length+' key khớp</text>';
 if(op)sig=packet(st[2],op==='index'?'M80 76H568':'M68 76H'+(Math.min(4,after.page)*149-45),color);
 }
 return '<svg class="redis-scene" role="img" aria-label="'+e(st[0])+'" viewBox="0 0 656 270"><defs><pattern id="mesh" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#8878b8" opacity=".22"/></pattern><radialGradient id="stage-glow" cx="50%" cy="48%" r="64%"><stop offset="0%" stop-color="#fff"/><stop offset="100%" stop-color="#eee9fb"/></radialGradient></defs><rect width="656" height="270" rx="18" fill="url(#stage-glow)"/><rect width="656" height="270" rx="18" fill="url(#mesh)"/>'+base+(move?sig:'')+'</svg>';
}
root.RedisMotion={labels,story,render};
})(globalThis);
