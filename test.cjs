const assert = require('node:assert/strict');
const model = require('./docs/workbench.js');
const seq = (id, actions) => actions.reduce((s, action) => model.shift(s, action), model.initial(id));
assert.equal(model.ttl(seq('01',['ex','time','keep'])),20);
assert.equal(model.ttl(seq('01',['ex','time','time','time'])),-2);
assert.equal(model.ttl(seq('01',['ex','plain'])),-1);
assert.match(seq('02',['write']).log[0],/OOM/);
assert.match(seq('02',['del','write']).log[0],/OK/);
assert.equal(seq('02',['volatile','write']).entries.some(x=>x.name==='sku:02'),false);
assert.equal(seq('06',['get','get','update','get']).cache,100);
assert.equal(seq('06',['get','update','invalidate','get']).cache,125);
assert.equal(seq('09',['next','next']).cursor,'4');
assert.deepEqual(seq('09',['next','next','next','next']).matches,['sku:07','sku:21','sku:31']);
console.log('10 assertions, 4 independent simulations: PASS');
global.RedisWorkbench = model;
require('./docs/motion.js');
const view = global.RedisMotion;
const full = model.initial('02');
const o = model.shift(full,'write');
assert.match(view.story('02','write',o)[0],/từ chối/);
assert.match(view.render('02',full,o,'write',true),/animateMotion.*L273/);
assert.doesNotMatch(view.render('02',full,o,'write',false),/animateMotion/);
const miss = seq('06',['get']);
const hit = seq('06',['get','get']);
assert.equal((view.render('06',model.initial('06'),miss,'get',true).match(/<animateMotion/g)||[]).length,3);
assert.equal((view.render('06',miss,hit,'get',true).match(/<animateMotion/g)||[]).length,2);
console.log('5 assertions for moving signals, distinct cache paths and reduced motion: PASS');

const fs=require('node:fs');
const vm=require('node:vm');
const knowledge={window:{}};
vm.runInNewContext(fs.readFileSync('docs/content.js','utf8'),knowledge);
const coverage=knowledge.window.REDIS_KNOWLEDGE;
assert.deepEqual([...coverage].map(x=>x.id),model.ids);
assert.equal(coverage.length,24);
assert.ok(coverage.every(x=>!Object.hasOwn(x,'example')));
assert.doesNotMatch(fs.readFileSync('docs/app.js','utf8'),/id="example"|a\.example|<pre><code>/);
let guidedSteps=0;
for(const id of model.ids){
 const def=model.definitions[id], row=model.scenarios[id];
 assert.ok(def.title&&def.hint&&view.labels[id]);
 let state=model.initial(id);
 assert.match(view.render(id,state,state,null,true),/<svg/);
 if(row){
  assert.ok(row.nodes.length>=3 && row.nodes.length<=4);
  assert.equal(row.nodes.length,row.initial.length);
  assert.deepEqual(model.shift(state,'s99'),state);
 }
 for(const [op,label] of def.steps){
   guidedSteps++;
   const next=model.shift(state,op);
   assert.ok(label && view.story(id,op,next)[1]);
   assert.match(view.render(id,state,next,op,true),/<animateMotion/);
   assert.doesNotMatch(view.render(id,state,next,op,false),/<animateMotion/);
   if(row){
    const [title,why,from,to,values]=row.steps[next.frame-1];
    assert.equal(title,label);
    assert.ok(why && from>=0 && to>=0 && from<row.nodes.length && to<row.nodes.length && from!==to);
    assert.equal(values.length,row.nodes.length);
    assert.equal(next.frame,state.frame+1);
   }
   state=next;
 }
}
console.log('24 Playground routes and '+guidedSteps+' guided steps: PASS');

assert.deepEqual([...coverage].filter(x=>x.playTheory).map(x=>x.id),['05','06','07','08']);
assert.ok(coverage.filter(x=>x.playTheory).every(x=>x.playTheory.length===3 && x.playTheory.every(([heading,body])=>heading.length>5 && body.length>50)));
assert.doesNotMatch(JSON.stringify(model.scenarios['05']),/StringSetAsync|GetDatabase\(/);
console.log('Week 2: 4 theory-first lessons: PASS');

for (const path of ['docs/content.js','docs/scenarios.js','docs/app.js']) {
 assert.doesNotMatch(fs.readFileSync(path,'utf8'),/\b(version|tenant|outbox|namespace)\b/i);
}
assert.deepEqual(['07','08','24'].map(id=>model.scenarios[id].title),['Cache kết quả không tìm thấy','Đặt tên key tránh đụng nhau','Tổng kết: Từ điển nhỏ có cache']);
console.log('Public learning content uses the replacement topics: PASS');
