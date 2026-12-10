import React,{useMemo,useState} from 'react';
import {CROPS,ANIMALS,animalLimit,plotsForLevel,xpForNextLevel} from './catalog';

const initial = {level:1,xp:0,coins:250,inventory:{},animals:{chicken:0,cow:0,sheep:0,goat:0},plots:Array.from({length:6},(_,i)=>({id:i,crop:null,readyAt:null}))};
export default function App(){
 const [farm,setFarm]=useState(initial); const [tab,setTab]=useState('crops'); const [notice,setNotice]=useState('Добро пожаловать на ферму!');
 const [now,setNow]=useState(Date.now());
 React.useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),500);return()=>clearInterval(t)},[]);
 const unlockedCrops=CROPS.filter(x=>x.requiredLevel<=farm.level);
 const lockedCrops=CROPS.filter(x=>x.requiredLevel>farm.level);
 const unlockedAnimals=ANIMALS.filter(x=>x.requiredLevel<=farm.level);
 const lockedAnimals=ANIMALS.filter(x=>x.requiredLevel>farm.level);
 const nextXP=xpForNextLevel(farm.level);
 function update(fn){setFarm(f=>fn({...f}));}
 function addXP(amount){
   setFarm(f=>{let n={...f,xp:f.xp+amount}; let leveled=false;
     while(n.xp>=xpForNextLevel(n.level)){n.xp-=xpForNextLevel(n.level);n.level++;leveled=true;}
     if(leveled)setNotice(`Поздравляем! Открыт ${n.level} уровень! Новые возможности доступны.`);
     return n;
   });
 }
 function buyCrop(c){if(farm.coins<c.seedPrice){setNotice('Не хватает монет на семена.');return;}
   setFarm(f=>({...f,coins:f.coins-c.seedPrice}));setNotice(`Куплены семена: ${c.name}. Выбери свободную грядку.`);
   setPending(c);
 }
 const [pending,setPending]=useState(null);
 function plant(plotId){if(!pending)return;setFarm(f=>({...f,plots:f.plots.map(p=>p.id===plotId?{...p,crop:pending.id,readyAt:Date.now()+pending.growSeconds*1000}:p)}));setNotice(`${pending.name} посажена!`);setPending(null);}
 function harvest(p){const c=CROPS.find(x=>x.id===p.crop);if(!c||!p.readyAt||now<p.readyAt)return;
   setFarm(f=>({...f,coins:f.coins+c.sellPrice*c.yield,plots:f.plots.map(x=>x.id===p.id?{...x,crop:null,readyAt:null}:x)}));addXP(15);setNotice(`Урожай собран: +${c.sellPrice*c.yield} монет и 15 опыта.`);
 }
 function buyAnimal(a){const count=farm.animals[a.id]||0,limit=animalLimit(a.id,farm.level);
   if(count>=limit){setNotice(`Лимит: ${limit}. Повышай уровень, чтобы расширить хлев.`);return;}
   if(farm.coins<a.price){setNotice('Не хватает монет.');return;}
   setFarm(f=>({...f,coins:f.coins-a.price,animals:{...f.animals,[a.id]:(f.animals[a.id]||0)+1}}));addXP(10);setNotice(`${a.name} куплена!`);
 }
 function expand(){const cost=100+Math.max(0,farm.plots.length-6)*35;if(farm.plots.length>=plotsForLevel(farm.level)){setNotice('На этом уровне достигнут лимит грядок. Повышай уровень.');return;}if(farm.coins<cost){setNotice(`Расширение стоит ${cost} монет.`);return;}setFarm(f=>({...f,coins:f.coins-cost,plots:[...f.plots,{id:Math.max(...f.plots.map(p=>p.id))+1,crop:null,readyAt:null}]}));setNotice('Добавлена новая грядка!');}
 const pct=Math.min(100,farm.xp/nextXP*100);
 return <main className="shell">
  <header><div><div className="eyebrow">СВОЯ ЗЕМЛЯ · СВОИ ПРАВИЛА</div><h1>🌻 Моя ферма</h1><p>Расти, собирай урожай и развивай хозяйство</p></div><div className="wallet">🪙 <b>{farm.coins}</b><small>монет</small></div></header>
  <section className="level panel"><div className="leveltop"><div><span className="muted">ТЕКУЩИЙ УРОВЕНЬ</span><h2>Уровень {farm.level}</h2></div><div className="xp">{farm.xp} / {nextXP} XP</div></div><div className="bar"><i style={{width:pct+'%'}}/></div><div className="levelnotes"><span>🌱 Грядок: {farm.plots.length} / {plotsForLevel(farm.level)}</span><span>⭐ За сбор урожая +15 XP</span></div></section>
  <div className="notice">💬 {notice}</div>
  <nav><button className={tab==='crops'?'active':''} onClick={()=>setTab('crops')}>🌱 Семена</button><button className={tab==='animals'?'active':''} onClick={()=>setTab('animals')}>🐮 Животные</button><button className={tab==='farm'?'active':''} onClick={()=>setTab('farm')}>🚜 Моя ферма</button></nav>
  {tab==='crops'&&<section className="panel"><div className="sectionhead"><div><h2>Магазин семян</h2><p>Купи семена, затем выбери свободную грядку.</p></div><span className="tag">{unlockedCrops.length} доступно</span></div><div className="cards">{unlockedCrops.map(c=><article className="item" key={c.id}><div className="emoji">{c.emoji}</div><h3>{c.name}</h3><p>{c.category}</p><div className="stats">⏱ {c.growSeconds} сек. · 📦 {c.yield} шт.</div><div className="price">🪙 {c.seedPrice}</div><button onClick={()=>buyCrop(c)}>Купить семена</button></article>)}</div>{lockedCrops.length>0&&<><h3 className="subhead">Откроются на следующих уровнях</h3><div className="lockedlist">{lockedCrops.map(c=><div key={c.id}>🔒 {c.emoji} {c.name}<span>Уровень {c.requiredLevel}</span></div>)}</div></>}</section>}
  {tab==='animals'&&<section className="panel"><div className="sectionhead"><div><h2>Магазин животных</h2><p>Лимит животных растёт вместе с уровнем.</p></div></div><div className="cards">{unlockedAnimals.map(a=>{const count=farm.animals[a.id]||0,limit=animalLimit(a.id,farm.level);return <article className="item" key={a.id}><div className="emoji">{a.emoji}</div><h3>{a.name}</h3><p>Продукт: {a.product}</p><div className="stats">В хозяйстве: <b>{count} / {limit}</b></div><div className="price">🪙 {a.price}</div><button disabled={count>=limit} onClick={()=>buyAnimal(a)}>{count>=limit?'Лимит достигнут':'Купить'}</button></article>})}</div>{lockedAnimals.length>0&&<><h3 className="subhead">Новые животные впереди</h3><div className="lockedlist">{lockedAnimals.map(a=><div key={a.id}>🔒 {a.emoji} {a.name}<span>Уровень {a.requiredLevel}</span></div>)}</div></>}</section>}
  {tab==='farm'&&<section className="panel"><div className="sectionhead"><div><h2>Мои грядки</h2><p>{pending?`Выбраны семена: ${pending.name}. Нажми на пустую грядку.`:'Посади культуры и собирай созревший урожай.'}</p></div><button className="secondary" onClick={expand}>＋ Грядка</button></div><div className="plots">{farm.plots.map(p=>{const c=CROPS.find(x=>x.id===p.crop);const ready=!!p.readyAt&&now>=p.readyAt;const left=p.readyAt?Math.max(0,Math.ceil((p.readyAt-now)/1000)):0;return <button key={p.id} className={'plot '+(p.crop?'planted':'')} onClick={()=>p.crop?harvest(p):plant(p.id)}>{!c?<><span>🟫</span><b>{pending?'Посадить':'Пустая грядка'}</b></>:<><span className="plotemoji">{ready?c.emoji+'✨':'🌱'}</span><b>{c.name}</b><small>{ready?'Готово! Нажми собрать':`Созреет через ${left} сек.`}</small></>}</button>})}</div><div className="sectionhead animalsowned"><div><h2>Мои животные</h2><p>Места и лимиты зависят от уровня.</p></div></div><div className="herd">{unlockedAnimals.map(a=><div key={a.id}>{a.emoji}<b>{farm.animals[a.id]||0}</b><small>{a.name}</small></div>)}</div><div className="tip">💡 Совет: сбор урожая даёт опыт. Повышай уровень, чтобы открывать новые культуры, животных и дополнительные грядки.</div></section>}
  <footer>Демо-версия: прогресс хранится только в памяти браузера и сбросится после обновления страницы. Для запуска с аккаунтами подключим Supabase.</footer>
 </main>
}
