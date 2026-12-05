const get = id => document.getElementById(id);
const canvas = get('battle');
const ctx = canvas.getContext('2d');
const stages = [
  { roman:'I', melee:true, enemy:'Goblins', title:'The Goblin Raid', intro:'Green-skinned raiders spill out of the woods. Recruit your defenders and hold the gate.', waves:[7,10,13], hp:25, speed:72, damage:3.5, reward:9, color:'#88ab54' },
  { roman:'II', melee:true, enemy:'Skeletons', title:'The Ossuary March', intro:'The dead rise beneath the moon. Bone ranks are closing on the keep.', waves:[9,12,15], hp:43, speed:61, damage:4.95, reward:12, color:'#d6cfb5' },
  { roman:'III', melee:true, enemy:'Death Knights', title:'The Black Vanguard', intro:'The Death Knight Host has reached Blackthorn. Spend your last reserves and hold the line.', waves:[9,12,16], hp:76, speed:51, damage:7.15, reward:17, color:'#90799f' }
];
const rangedEnemies = [
  { ...stages[0], name:'Goblin Bow Raider', melee:false, archer:true, antiAir:true, range:180, rate:2.1, shotColor:'#ffc571' },
  { ...stages[1], name:'Skeleton Bone Archer', melee:false, archer:true, antiAir:true, range:230, rate:2.25, shotColor:'#e4dfcd' },
  { ...stages[2], name:'Death Knight Crossbowman', melee:false, archer:true, antiAir:true, range:275, rate:2.5, shotColor:'#e0a2ff' }
];
const bosses = [
  [
    { name:'Goblin War Captain', melee:true, hp:109, speed:57, damage:5.5, reward:26, color:'#a6ad56', scale:1.45 },
    { name:'Goblin Chieftain', melee:true, hp:206, speed:47, damage:8.5, reward:48, color:'#c2a357', scale:2 }
  ],
  [
    { name:'Bone Champion', melee:true, hp:166, speed:48, damage:7.15, reward:38, color:'#e5ddbf', scale:1.45 },
    { name:'Giant Skeleton Elephant', melee:true, sprite:'elephant', hp:303, speed:41, damage:10.45, reward:65, color:'#e3c085', scale:2 }
  ],
  [
    { name:'Dread Marshal', melee:true, hp:246, speed:42, damage:9.75, reward:52, color:'#b5a0ca', scale:1.45 },
    { name:'Black Knight', melee:true, sprite:'greatsword', hp:446, speed:34, damage:14.95, reward:90, color:'#c898be', scale:2 }
  ]
];
const enemyClassTypes=[
  { name:'Warlock', antiAir:true, art:'warlock', range:215, rate:3.4, damageScale:1.15, radius:60, fireball:true, shotColor:'#ff895b' },
  { name:'Bone Priest', art:'priest', heal:.18, range:120, rate:3.1 },
  { name:'Assassin', melee:true, art:'assassin', hpScale:.55, speedScale:1.28, damageScale:1.45, dodge:.25, rate:1.3 },
  { name:'War Bard', antiAir:true, art:'bard', damageScale:.55, aura:145, radius:66, rate:1.6 },
  { name:'Dread Dragoon', antiAir:true, art:'dragoon', airborne:true, range:160, rate:4.3, damageScale:1.8, speedScale:.68, spear:true, shotColor:'#dad0ff' }
];
const enemyRosters=stages.map((stage,index)=>[
  stage,
  rangedEnemies[index],
  ...enemyClassTypes.map(({hpScale=1,speedScale=1,damageScale=1,melee=false,...profile})=>({
    ...stage,
    ...profile,
    melee,
    hp:Math.round(stage.hp*hpScale),
    speed:stage.speed*speedScale,
    damage:stage.damage*damageScale
  }))
]);
const troopTypes = [
  { name:'Soldier', melee:true, icon:'⚔', description:'Marches out to fight in melee.', cost:30, damage:13, rate:.72, range:29, hp:90, move:84, color:'#d8a465' },
  { name:'Archer', archer:true, antiAir:true, icon:'➶', description:'Fires long-range arrows that lose damage over distance.', cost:45, damage:3, rate:.82, range:500, color:'#a3ba75' },
  { name:'Mage', antiAir:true, icon:'✷', description:'Hurls slow, long-range fireballs from the castle base.', cost:65, damage:19, rate:3.6, range:740, splash:7, radius:52, fireball:true, color:'#ff9c56' },
  { name:'White Mage', icon:'✚', description:'Follows the frontline and heals wounded troops.', cost:50, heal:20, rate:1.9, range:115, hp:52, move:91, color:'#eee5d4' },
  { name:'Rogue', melee:true, icon:'†', description:'Hits hard, has 24 health, and dodges 25% of attacks.', cost:35, damage:32, rate:.65, range:29, hp:24, dodge:.25, move:112, color:'#b18be1' },
  { name:'Bard', antiAir:true, icon:'♫', description:'Marches out, deals 4 area damage, and boosts nearby allies’ attack speed by 20%.', cost:55, damage:4, rate:1.35, range:82, splash:4, radius:60, aura:150, hp:62, move:76, color:'#efbd75' },
  { name:'Dragoon', antiAir:true, icon:'↘', description:'Throws a spear for 68 damage every 4.6s. Takes half damage from ground melee attacks.', cost:95, damage:68, rate:4.6, range:155, airborne:true, hp:70, move:50, color:'#93ddf7' },
  { name:'Cavalry', melee:true, mounted:true, description:'Mounted frontline fighter with 165 health and 26 melee damage.', cost:85, damage:26, rate:.9, range:34, hp:165, move:102, color:'#afcbf8' },
  { name:'Marksman', antiAir:true, volley:true, description:'Advances on foot and shoots up to two enemies for 13 damage each. Has 35 health.', cost:60, damage:13, rate:1.35, range:170, hp:35, move:86, color:'#aadcd2' }
];
function loadSprite(name){
  const image=new Image();
  image.src=`sprites/${name}.png`;
  return image;
}
const recruitSprites=['soldier','archer','mage','white-mage','rogue','bard','dragoon','cavalry','marksman-twin-crossbow'].map(loadSprite);
const soldierMotionArt=loadSprite('soldier-motion-frames');
const soldierMotionFrame={width:144,height:96,anchorX:65,anchorY:84,figureHeight:76};
const enemySprites=new Map();
[
  ['goblin','bow-raider','war-captain','goblin-chieftain'],
  ['skeleton','bone-archer','bone-champion','skeleton-elephant'],
  ['dark-knight','crossbowman','dread-marshal','black-knight']
].forEach((names,index)=>{
  const faction=['goblin','skeleton','death-knight'][index];
  const roster=enemyRosters[index];
  const profiles=[...roster.slice(0,2),...bosses[index]];
  names.forEach((name,slot)=>enemySprites.set(profiles[slot],loadSprite(name)));
  roster.slice(2).forEach(profile=>{
    enemySprites.set(profile,loadSprite(`${faction}-${profile.art}`));
  });
});
const consumableDamage={antiAir:true};
const shopItems = [
  { name:'Mending Draught', icon:'♦', description:'Restores 25 castle health.', cost:40, use:() => { game.hp = Math.min(100,game.hp+25); }, available:() => game.hp < 100 },
  { name:'Ironbark Tonic', icon:'⬟', description:'Halves castle damage for 12s.', cost:30, use:() => { game.ward=12; }, available:() => game.ward === 0 },
  { name:'Fury Elixir', icon:'✦', description:'Boosts allied damage by 50% for 12s.', cost:35, use:() => { game.fury=12; }, available:() => game.fury === 0 },
  { name:'Emberfall', icon:'♨', description:'Deals 36 damage to every enemy, including flying Dragoons.', cost:50, color:'#ff865a', use:() => game.enemies.forEach(enemy => { hit(enemy,36,consumableDamage); burst(enemy.x,enemy.y-15,'#ff865a'); }) },
  { name:'Winter’s Grasp', icon:'❄', description:'Freezes all enemies for 6s.', cost:35, color:'#8adcff', use:() => { game.frost=6; game.enemies.forEach(enemy => burst(enemy.x,enemy.y-15,'#8adcff')); } },
  { name:'Dread Pulse', icon:'◈', description:'Knocks every enemy back.', cost:30, color:'#e499ff', use:() => game.enemies.forEach(enemy => { enemy.x+=180; burst(enemy.x,enemy.y-15,'#e499ff'); }) }
];
const gate = 253;
const ground = 390;
const spikeCantrip={cost:35, damage:18, charges:6};
const spikeSlots=[gate+310,gate+410,gate+510,gate+610];
let game, market = 'troops', last = 0, lootTimer;
const stageTracks=['goblin-raid','ossuary-march','black-vanguard'];
const stageMusic=get('stage-music');
const soundMenu=get('sound-menu');
const soundLevels={music:4,attack:5};
let playingTrack;
let resumeAfterSound=false;
try{
  const saved=JSON.parse(localStorage.getItem('blackthorn-sound'));
  for(const kind of Object.keys(soundLevels)){
    if(Number.isFinite(saved?.[kind])&&saved[kind]>=0&&saved[kind]<=100)soundLevels[kind]=saved[kind];
  }
}catch{}
function applySoundLevels(){
  for(const [kind,value] of Object.entries(soundLevels)){
    get(`${kind}-volume`).value=value;
    get(`${kind}-level`).textContent=`${value}%`;
  }
  stageMusic.volume=soundLevels.music/100;
  attackAudio.setVolume(soundLevels.attack/100);
}
function syncStageMusic(){
  const playing=game.state==='active'||atIntermission()||soundMenu.open;
  if(!soundLevels.music||!playing){
    stageMusic.pause();
    return;
  }
  const track=stageTracks[game.stage];
  if(track!==playingTrack){
    stageMusic.pause();
    playingTrack=track;
    stageMusic.src=`music/${track}.mp3`;
  }
  if(stageMusic.paused)stageMusic.play().catch(()=>{});
}
for(const kind of Object.keys(soundLevels)){
  get(`${kind}-volume`).oninput=event=>{
    soundLevels[kind]=Number(event.target.value);
    applySoundLevels();
    try{localStorage.setItem('blackthorn-sound',JSON.stringify(soundLevels));}catch{}
    syncStageMusic();
  };
}
get('sound-open').onclick=()=>{
  attackAudio.unlock();
  resumeAfterSound=game.state==='active';
  if(resumeAfterSound)game.state='paused';
  soundMenu.showModal();
  refresh();
};
soundMenu.addEventListener('close',()=>{
  if(resumeAfterSound)game.state='active';
  resumeAfterSound=false;
  refresh();
});
get('attack-preview').onclick=()=>attackAudio.unlock().then(()=>attackAudio.play('blade',true));
applySoundLevels();
function reset(){
  clearTimeout(lootTimer);
  playingTrack=undefined;
  get('loot-popup').hidden=true;
  game = { hp:100, gold:100, stage:0, wave:0, state:'ready', training:0, inventory:shopItems.map(()=>0), lastDrop:'', traps:[], enemies:[], allies:[], shots:[], particles:[], tower:0, towerSide:0, spawn:0, pending:[], rosterBag:[], next:0, frost:0, ward:0, fury:0, time:0, nextCoin:5, message:'Towers fire automatically', feedback:0 };
  refresh();
}
function info(message){game.message=message;game.feedback=3;renderHud();}
function stage(){return stages[game.stage];}
function refresh(){
  get('stages').innerHTML=stages.map((s,i)=>`<div class="step ${i===game.stage?'current':i<game.stage?'done':''}" ${i===game.stage?'aria-current="step"':''}><i>${i<game.stage?'✓':s.roman}</i><div><b>${s.enemy}</b><small>Stage ${i+1}</small></div></div>`).join('');
  const active=game.state==='active';
  get('pause').disabled=!active && game.state!=='paused';
  get('pause').textContent=game.state==='paused'?'▶  Resume':'Ⅱ  Pause';
  get('overlay').hidden=active;
  const result=game.state==='victory'||game.state==='lost';
  const waveBreak=game.state==='ready'&&game.wave>0;
  const stageBreak=game.state==='ready'&&game.stage>0&&!game.wave;
  const shopping=atIntermission();
  get('shop-panel').hidden=!shopping;
  get('skills').hidden=!shopping;
  get('shop-continue').hidden=!shopping;
  if(!shopping&&market==='skills')selectMarket('troops');
  get('eyebrow').textContent=result?'SIEGE COMPLETE':`STAGE ${stage().roman} · ${stage().enemy.toUpperCase()}`;
  get('headline').textContent=({paused:'Siege Paused',victory:'The Keep Stands',lost:'Blackthorn Has Fallen'})[game.state]||(waveBreak?`Wave ${game.wave} Cleared`:stageBreak?'Stage Cleared':stage().title);
  get('intro').textContent=({paused:'Your defenders are holding position.',victory:'You survived all three stages and saved Blackthorn Keep.',lost:'The enemy broke through the gate. Rally a new defense.'})[game.state]||(shopping?'Shop for supplies and prepare for the next attack.':stage().intro);
  get('start').textContent=({paused:'Resume Siege',victory:'Play Again',lost:'Try Again'})[game.state]||(waveBreak?`Begin Wave ${game.wave+1}`:game.stage?'Begin Next Stage':'Begin Siege');
  get('shop-continue').textContent=get('start').textContent;
  renderInventory();
  renderHud();
  syncStageMusic();
}
function renderHud(){
  get('hp').textContent=`${Math.ceil(game.hp)} / 100`;
  get('health').style.width=`${game.hp}%`;
  get('gold').textContent=`◉ ${game.gold}`;
  get('stage').textContent=`STAGE ${stage().roman}`;
  get('wave').textContent=game.wave?`Wave ${game.wave} / 3`:'Awaiting siege';
  get('remaining').textContent=game.state==='active'?`${game.enemies.length+game.pending.length} enemies left`:game.state==='ready'?'Prepare your defenses':'';
  const boss=game.enemies.find(enemy=>enemy.boss&&enemy.hp>0);
  get('boss').hidden=!boss;
  if(boss){
    get('boss-name').textContent=boss.profile.name;
    get('boss-health').style.width=`${100*boss.hp/boss.profile.hp}%`;
    get('boss-value').textContent=`${Math.ceil(boss.hp)} / ${boss.profile.hp}`;
  }
  const effects=[['Ironbark',game.ward],['Fury',game.fury],['Freeze',game.frost]].filter(([,time])=>time>0).map(([label,time])=>`${label} ${Math.ceil(time)}s`);
  const status=game.feedback>0?game.message:effects.join(' · ')||'Towers fire automatically';
  if(get('status').textContent!==status)get('status').textContent=status;
  document.querySelectorAll('[data-recruit]').forEach(button=>{
    const item=troopTypes[Number(button.dataset.recruit)];
    button.disabled=!(game.state==='ready'||game.state==='active')||game.gold<item.cost;
  });
  document.querySelectorAll('[data-supply]').forEach(button=>{
    const item=shopItems[Number(button.dataset.supply)];
    button.disabled=!atIntermission()||game.gold<item.cost||Boolean(item.available&&!item.available());
  });
  document.querySelectorAll('[data-loot]').forEach(button=>{
    button.disabled=!canUseItem(Number(button.dataset.loot));
  });
  get('upgrade').disabled=!atIntermission()||game.gold<trainingCost();
  get('buy-spikes').disabled=!atIntermission()||game.gold<spikeCantrip.cost||game.traps.length>=spikeSlots.length;
  get('trap-slots').textContent=`${game.traps.length} / ${spikeSlots.length} traps deployed`;
}
function atIntermission(){
  return game.state==='ready'&&(game.wave>0||game.stage>0);
}
function trainingCost(){return 60+game.training*30;}
function renderTraining(){
  get('training-rank').textContent=`Rank ${game.training} · +${game.training*10}% attack damage`;
  get('upgrade').textContent=`Upgrade · ◉ ${trainingCost()}`;
}
function canUseItem(index){
  const item=shopItems[index];
  return (game.state==='ready'||game.state==='active')&&
    (index<3||game.enemies.some(enemy=>enemy.hp>0))&&(!item.available||item.available());
}
function renderInventory(){
  const inventory=get('inventory');
  inventory.hidden=!atIntermission()&&!game.inventory.some(Boolean)&&!game.lastDrop;
  if(inventory.hidden)return;
  const items=shopItems.map((item,index)=>game.inventory[index]?
    `<button data-loot="${index}" title="${item.description}" aria-label="Use ${item.name}">${item.icon} ${item.name} ×${game.inventory[index]}</button>`:'').join('');
  const note=game.lastDrop||'Bosses drop a random potion or spell.';
  inventory.innerHTML=`<div><h3>Item Stash</h3><p>${note}</p></div><div class="loot-items">${items||'<span>No stored items</span>'}</div>`;
}
function useItem(index){
  const item=shopItems[index];
  info(`${item.name} used`);
  item.use();
  game.enemies=game.enemies.filter(enemy=>enemy.hp>0);
  renderHud();
}
get('inventory').onclick=event=>{
  const button=event.target.closest('[data-loot]');
  if(!button||button.disabled)return;
  const index=Number(button.dataset.loot);
  if(!game.inventory[index]||!canUseItem(index))return;
  game.inventory[index]--;
  renderInventory();
  useItem(index);
};
function selectMarket(name){
  if(name==='skills'&&!atIntermission())return;
  market=name;
  for(const id of ['troops','skills']){
    get(id).classList.toggle('active',id===name);
    get(id).setAttribute('aria-pressed',String(id===name));
  }
  get('cards').hidden=name!=='troops';
  get('training').hidden=name!=='skills';
  renderTraining();
  renderHud();
}
function renderMarketCards(){
  get('cards').innerHTML=troopTypes.map((item,i)=>
    `<article class="card"><span class="icon" aria-hidden="true"><img src="${recruitSprites[i].getAttribute('src')}" alt=""></span><div><h3>${item.name}</h3><p>${item.description}</p></div><button class="price" data-recruit="${i}" aria-label="Buy ${item.name} for ${item.cost} coins">◉ ${item.cost}</button></article>`
  ).join('');
  get('supplies').innerHTML=shopItems.map((item,i)=>
    (i===0||i===3?`<div class="group">${i===0?'Potions':'Spells'}</div>`:'')+
    `<article class="card"><span class="icon" aria-hidden="true" style="color:${item.color||'#e9bfa8'}">${item.icon}</span><div><h3>${item.name}</h3><p>${item.description}</p></div><button class="price" data-supply="${i}" aria-label="Buy ${item.name} for ${item.cost} coins">◉ ${item.cost}</button></article>`
  ).join('');
}
get('troops').onclick=()=>selectMarket('troops');
get('skills').onclick=()=>selectMarket('skills');
get('upgrade').onclick=()=>{
  const cost=trainingCost();
  if(!atIntermission()||game.gold<cost)return;
  game.gold-=cost;
  game.training++;
  renderTraining();
  info(`Combat Training upgraded · +${game.training*10}% attack damage`);
};
get('cards').onclick=event=>{
  const button=event.target.closest('[data-recruit]');
  if(!button||button.disabled)return;
  const type=Number(button.dataset.recruit);
  const item=troopTypes[type];
  if(!item||game.gold<item.cost||!(game.state==='ready'||game.state==='active'))return;
  game.gold-=item.cost;
  const slot=game.allies.filter(ally=>ally.type===type).length;
  game.allies.push({type,x:item.move?gate-8:type===1?201+(slot%5)*8:213+(slot%5)*7,y:item.airborne?ground-110:type===1?157:ground,hp:item.hp,cooldown:0});
  info(`${item.name} recruited`);
};
get('buy-spikes').textContent=`◉ ${spikeCantrip.cost}`;
get('buy-spikes').setAttribute('aria-label',`Buy Spike Cantrip for ${spikeCantrip.cost} coins`);
get('spike-details').textContent=`Places a spike trap immediately. Deals ${spikeCantrip.damage} damage to each ground enemy that crosses it, up to ${spikeCantrip.charges} enemies.`;
get('buy-spikes').onclick=()=>{
  if(!atIntermission()||game.gold<spikeCantrip.cost)return;
  const x=spikeSlots.find(slot=>!game.traps.some(trap=>trap.x===slot));
  if(x===undefined)return;
  game.gold-=spikeCantrip.cost;
  game.traps.push({x, charges:spikeCantrip.charges, crossed:new WeakSet(), flashUntil:0});
  info('Spike trap placed');
};
get('supplies').onclick=event=>{
  const button=event.target.closest('[data-supply]');
  if(!button||button.disabled||!atIntermission())return;
  const index=Number(button.dataset.supply);
  const item=shopItems[index];
  if(!item||game.gold<item.cost||(item.available&&!item.available()))return;
  game.gold-=item.cost;
  if(index>=3){
    game.inventory[index]++;
    renderInventory();
    info(`${item.name} added to your stash`);
  }else useItem(index);
};
function selectEnemyClass(){
  if(!game.rosterBag.length)game.rosterBag=[...enemyRosters[game.stage]];
  const index=Math.floor(Math.random()*game.rosterBag.length);
  return game.rosterBag.splice(index,1)[0];
}
function startWave(){
  const count=stage().waves[game.wave];
  game.pending=Array.from({length:count},selectEnemyClass);
  if(game.wave===1)game.pending.splice(Math.ceil(count/3),0,bosses[game.stage][0]);
  if(game.wave===2)game.pending.push(bosses[game.stage][1]);
  game.wave++;
  game.spawn=.15;
  info(`${stage().enemy} incoming · Wave ${game.wave}`);
}
get('start').onclick=()=>{
  if(game.state==='lost'||game.state==='victory'){reset();selectMarket('troops');return;}
  attackAudio.unlock();
  if(game.state==='ready')startWave();
  game.state='active';
  refresh();
};
get('shop-continue').onclick=()=>{
  get('start').onclick();
  get('battlefield').scrollIntoView?.({block:'nearest'});
};
function togglePause(){
  if(game.state==='active')game.state='paused';
  else if(game.state==='paused')game.state='active';
  refresh();
}
get('pause').onclick=togglePause;
window.addEventListener('keydown',event=>{if(event.code==='Escape'&&!soundMenu.open)togglePause();});
function dodges(unit,chance){
  if(!chance||Math.random()>=chance)return false;
  burst(unit.x,unit.y-12,'#d8b5ff','Dodge');
  return true;
}
function showLoot(item){
  const popup=get('loot-popup');
  get('loot-icon').textContent=item.icon;
  get('loot-label').textContent=item.name;
  popup.style.setProperty?.('--loot-color',item.color||'#f0c377');
  popup.hidden=false;
  clearTimeout(lootTimer);
  lootTimer=setTimeout(()=>{popup.hidden=true;},1600);
}
function damageMultiplier(attacker,target){
  if(!target.airborne||attacker?.antiAir)return 1;
  return attacker?.melee ? .5 : 0;
}
function archerDamage(attacker,distance){
  if(!attacker.archer)return 1;
  const falloff=Math.max(0,distance/attacker.range-.25)/.75;
  return 1-Math.min(1,falloff)*.5;
}
const towerArcher={antiAir:true,archer:true,range:410};
function hit(enemy,damage,attacker){
  const multiplier=damageMultiplier(attacker,enemy.profile);
  if(enemy.hp<=0||!multiplier||dodges(enemy,enemy.profile.dodge))return;
  enemy.hp-=damage*multiplier;
  enemy.flash=.13;
  if(enemy.hp<=0){
    const reward=enemy.profile.reward;
    game.gold+=reward;
    burst(enemy.x,enemy.y-18,'#efbd65',`+${reward}`);
    if(enemy.boss){
      const index=Math.floor(Math.random()*shopItems.length);
      game.inventory[index]++;
      game.lastDrop=`${enemy.profile.name} dropped ${shopItems[index].name}.`;
      renderInventory();
      showLoot(shopItems[index]);
      info(game.lastDrop);
    }
  }
}
function burst(x,y,color,label){
  game.particles.push({x,y,color,label,life:label ? .8 : .36});
}
function shoot(x,y,enemy,color,fireball=false,spear=false){
  const duration=fireball ? .42 : spear ? .30 : .22;
  game.shots.push({x,y,toX:enemy.x,toY:enemy.y-18*(enemy.profile?.scale||1),color,life:duration,duration,fireball,spear});
}
function nearest(x,range,attacker,exclude){
  let target;
  for(const enemy of game.enemies){
    const distance=Math.abs(enemy.x-x);
    if(enemy!==exclude&&enemy.hp>0&&distance<=range&&damageMultiplier(attacker,enemy.profile)){target=enemy;range=distance;}
  }
  return target;
}
function walk(ally,destination,speed,dt){
  const distance=destination-ally.x;
  const advance=Math.sign(distance)*Math.min(speed*dt,Math.abs(distance));
  ally.x+=advance;
  recordTravel(ally,advance);
}
function recordTravel(unit,advance){
  unit.poseMoving=advance!==0;
  if(unit.poseMoving){
    unit.poseDistance=(unit.poseDistance||0)+Math.abs(advance);
    unit.poseFacing=Math.sign(advance);
  }
}
function prepareAction(unit,target,direction){
  unit.actionReady=unit.cooldown<=.16;
  if(unit.actionReady)unit.actionFacing=Math.sign(target.x-unit.x)||direction;
}
function healAllies(healer,type,dt){
  let wounded;
  let frontline;
  for(const ally of game.allies){
    if(ally===healer||!(ally.hp>0))continue;
    const profile=troopTypes[ally.type];
    if(profile.move&&!profile.heal&&(!frontline||ally.x>frontline.x))frontline=ally;
    if(ally.hp>=profile.hp||Math.abs(ally.x-healer.x)>type.range)continue;
    if(!wounded||ally.hp/profile.hp<wounded.hp/troopTypes[wounded.type].hp)wounded=ally;
  }
  if(wounded)prepareAction(healer,wounded,1);
  if(wounded&&healer.cooldown<=0){
    const amount=Math.min(type.heal,troopTypes[wounded.type].hp-wounded.hp);
    wounded.hp+=amount;
    recordAction(healer,wounded,1,type);
    burst(wounded.x,wounded.y-12,'#baf1a9',`+${Math.ceil(amount)} HP`);
    healer.cooldown=type.rate;
  }
  walk(healer,frontline?Math.max(gate-8,frontline.x-75):gate-8,type.move,dt);
}
function hasBardSupport(ally){
  return game.allies.some(other=>{
    const aura=troopTypes[other.type].aura;
    return aura&&other!==ally&&other.hp>0&&Math.hypot(other.x-ally.x,other.y-ally.y)<=aura;
  });
}
function enemyBardSupport(enemy){
  return game.enemies.some(other=>other!==enemy&&other.hp>0&&other.profile.aura&&
    Math.hypot(other.x-enemy.x,other.y-enemy.y)<=other.profile.aura);
}
function healEnemyAllies(healer){
  const {profile}=healer;
  let target;
  for(const enemy of game.enemies){
    if(enemy===healer||enemy.hp<=0||enemy.hp>=enemy.profile.hp||
      Math.hypot(enemy.x-healer.x,enemy.y-healer.y)>profile.range)continue;
    if(!target||enemy.hp/enemy.profile.hp<target.hp/target.profile.hp)target=enemy;
  }
  if(!target)return;
  prepareAction(healer,target,-1);
  if(healer.cooldown>0)return;
  const amount=Math.min(target.profile.hp-target.hp,Math.ceil(target.profile.hp*profile.heal));
  target.hp+=amount;
  recordAction(healer,target,-1,profile);
  burst(target.x,target.y-14,'#9ada91',`+${amount} HP`);
  healer.cooldown=profile.rate;
}
function damageDefender(ally,damage,attacker){
  const target=troopTypes[ally.type];
  const multiplier=damageMultiplier(attacker,target);
  if(multiplier&&!dodges(ally,target.dodge))ally.hp-=damage*multiplier;
}
function triggerSpikes(enemy,previousX){
  if(enemy.profile.airborne)return;
  for(const trap of game.traps){
    if(enemy.hp<=0||!trap.charges||previousX<trap.x||enemy.x>trap.x||trap.crossed.has(enemy))continue;
    trap.crossed.add(enemy);
    trap.charges--;
    trap.flashUntil=game.time+.2;
    hit(enemy,spikeCantrip.damage);
    burst(trap.x,enemy.y-8,'#f2bd77');
  }
}
function update(dt){
  game.time+=dt;
  if(game.time+1e-9>=game.nextCoin){
    game.gold++;
    game.nextCoin+=5;
  }
  for(const key of ['tower','frost','fury','ward','feedback'])game[key]=Math.max(0,game[key]-dt);
  if(game.pending.length>0){
    game.spawn-=dt;
    if(game.spawn<=0){
      const profile=game.pending.shift();
      const boss=Boolean(profile.scale);
      game.enemies.push({x:1175,y:ground+(game.pending.length%3)*8-5-(profile.airborne?100:0),hp:profile.hp,cooldown:.15,flash:0,profile,boss,moving:false});
      if(boss)info(`${profile.name} approaches`);
      game.spawn=1.30-game.stage*.09-game.wave*.08;
    }
  }
  const power=game.fury>0?1.5:1;
  const towerTarget=nearest(gate,towerArcher.range,towerArcher);
  if(towerTarget&&game.tower===0){
    const tower=game.towerSide++%2===0?[255,175]:[84,104];
    shoot(...tower,towerTarget,'#ffd99b');
    attackAudio.play('tower');
    hit(towerTarget,5*power*archerDamage(towerArcher,Math.abs(towerTarget.x-gate)),towerArcher);
    game.tower=.7;
  }
  const recruitPower=power*(1+game.training*.1);
  for(const ally of game.allies){
    const type=troopTypes[ally.type];
    ally.cooldown-=dt*(type.damage&&hasBardSupport(ally)?1.2:1);
    ally.poseMoving=false;
    ally.actionReady=false;
    if(type.heal){
      healAllies(ally,type,dt);
      continue;
    }
    const motion=ally.type===0?(ally.soldierMotion??={stride:0,facing:1}):null;
    if(motion){
      motion.walking=false;
      motion.windup=false;
    }
    const target=nearest(ally.x,type.range,type);
    if(target)prepareAction(ally,target,1);
    if(motion&&target){
      motion.facing=Math.sign(target.x-ally.x)||motion.facing;
      motion.windup=ally.cooldown<=.14;
    }
    if(target&&ally.cooldown<=0){
      recordAction(ally,target,1,type);
      if(motion)motion.strikeAt=game.time;
      if(type.volley){
        const second=nearest(ally.x,type.range,type,target);
        shoot(ally.x,ally.y-23,target,type.color);
        if(second){
          shoot(ally.x,ally.y-19,second,type.color);
          hit(second,type.damage*recruitPower,type);
        }
      }
      else if(type.airborne)shoot(ally.x,ally.y-20,target,type.color,false,true);
      else if(type.aura)burst(target.x,target.y-21,type.color,'♫');
      else if(type.move)burst(target.x,target.y-21,'#ffdaac');
      else shoot(ally.x,ally.y-25,target,type.color,type.fireball);
      hit(target,type.damage*recruitPower*archerDamage(type,Math.abs(target.x-ally.x)),type);
      if(type.splash){
        for(const enemy of game.enemies){
          if(enemy!==target&&Math.hypot(enemy.x-target.x,enemy.y-target.y)<type.radius)hit(enemy,type.splash*recruitPower,type);
        }
      }
      ally.cooldown=type.rate;
    }
    if(type.move&&!target){
      const front=nearest(ally.x,Infinity,type);
      if(front){
        const previousX=ally.x;
        walk(ally,front.x,type.move,dt);
        if(Math.abs(front.x-ally.x)<=type.range+12)prepareAction(ally,front,1);
        if(motion){
          const movement=ally.x-previousX;
          motion.walking=movement!==0;
          motion.stride+=Math.abs(movement);
          motion.facing=Math.sign(movement)||motion.facing;
          motion.windup=ally.cooldown<=.14&&Math.abs(front.x-ally.x)<=type.range+12;
        }
      }
    }
  }
  for(const enemy of game.enemies){
    enemy.flash-=dt;
    enemy.moving=false;
    enemy.poseMoving=false;
    enemy.actionReady=false;
    if(enemy.hp<=0||game.frost>0)continue;
    enemy.cooldown-=dt*(enemyBardSupport(enemy)?1.2:1);
    const {range,rate,damage,shotColor,heal,fireball,spear,radius,airborne}=enemy.profile;
    const stop=gate+(range||0);
    if(heal){
      if(enemy.cooldown<=.16)healEnemyAllies(enemy);
      if(enemy.x<=stop)continue;
    }else{
      const defender=game.allies.find(ally=>{
        const troop=troopTypes[ally.type];
        if(!troop.move||ally.hp<=0||!damageMultiplier(enemy.profile,troop))return false;
        const distance=Math.abs(enemy.x-ally.x);
        if(airborne)return distance<=range;
        if(troop.airborne)return range?Math.hypot(distance,enemy.y-ally.y)<=range:distance<=(radius||24);
        return distance<(range?range*.6:24);
      });
      if(defender||enemy.x<=stop){
        const target=defender||{x:gate,y:ground};
        prepareAction(enemy,target,-1);
        if(enemy.cooldown<=0){
          recordAction(enemy,target,-1,enemy.profile);
          const strike=damage*archerDamage(enemy.profile,Math.abs(enemy.x-target.x));
          if(range)shoot(enemy.x,enemy.y-23,target,shotColor,fireball,spear);
          if(defender){
            if(enemy.profile.aura)burst(defender.x,defender.y-21,'#dba569','♫');
            damageDefender(defender,strike*(range?2:4),enemy.profile);
          }
          else{
            game.hp=Math.max(0,game.hp-strike*(game.ward>0 ? .5 : 1));
            burst(gate,ground-22,'#fa687a');
          }
          if(radius){
            for(const ally of game.allies){
              if(ally!==defender&&ally.hp>0&&Math.hypot(ally.x-target.x,ally.y-target.y)<radius)damageDefender(ally,damage,enemy.profile);
            }
          }
          enemy.cooldown=rate||1.1;
        }
        continue;
      }
    }
    const previousX=enemy.x;
    enemy.x=Math.max(stop,enemy.x-enemy.profile.speed*dt);
    enemy.moving=true;
    recordTravel(enemy,enemy.x-previousX);
    triggerSpikes(enemy,previousX);
  }
  game.enemies=game.enemies.filter(enemy=>enemy.hp>0);
  game.allies=game.allies.filter(ally=>!troopTypes[ally.type].hp||ally.hp>0);
  game.traps=game.traps.filter(trap=>trap.charges||trap.flashUntil>game.time);
  for(const list of [game.particles,game.shots]){
    for(const effect of list)effect.life-=dt;
    while(list.length&&list[0].life<=0)list.shift();
  }
  if(game.hp<=0){game.state='lost';refresh();return;}
  if(!game.pending.length&&!game.enemies.length){
    game.next+=dt;
    if(game.next>1.65){
      game.next=0;
      if(game.wave<stage().waves.length){
        game.state='ready';
        info(`Wave ${game.wave} cleared`);
      }else if(game.stage===stages.length-1){
        game.state='victory';
      }else{
        game.stage++;
        game.rosterBag=[];
        game.wave=0;
        game.gold+=30;
        game.state='ready';
        info('Stage cleared · +30 coins');
      }
      refresh();
      if(atIntermission()){
        selectMarket('skills');
        get('shop-continue').scrollIntoView?.({block:'start'});
      }
    }
  }
}
function sprite(x,y,color,kind,ratio,move,frozen=false,scale=1,ranged=false){
  const bob=move?Math.round(Math.sin(game.time*14+x/17)*2):0;
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  const fieldRatio=canvas.clientWidth*canvas.height/(canvas.clientHeight*canvas.width);
  if(fieldRatio>0&&fieldRatio<.8)ctx.scale(Math.min(2,.8/fieldRatio),1);
  ctx.scale(scale,scale);
  ctx.fillStyle='#08051199';ctx.fillRect(-15,-3,31,5);
  ctx.translate(0,bob);
  const block=(x,y,w,h,fill)=>{ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);};
  const helmet=kind==='knight'||kind==='soldier';
  const bones=kind==='skeleton';
  const mage=kind==='mage'||kind==='white mage';
  block(-9,-12,6,12,'#201524');block(4,-12,6,12,'#281932');
  block(-11,-26,22,17,'#100c16');
  block(-8,-25,16,13,color);
  block(-7,-38,14,13,'#17101e');
  block(-6,-36,12,10,helmet?'#6c627a':mage?(kind==='white mage'?'#b8b8ad':'#69418e'):color);
  if(kind==='goblin'){block(-12,-34,7,4,color);block(5,-34,7,4,color);}
  block(-5,-32,3,2,frozen?'#83e7ff':kind==='knight'?'#ff719b':'#211729');
  block(2,-32,3,2,frozen?'#83e7ff':kind==='knight'?'#ff719b':'#211729');
  if(bones){for(let y=-23;y<-13;y+=4)block(-7,y,14,2,'#524959');}
  if(kind==='rogue'){block(-8,-39,16,7,'#62457b');block(-7,-29,14,4,'#372344');}
  if(helmet){block(-8,-38,16,4,color);block(-4,-30,8,2,'#251b31');}
  if(ranged){
    if(kind==='knight'){
      block(-24,-24,22,5,'#99715e');block(-20,-30,4,15,'#bd927f');
      block(-23,-30,4,3,'#bd927f');block(-23,-17,4,3,'#bd927f');
      block(-28,-25,19,2,'#e3c8f2');
    }else{
      block(-15,-32,4,5,'#b58155');block(-19,-28,4,15,'#b58155');block(-15,-14,4,5,'#b58155');
      block(-11,-30,2,19,'#efe0c6');block(-23,-22,18,2,'#d5bbc2');
    }
    block(9,-36,5,20,'#674652');block(9,-37,5,3,color);
  }
  else if(mage){block(-9,-40,18,5,color);block(13,-31,3,22,'#b6917a');block(10,-36,9,7,color);}
  else if(kind==='archer'){block(11,-29,3,21,'#b88d5c');block(15,-26,2,15,'#e5cc99');}
  else{const side=kind==='soldier'||kind==='rogue'?1:-1;block(side*15-2,-29,5,20,'#bcb4c5');block(side*15-5,-13,11,3,'#85684a');}
  if(scale>1){
    block(-13,-26,5,10,color);block(8,-26,5,10,color);
    block(-8,-42,16,5,'#f4c675');
    for(const x of [-8,-2,4])block(x,-46,4,5,'#ffe3a2');
  }
  if(ratio!==undefined&&scale===1){block(-15,-46,30,4,'#211626');block(-15,-46,30*Math.max(0,ratio),4,frozen?'#89d8ff':['soldier','rogue','white mage'].includes(kind)?'#9cc483':'#e27978');}
  ctx.restore();
}
function drawFinalBoss(enemy){
  const frozen=game.frost>0;
  const walking=enemy.moving&&!frozen&&game.state==='active';
  const stride=walking?Math.round(Math.sin(game.time*10)*6):0;
  const striking=!enemy.moving&&!frozen&&enemy.cooldown>.86;
  const hitColor=enemy.flash>0?'#fff0dc':null;
  const eyes=frozen?'#90eaff':'#ff5b98';
  const block=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  ctx.save();
  ctx.translate(Math.round(enemy.x),Math.round(enemy.y));
  if(enemy.profile.sprite==='elephant'){
    const bone=hitColor||'#ddd2b8';
    const shade='#8d7c77';
    block(-62,-4,119,8,'#0a0615aa');
    for(const [x,offset] of [[-30,stride],[35,-stride],[-45,-stride],[22,stride]]){
      block(x-3,-53,15,32,shade);
      block(x+offset-2,-29,12,27,bone);
      block(x+offset-6,-6,19,7,shade);
      block(x+offset-5,-7,17,4,bone);
    }
    block(-36,-82,85,9,bone);
    block(43,-76,12,10,shade);
    block(51,-68,5,20,shade);
    for(let x=-27;x<=31;x+=14){
      block(x,-76,6,27,bone);
      block(x+4,-57,8,7,bone);
      block(x+8,-51,9,5,shade);
    }
    block(-49,-74,25,22,shade);
    block(-67,-82,28,22,bone);
    block(-75,-73,20,20,bone);
    block(-66,-59,19,9,shade);
    block(-69,-75,10,7,'#2a1f32');
    block(-67,-73,5,3,eyes);
    const swing=striking?-10:0;
    block(-74,-55,9,19,bone);
    block(-78,-40+swing,9,15,bone);
    block(-86,-29+swing,13,7,bone);
    block(-91,-34+swing,7,10,bone);
    block(-73,-54,13,5,'#fff0cf');
    block(-85,-52,15,5,'#fff0cf');
    block(-96,-58,13,7,'#fff0cf');
    block(-101,-63,7,8,'#fff0cf');
    block(-42,-85,94,3,'#eee0c1');
  }else{
    const steel=hitColor||'#474355';
    const edge='#82768d';
    block(-35,-4,78,8,'#0a0615aa');
    block(19,-72,20,66,'#301a37');
    block(34,-61,13,52,'#45263f');
    block(-19+stride,-32,15,33,'#171521');
    block(9-stride,-33,15,34,'#201d2a');
    block(-26+stride,-7,23,8,steel);
    block(4-stride,-7,22,8,steel);
    block(-24,-75,51,43,'#181622');
    block(-18,-71,39,30,steel);
    block(-12,-65,27,4,edge);
    block(-8,-52,21,4,'#252130');
    block(-24,-40,48,8,edge);
    block(-15,-103,31,27,'#15121e');
    block(-15,-103,31,5,edge);
    block(-11,-96,25,15,steel);
    block(-11,-91,24,6,'#120e1a');
    block(-11,-89,9,2,eyes);
    block(5,-89,7,2,eyes);
    block(-23,-77,18,12,edge);
    block(14,-78,18,13,edge);
    block(-30,-68,17,12,steel);
    block(7,-65,16,17,steel);

    // Both gauntlets close around the same hilt as the blade swings.
    ctx.save();
    ctx.translate(-18,-50);
    ctx.rotate(striking?-.43:.91);
    block(-8,-74,16,60,'#bbb2c7');
    block(-4,-81,8,9,'#e6ddeb');
    block(1,-73,5,60,'#736982');
    block(-13,-16,26,6,'#a98e71');
    block(-4,-10,8,29,'#544153');
    block(-7,-7,14,9,edge);
    block(-7,5,14,9,steel);
    block(-6,16,12,6,'#bca17c');
    ctx.restore();
  }
  ctx.restore();
}
function drawSoldierMotion(ally,x,y,height,correction){
  const cell=soldierMotionFrame;
  const motion=ally.soldierMotion;
  const sinceStrike=game.time-(motion?.strikeAt??-Infinity);
  const walking=Boolean(motion?.walking)&&!motion.windup&&sinceStrike>=.29;
  const row=walking?0:1;
  const column=walking?Math.floor(motion.stride/10)%4:
    sinceStrike<.09?2:sinceStrike<.29?3:motion?.windup?1:0;
  const scaleY=height/cell.figureHeight;
  const scaleX=scaleY*correction;
  ctx.translate(x,y);
  if(motion?.facing===-1)ctx.scale(-1,1);
  ctx.drawImage(soldierMotionArt,column*cell.width,row*cell.height,cell.width,cell.height,
    -cell.anchorX*scaleX,-cell.anchorY*scaleY,cell.width*scaleX,cell.height*scaleY);
}
const combatGestures={
  blade:   { duration:.24, step:6,   lift:1, color:'#f4d4a8' },
  daggers: { duration:.19, step:12,  lift:2, color:'#dbb7ff' },
  charge:  { duration:.34, step:18,  lift:2, color:'#c7ddff' },
  heavy:   { duration:.37, step:10,  lift:0, color:'#f7c58d' },
  stomp:   { duration:.42, step:6,   lift:-4, color:'#d7c3ab' },
  bow:     { duration:.23, step:-4,  lift:1,color:'#ffe2a7' },
  volley:  { duration:.28, step:-6,  lift:2,color:'#bce9df' },
  fire:    { duration:.36, step:3,   lift:4,color:'#ff8b49' },
  heal:    { duration:.4,  step:0,   lift:5,color:'#a3f1ac' },
  song:    { duration:.38, step:1,   lift:3, color:'#f0b965' },
  spear:   { duration:.34, step:9,   lift:-9, color:'#a9deff' }
};
function recordAction(unit,target,defaultDirection,profile){
  unit.actionAt=game.time;
  unit.actionFacing=Math.sign(target.x-unit.x)||defaultDirection;
  attackAudio.play(combatGesture(profile));
}
function combatGesture(profile){
  if(profile.heal)return 'heal';
  if(profile.aura)return 'song';
  if(profile.fireball)return 'fire';
  if(profile.airborne)return 'spear';
  if(profile.volley)return 'volley';
  if(profile.archer)return 'bow';
  if(profile.dodge)return 'daggers';
  if(profile.mounted)return 'charge';
  if(profile.sprite==='elephant')return 'stomp';
  return profile.scale?'heavy':'blade';
}
const footPoses=[[1,0],[.16,1],[-1,0],[-.16,-1]];
// Each action moves the torso and weapon through a ready, release, and return pose.
const actionPoses={
  blade:  [-.07,.19,.04],
  daggers:[-.11,.23,.08],
  charge: [-.03,.16,.06],
  heavy:  [-.14,.19,.07],
  stomp:  [-.03,.065,.02],
  bow:    [-.08,.07,-.025],
  volley: [-.12,.10,-.04],
  fire:   [-.045,.16,.04],
  heal:   [-.035,.10,.025],
  song:   [-.08,.13,.045],
  spear:  [-.065,.22,.05]
};
function spritePose(unit,profile,kind,artDirection,frozen){
  const elapsed=game.time-(unit.actionAt??-Infinity);
  const duration=combatGestures[kind].duration;
  const action=!frozen&&elapsed>=0&&elapsed<duration;
  const windup=!frozen&&!action&&unit.actionReady;
  const stage=windup?0:elapsed<duration*.42?1:2;
  const moving=!frozen&&unit.poseMoving;
  const flapping=!frozen&&profile.airborne&&game.state!=='ready';
  const strideLength=profile.mounted?66:profile.sprite==='elephant'?74:kind==='daggers'?33:41;
  const footFrame=Math.floor((unit.poseDistance||0)*4/strideLength)%4;
  const [swing,lift]=moving&&!profile.airborne?footPoses[footFrame]:[0,0];
  const wing=flapping?Math.sin(game.time*13):0;
  const facing=(action||windup?unit.actionFacing:unit.poseFacing)||artDirection;
  return {action,windup,elapsed,duration,facing,swing,lift,wing,
    lean:action||windup?actionPoses[kind][stage]:0};
}
function drawPosedSprite(art,x,y,width,height,profile,pose,artDirection){
  const {facing,swing,lift,wing,lean}=pose;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(facing===artDirection?1:-1,1);
  if(!swing&&!lift&&!wing&&!lean){
    ctx.drawImage(art,-Math.round(width/2),-height,width,height);
    ctx.restore();
    return;
  }
  const bands=8;
  const sourceWidth=art.naturalWidth;
  const sourceHeight=art.naturalHeight;
  const quadruped=profile.mounted||profile.sprite==='elephant';
  const groundGait=quadruped?1.30:1;
  for(let row=0;row<bands;row++){
    const from=Math.floor(sourceHeight*row/bands);
    const to=Math.floor(sourceHeight*(row+1)/bands);
    const sections=row>=5&&swing?(quadruped?4:2):1;
    const upper=1-row/bands;
    const strideAmount=Math.max(0,(row-4)/3);
    for(let column=0;column<sections;column++){
      const left=Math.floor(sourceWidth*column/sections);
      const right=Math.floor(sourceWidth*(column+1)/sections);
      const leg=sections===4?[1,-1,-1,1][column]:sections===2?(column===0?-1:1):0;
      const strideOffset=leg*swing*strideAmount*height*.115*groundGait;
      const reach=artDirection*lean*height*upper;
      const liftOffset=Math.max(0,leg*lift)*strideAmount*height*.075;
      const wingOffset=wing*upper*height*.085;
      const bodyBob=(Math.abs(lift)*-1.3+wing*2.3)*upper;
      const dy=-height+from*height/sourceHeight-liftOffset+wingOffset+bodyBob;
      ctx.drawImage(art,left,from,right-left,to-from,
        -width/2+left*width/sourceWidth+strideOffset+reach,dy,
        (right-left)*width/sourceWidth,(to-from)*height/sourceHeight+.45);
    }
  }
  ctx.restore();
}
function drawGestureArt(unit,profile,art,x,y,width,height,artDirection,frozen=false){
  const kind=combatGesture(profile);
  const gesture=combatGestures[kind];
  const pose=spritePose(unit,profile,kind,artDirection,frozen);
  const pulse=pose.action?1-pose.elapsed/pose.duration:0;
  const direction=pose.facing;
  drawPosedSprite(art,x+direction*gesture.step*pulse,y-gesture.lift*pulse,width,height,profile,pose,artDirection);
  if(!pose.action)return;
  const progress=pose.elapsed/pose.duration;
  const intensity=1-progress;

  ctx.save();
  ctx.translate(x,y);
  ctx.scale(direction,1);
  ctx.globalAlpha=.85*intensity;
  ctx.lineWidth=kind==='heavy'||kind==='charge'?3:2;
  ctx.strokeStyle=gesture.color;
  ctx.fillStyle=gesture.color;
  const impact=-height*.46;
  if(['blade','daggers','charge','heavy'].includes(kind)){
    const reach=height*(kind==='charge'?.69:kind==='heavy'?.62:.52);
    ctx.beginPath();
    ctx.moveTo(8,impact-height*.34);
    ctx.quadraticCurveTo(reach+19,impact-2,reach*.55,impact+height*.27);
    if(kind==='daggers'){
      ctx.moveTo(16,impact-height*.16);
      ctx.lineTo(reach+9,impact+3);
    }
    ctx.stroke();
  }else if(kind==='bow'||kind==='volley'||kind==='spear'){
    ctx.beginPath();
    ctx.moveTo(12,impact);
    ctx.lineTo(30+progress*16,impact+(kind==='spear'?17:0));
    if(kind==='volley'){
      ctx.moveTo(13,impact+6);
      ctx.lineTo(37+progress*16,impact+6);
    }
    ctx.stroke();
  }else if(kind==='stomp'||kind==='song'){
    ctx.beginPath();
    ctx.ellipse(0,kind==='stomp'?-2:impact,13+progress*height*.8,3+progress*12,0,0,2*Math.PI);
    ctx.stroke();
    if(kind==='song'){
      ctx.font='bold 19px system-ui';
      ctx.fillText('♫',16+progress*8,impact-12-progress*16);
    }
  }else{
    const point=kind==='heal'?0:height*.36;
    for(const [dx,dy] of [[-8,-4],[8,-10],[2,4]]){
      const px=point+dx*(1+progress);
      const py=impact+dy-progress*21;
      ctx.fillRect(px-1,py-4,3,8);
      ctx.fillRect(px-4,py-1,9,3);
    }
  }
  ctx.restore();
}
function drawRecruit(ally){
  const type=troopTypes[ally.type];
  const art=recruitSprites[ally.type];
  const moving=Boolean(type.move)&&game.state==='active';
  const ratio=type.hp?ally.hp/type.hp:undefined;
  if(!art.naturalWidth){
    sprite(ally.x,ally.y,type.color,type.name.toLowerCase(),ratio,moving);
    return;
  }
  const height=type.airborne?66:type.mounted?61:49;
  const fieldRatio=canvas.clientWidth*canvas.height/(canvas.clientHeight*canvas.width);
  const correction=fieldRatio>0&&fieldRatio<.8?Math.min(2,.8/fieldRatio):1;
  const width=Math.round(height*art.naturalWidth/art.naturalHeight*correction);
  const x=Math.round(ally.x);
  const y=Math.round(ally.y);
  ctx.fillStyle='#08051199';
  ctx.fillRect(x-15,type.airborne?ground-3:y-3,30,5);
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  const animated=ally.type===0&&soldierMotionArt.naturalWidth===soldierMotionFrame.width*4&&
    soldierMotionArt.naturalHeight===soldierMotionFrame.height*2;
  if(animated)drawSoldierMotion(ally,x,y,height,correction);
  else drawGestureArt(ally,type,art,x,y,width,height,1);
  ctx.restore();
  if(ratio!==undefined){
    ctx.fillStyle='#211626';
    ctx.fillRect(x-15,y-height-6,30,4);
    ctx.fillStyle='#9cc483';
    ctx.fillRect(x-15,y-height-6,30*ratio,4);
  }
}
function drawEnemyArt(enemy,art){
  const {profile}=enemy;
  const height=Math.round((profile.airborne?56:44)*(profile.scale||1));
  const width=Math.round(height*art.naturalWidth/art.naturalHeight);
  const frozen=game.frost>0;
  const x=Math.round(enemy.x);
  const y=Math.round(enemy.y);
  ctx.save();
  ctx.fillStyle='#08051199';
  ctx.fillRect(x-width*.33,profile.airborne?ground-3:y-3,width*.66,5);
  ctx.imageSmoothingEnabled=false;
  if(frozen)ctx.filter='sepia(.6) hue-rotate(135deg) saturate(1.5)';
  else if(enemy.flash>0)ctx.filter='brightness(1.65)';
  drawGestureArt(enemy,profile,art,x,y,width,height,-1,frozen);
  ctx.restore();
  if(!enemy.boss){
    const x=Math.round(enemy.x)-15;
    const y=Math.round(enemy.y)-height-6;
    ctx.fillStyle='#211626';
    ctx.fillRect(x,y,30,4);
    ctx.fillStyle=frozen?'#89d8ff':'#e27978';
    ctx.fillRect(x,y,30*enemy.hp/profile.hp,4);
  }
}
function drawSpikes(trap){
  const y=ground+8;
  const raised=trap.flashUntil>game.time;
  ctx.save();
  ctx.translate(trap.x,y);
  ctx.fillStyle='#130d1d';
  ctx.fillRect(-21,-3,42,12);
  ctx.fillStyle='#68516a';
  ctx.fillRect(-19,-3,38,5);
  for(let slot=0;slot<spikeCantrip.charges;slot++){
    const x=-15+slot*6;
    ctx.fillStyle=slot<trap.charges?'#f1b96d':'#362740';
    ctx.fillRect(x,4,4,3);
  }
  ctx.fillStyle=raised?'#f5d5ac':'#9a8b9f';
  for(const x of [-14,-5,4,13]){
    ctx.beginPath();
    ctx.moveTo(x-3,-1);
    ctx.lineTo(x,raised?-20:-7);
    ctx.lineTo(x+3,-1);
    ctx.fill();
  }
  ctx.restore();
}
function draw(){
  ctx.clearRect(0,0,1200,465);
  for(const trap of game.traps)drawSpikes(trap);
  for(const ally of game.allies)drawRecruit(ally);
  for(const enemy of [...game.enemies].sort((a,b)=>a.y-b.y)){
    const art=enemySprites.get(enemy.profile);
    if(art?.naturalWidth){
      drawEnemyArt(enemy,art);
      continue;
    }
    if(enemy.profile.sprite){
      drawFinalBoss(enemy);
      continue;
    }
    sprite(enemy.x,enemy.y,enemy.flash>0?'#ffe6de':enemy.profile.color,['goblin','skeleton','knight'][game.stage],enemy.hp/enemy.profile.hp,game.frost===0,game.frost>0,enemy.profile.scale,Boolean(enemy.profile.range));
  }
  for(const shot of game.shots){
    if(shot.life<=0)continue;
    const progress=1-shot.life/(shot.duration||.22);
    const x=shot.x+(shot.toX-shot.x)*progress;
    const y=shot.y+(shot.toY-shot.y)*progress;
    if(shot.fireball){
      const direction=Math.sign(shot.toX-shot.x);
      ctx.fillStyle='#e85b36';ctx.fillRect(x-14*direction-5,y-3,15,6);
      ctx.fillStyle='#ff8e45';ctx.fillRect(x-6,y-6,12,12);
      ctx.fillStyle='#ffe0a0';ctx.fillRect(x-3,y-3,7,6);
      continue;
    }
    if(shot.spear){
      const angle=Math.atan2(shot.toY-shot.y,shot.toX-shot.x);
      ctx.save();
      ctx.translate(x,y);ctx.rotate(angle);
      ctx.fillStyle='#ad845f';ctx.fillRect(-23,-1,21,2);
      ctx.fillStyle='#c3edff';ctx.fillRect(-8,-2,8,4);ctx.fillRect(0,-1,3,2);
      ctx.restore();
      continue;
    }
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(shot.x-shot.toX)*.1,y+(shot.y-shot.toY)*.1);
    ctx.strokeStyle=shot.color;ctx.lineWidth=3;ctx.stroke();
  }
  for(const particle of game.particles){
    if(particle.life<=0)continue;
    ctx.globalAlpha=Math.min(1,particle.life*3);
    ctx.fillStyle=particle.color;
    if(particle.label){ctx.font='bold 16px system-ui';ctx.fillText(particle.label,particle.x,particle.y-50+particle.life*25);}
    else for(let i=0;i<6;i++){const r=22*(1-particle.life/.36);ctx.fillRect(particle.x+Math.cos(i)*r,particle.y+Math.sin(i)*r,4,4);}
  }
  ctx.globalAlpha=1;
}
let hudTimer=0;
function frame(timestamp){
  const dt=Math.min(.05,(timestamp-(last||timestamp))/1000);
  last=timestamp;
  if(game.state==='active')update(dt);
  draw();
  hudTimer+=dt;
  if(hudTimer>=.1){renderHud();hudTimer=0;}
  requestAnimationFrame(frame);
}
renderMarketCards();
reset();
selectMarket('troops');
requestAnimationFrame(frame);
