(function(root){
'use strict';
const definitions={
'01':{
 title:'TTL: đồng hồ của key', hint:'TTL đếm xuống từ lúc ghi; KEEPTTL không làm mới đồng hồ.',
 steps:[['ex','Tạo key với EX 30'],['time','Chờ 10 giây'],['keep','Ghi mới với KEEPTTL'],['time','Để thời gian chạy tiếp'],['plain','Ghi bằng SET thường']],
 actions:[['ex','SET EX 30'],['time','+10 giây'],['keep','SET KEEPTTL'],['plain','SET thường'],['read','Đọc TTL']]
},
'02':{
 title:'Redis đầy bộ nhớ', hint:'Mô hình 3 ô, mỗi key chiếm 1 ô. Redis thật đo bộ nhớ bằng byte và LRU chỉ là gần đúng.',
 steps:[['write','SET khi bộ nhớ đầy'],['read','GET vẫn đọc được'],['del','DEL giải phóng một ô'],['write','SET ghi lại thành công']],
 actions:[['write','Ghi key mới'],['read','GET'],['del','DEL'],['none','noeviction'],['volatile','volatile-lru'],['all','allkeys-lru']]
},
'06':{
 title:'Cache-aside: ai ghé database?', hint:'Ứng dụng quyết định đọc và nạp lại. Redis không tự đọc database.',
 steps:[['get','Đọc lần đầu: cache miss'],['get','Đọc lần hai: cache hit'],['update','Giá thay đổi ở kho dữ liệu'],['get','Giá cache cũ vẫn còn'],['invalidate','Xóa cache sau cập nhật'],['get','Lần đọc sau nạp giá mới']],
 actions:[['get','GET sản phẩm'],['update','Cập nhật giá'],['invalidate','Xóa cache'],['expire','Hết TTL']]
},
'09':{
 title:'SCAN: một vòng quét có trang rỗng',hint:'Trang minh họa có sẵn để nhìn được cursor. COUNT là gợi ý và thứ tự trên Redis thật có thể khác.',
 steps:[['next','Batch đầu: có một key khớp'],['next','Batch rỗng nhưng cursor ≠ 0'],['next','Có key khớp ở batch tiếp theo'],['next','Cursor 0: kết thúc']],
 actions:[['next','SCAN tiếp'],['index','Đọc index đã duy trì']]
}
};
const scenarios=root.RedisScenarios||(typeof require==='function'?require('./scenarios.js'):{});
for(const [id,row] of Object.entries(scenarios)){
 const steps=row.steps.map(([label],i)=>['s'+(i+1),label]);
 definitions[id]={title:row.title,hint:row.hint,steps,actions:[]};
}
const ids=Object.keys(definitions).sort();
function initial(id){
  if(id==='01')return {id,now:0,expires:null,value:null,log:[]};
  if(id==='02')return {id,policy:'noeviction',entries:[{name:'sku:01',ttl:false},{name:'sku:02',ttl:true},{name:'sku:03',ttl:false}],newId:4,log:[]};
  if(id==='06')return {id,price:100,cache:null,miss:0,hit:0,log:[]};
  if(id==='09')return {id,page:0,cursor:'0 (bắt đầu)',matches:[],log:[]};
  if(Object.hasOwn(scenarios,id))return {id,frame:0,log:[]};
  throw Error('Unknown simulation');
}
function shift(s,op){
 const n=JSON.parse(JSON.stringify(s));let line='';
 if(Object.hasOwn(scenarios,n.id)){
  const frame=Number(op?.slice(1));
  if(op!=='s'+(n.frame+1)||!scenarios[n.id].steps[frame-1])return n;
  n.frame=frame;n.log.unshift(scenarios[n.id].steps[frame-1][0]);return n;
 }
 if(n.id==='01'){
  if(op==='time'){n.now+=10;if(n.expires!==null&&n.expires<=n.now){n.value=null;n.expires=null;}line='Thời gian giả lập: '+n.now+'s';}
  else if(op==='ex'){n.value='sổ tay';n.expires=n.now+30;line='SET ... EX 30 → OK';}
  else if(op==='keep'){n.value='sổ tay mới';line='SET ... KEEPTTL → OK; không đặt lại thời hạn';}
  else if(op==='plain'){n.value='sổ tay thường';n.expires=null;line='SET thường → OK; loại TTL cũ';}
  else if(op==='read')line='TTL → '+ttl(n);
 }
 if(n.id==='02'){
  if(op==='none'||op==='volatile'||op==='all'){n.policy=({none:'noeviction',volatile:'volatile-lru',all:'allkeys-lru'})[op];line='Đổi policy minh họa: '+n.policy;}
  if(op==='write'){
   if(n.entries.length===3){
    const i=n.policy==='allkeys-lru'?0:n.policy==='volatile-lru'?n.entries.findIndex(x=>x.ttl):-1;
    if(i<0)line='OOM → không có ô có thể giải phóng theo policy';
    else {const removed=n.entries.splice(i,1)[0].name;n.entries.push({name:'sku:0'+n.newId++,ttl:false});line='OK → evict '+removed+' để có chỗ ghi';}
   }else {n.entries.push({name:'sku:0'+n.newId++,ttl:false});line='OK → ghi thành công sau khi có chỗ';}
  }
  if(op==='read'){
   const saved=n.entries.shift();if(saved)n.entries.push(saved); // oldest to newest
   line=saved?'GET '+saved.name+' → có dữ liệu':'GET → (nil)';
  }
  if(op==='del'){const item=n.entries.shift();line=item?'DEL '+item.name+' → 1':'DEL → 0';}
 }
 if(n.id==='06'){
  if(op==='get'){if(n.cache!==null){n.hit++;line='HIT → Redis trả giá '+n.cache;}else{n.miss++;n.cache=n.price;line='MISS → đọc kho giả, nạp vào cache giá '+n.cache;}}
  if(op==='update'){n.price+=25;line='Kho giả cập nhật giá '+n.price+'; cache không tự đổi';}
  if(op==='invalidate'||op==='expire'){n.cache=null;line=op==='invalidate'?'DEL → lần đọc tới sẽ miss':'TTL hết → cache mất hiệu lực';}
 }
 if(n.id==='09'){
  const pages=[['7',['sku:07']],['4',[]],['2',['sku:21']],['0',['sku:31']]];
  if(op==='next'){if(n.page<pages.length){const p=pages[n.page++];n.cursor=p[0];n.matches.push(...p[1]);line='cursor '+p[0]+' → '+(p[1].join(', ')||'trang rỗng; tiếp tục');}else line='Đã hoàn thành vòng quét, reset để thử lại';}
  if(op==='index')line='Index trả thẳng sku:07, sku:21, sku:31 nếu đã được duy trì đúng.';
 }
 if(line)n.log=[line,...n.log].slice(0,7);
 return n;
}
function ttl(s){return s.value===null?-2:s.expires===null?-1:s.expires-s.now;}
function blocks(s){
 if(s.id==='01')return [['Ứng dụng','SET / TTL','plain'],['Redis',s.value===null?'không có key':s.value,'accent'],['Đồng hồ',ttl(s)>=0?('TTL '+ttl(s)+'s'):'TTL '+ttl(s),'lime']];
 if(s.id==='02')return Array.from({length:3},(_,i)=>{const k=s.entries[i];return ['Ô '+(i+1),k?k.name+(k.ttl?' · có TTL':''):'trống',k?(k.ttl?'lime':'accent'):'plain'];});
 if(s.id==='06')return [['Ứng dụng','hit '+s.hit+' · miss '+s.miss,'plain'],['Redis',s.cache===null?'chưa cache':'giá '+s.cache,'accent'],['Kho giả','giá '+s.price,'lime']];
 return [['Cursor',String(s.cursor),'plain'],['Batch','đã đọc '+s.page+'/4','accent'],['Kết quả',s.matches.length+' key khớp','lime']];
}
const api={definitions,ids,initial,shift,blocks,ttl,scenarios};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RedisWorkbench=api;
})(globalThis);
