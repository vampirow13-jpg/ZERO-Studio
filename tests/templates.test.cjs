const assert=require('node:assert/strict'),fs=require('node:fs'),S=require('../app/web/templates.js');
const sets=[],sizes=['1080x1920','1920x1080','1920x816','1080x1080','1080x1350','1440x1080'];
const p={fps:30000/1001,fpsNum:30000,fpsDen:1001,assets:[{id:'still',kind:'image'},{id:'short',kind:'video',duration:325},{id:'long',kind:'video',duration:5000}]};
for(const entry of S.storyboards)for(let i=0;i<=sizes.length;i++){
 const opt=i===0?{}:{size:sizes[i-1],from:S.shotPlan(entry).map(()=>44),title:'Дневник путешественника. Из Петербурга к подножию гор через четыре маленьких города',sub:'Воспоминания о друзьях и самых удивительных событиях осени',kicker:'Путешествия и приключения'};
 const q=S.makeStory(entry,opt,p),lanes=q.clips.filter(c=>c.track==='tm-v'),labels=q.clips.filter(c=>c.role20);
 assert.equal(lanes.length,S.shotPlan(entry).length);assert.equal(labels.length,3);assert.equal(new Set(labels.map(c=>c.track)).size,3);
 for(const [n,c] of lanes.entries()){
  if(n)assert(Math.abs(c.start-lanes[n-1].start-lanes[n-1].duration)<.01);
  assert(!c.join||c.join.overlay08&&c.join.leftId===lanes[n-1].id);
  if(c.asset!=='still')assert(c.duration+c.in<=p.assets.find(a=>a.id===c.asset).duration+.01);
  assert.equal(c.color05.look,S.layout20.theme(entry).look)
 }
 sets.push({id:entry.id,w:q.width,h:q.height,labels});
 const changes={title:'День, который мы запомним. Вокруг озера и по лесным тропам, с остановкой у тихой пристани',tag:'ПУТЕВЫЕ ЗАМЕТКИ И НАБЛЮДЕНИЯ',sub:'Смелые идеи начинаются с простого шага. Три разных взгляда на одни и те же события'};
 const revised=labels.map(c=>{
  const patch=S.layout20.refit(c,changes[c.role20],q);
  assert(patch,entry.id+' '+c.role20+' '+q.width);
  assert.equal(patch.text.replace(/\s/g,''),changes[c.role20].replace(/\s/g,''));
  return {...c,...patch}
 });
 sets.push({id:entry.id+'-custom',w:q.width,h:q.height,labels:revised})
}
if (process.argv[2]) fs.writeFileSync(process.argv[2],JSON.stringify(sets));
console.log('Generated',sets.length,'template layouts');
