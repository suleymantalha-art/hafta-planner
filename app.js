'use strict';
const {pad,dateKey,parseDate,weekStart,addDays,dueAt,isDue,validData}=HaftaCore;
const $=s=>document.querySelector(s);
const storageKey='hafta-planner-v1';
const defaults={zone:'local',seconds:true,clockName:'Benim zamanım'};
let state={version:1,tasks:[],settings:{...defaults}};
let storageFailed=false;
function cleanSettings(s={}) { const zones=['local','Europe/Istanbul','Europe/London','Europe/Berlin','America/New_York','Asia/Tokyo','UTC'];return {zone:zones.includes(s?.zone)?s.zone:'local',seconds:s?.seconds!==false,clockName:typeof s?.clockName==='string'?s.clockName.slice(0,40):defaults.clockName}; }
try { const raw=localStorage.getItem(storageKey); if(raw) { const saved=JSON.parse(raw); if(!validData(saved)) throw Error('Invalid data'); state={version:1,tasks:saved.tasks,settings:cleanSettings(saved.settings)}; } } catch { storageFailed=true; }
let selectedWeek=weekStart(new Date()), filter='all', editingId=null, audioContext=null, soundEnabled=false, activeAlarm=null, alarmTimer=null, toastTimer=null;
const alarmQueue=[];
function toast(message) { $('#toast').textContent=message; $('#toast').hidden=false; clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('#toast').hidden=true,4500); }
function save() { try { localStorage.setItem(storageKey,JSON.stringify(state)); storageFailed=false; $('#save-status').textContent='✓ Bu cihazda kaydedildi'; } catch { storageFailed=true; $('#save-status').textContent='Kaydedilemedi · Yedek indir'; toast('Tarayıcıya kaydedilemedi. Verilerini korumak için yedek indir.'); } }
function el(tag,className,text) {const node=document.createElement(tag); if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;}
function dateLabel(date,options) {return new Intl.DateTimeFormat('tr-TR',options).format(date);}
function getWeekTasks() {const start=dateKey(selectedWeek),end=dateKey(addDays(selectedWeek,6));return state.tasks.filter(t=>t.date>=start&&t.date<=end);}
function render() {
  const end=addDays(selectedWeek,6), now=new Date(), today=dateKey(now), weekTasks=getWeekTasks();
  const sameMonth=selectedWeek.getMonth()===end.getMonth()&&selectedWeek.getFullYear()===end.getFullYear();
  $('#week-range').textContent=sameMonth?`${selectedWeek.getDate()} – ${dateLabel(end,{day:'numeric',month:'long',year:'numeric'})}`:`${dateLabel(selectedWeek,{day:'numeric',month:'short',year:'numeric'})} – ${dateLabel(end,{day:'numeric',month:'short',year:'numeric'})}`;
  $('#week-number').textContent=dateKey(weekStart(now))===dateKey(selectedWeek)?'BU HAFTA':'HAFTALIK GÖRÜNÜM';
  $('#total-count').textContent=weekTasks.length;
  const done=weekTasks.filter(t=>t.done).length, percent=weekTasks.length?Math.round(done/weekTasks.length*100):0;
  $('#done-count').replaceChildren(document.createTextNode(done),el('span','',` / ${weekTasks.length}`));
  $('#percent').textContent=`${percent}%`; $('#progress-ring').style.background=`conic-gradient(#719054 ${percent*3.6}deg,#e8ecdf 0deg)`; $('#progress-bar').style.width=`${percent}%`;
  $('#progress-note').textContent=!weekTasks.length?'Küçük bir planla başlayabilirsin.':percent===100?'Hepsi tamam. Şimdi biraz kendine zaman.':`${weekTasks.length-done} plan kaldı. Kendi hızında devam et.`;
  const grid=$('#week-grid'); grid.replaceChildren();
  for(let i=0;i<7;i++) {
    const day=addDays(selectedWeek,i),key=dateKey(day),col=el('section',`day${key===today?' is-today':''}`); col.setAttribute('aria-label',dateLabel(day,{dateStyle:'full'}));
    const head=el('div','day-header');head.append(el('div','day-name',dateLabel(day,{weekday:'short'})),el('div','day-number',day.getDate())); if(key===today)head.append(el('span','today-mark'));col.append(head);
    const tasks=weekTasks.filter(t=>t.date===key&&(filter==='all'||(filter==='done'?t.done:!t.done))).sort((a,b)=>a.time.localeCompare(b.time));
    tasks.forEach(task=>{
      const card=el('article',`task ${task.category}${task.done?' done':''}`),meta=el('div','task-meta');meta.append(el('span','',task.time));if(task.alarm){const badge=el('span','','◷');badge.title='Alarm kurulu';badge.setAttribute('aria-label','Alarm kurulu');meta.append(badge);}
      const title=el('button','task-name',task.title);title.title=task.note||'Planı düzenle';title.addEventListener('click',()=>openTask(task.date,task));
      const bottom=el('div','task-bottom');bottom.append(el('span','',`${task.duration} dk`));const check=el('button','check-task',task.done?'✓':'');check.setAttribute('aria-label',task.done?`${task.title}: yeniden yapılacak olarak işaretle`:`${task.title}: tamamla`);check.setAttribute('aria-pressed',String(task.done));check.addEventListener('click',()=>{task.done=!task.done;if(task.done){removeQueued(task.id);if(activeAlarm?.id===task.id)finishAlarm(false);}save();render();});bottom.append(check);card.append(meta,title,bottom);col.append(card);
    });
    if(!tasks.length){const empty=el('div','empty-day');empty.append(el('span','','·'),document.createTextNode(filter==='all'?'Biraz boşluk iyi gelir.':'Bu görünümde plan yok.'));col.append(empty);}
    const add=el('button','day-add','＋ Plan ekle');add.setAttribute('aria-label',`${dateLabel(day,{day:'numeric',month:'long'})} için plan ekle`);add.addEventListener('click',()=>openTask(key));col.append(add);grid.append(col);
  }
  renderNext();
}
function renderNext(){
  const now=Date.now(), next=state.tasks.filter(t=>t.alarm&&!t.done&&!t.firedAt&&dueAt(t)>now).sort((a,b)=>dueAt(a)-dueAt(b))[0], box=$('#next-alarm');box.replaceChildren();
  if(!next){box.append(el('h3','next-empty','Zamanın sana ait.'),el('div','next-sub','Bir plana alarm ekleyerek başla.'));return;}
  const d=new Date(dueAt(next)),tim=el('div','next-time',`${pad(d.getHours())}:${pad(d.getMinutes())}`);tim.append(el('small','',dateKey(d)===dateKey(new Date())?'Bugün':dateLabel(d,{day:'numeric',month:'short'})));box.append(tim,el('div','next-title',next.title));
}
function openTask(date=dateKey(new Date()),task=null) {
  editingId=task?.id||null; const form=$('#task-form');form.reset();
  $('#task-dialog-title').textContent=task?'Planı düzenle':'Yeni plan';$('#delete-task').hidden=!task;
  for(const [key,value] of Object.entries(task||{date,time:'09:00',category:'work',duration:30,alarm:true,note:''})) { const input=form.elements.namedItem(key);if(input){if(input.type==='checkbox')input.checked=value;else input.value=value;} }
  $('#task-dialog').showModal(); form.elements.title.focus();
}
$('#task-form').addEventListener('submit',event=>{
  event.preventDefault();const form=event.currentTarget,title=form.elements.title.value.trim();if(!title){form.elements.title.setCustomValidity('Planına bir isim ver.');form.elements.title.reportValidity();return;}
  const old=state.tasks.find(t=>t.id===editingId), data={title,date:form.elements.date.value,time:form.elements.time.value,duration:Number(form.elements.duration.value),category:form.elements.category.value,note:form.elements.note.value.trim(),alarm:form.elements.alarm.checked};
  if(!data.date||dateKey(parseDate(data.date))!==data.date){toast('Geçerli bir tarih seç.');return;}
  if(old){const changed=old.date!==data.date||old.time!==data.time||old.alarm!==data.alarm;Object.assign(old,data);if(changed){old.firedAt=null;old.snoozeUntil=null;removeQueued(old.id);}}
  else {if(state.tasks.length>=5000){toast('Plan sınırına ulaşıldı. Eski planları silerek yer aç.');return;}state.tasks.push({id:globalThis.crypto?.randomUUID?.()||`plan-${Date.now()}-${Math.random().toString(36).slice(2)}`,...data,done:false,firedAt:null,snoozeUntil:null});}
  selectedWeek=weekStart(parseDate(data.date));save();render();$('#task-dialog').close();toast(old?'Plan güncellendi.':'Haftana yeni bir plan eklendi.');checkAlarms();
});
$('#task-form').elements.title.addEventListener('input',e=>e.target.setCustomValidity(''));
$('#delete-task').addEventListener('click',()=>{const deleted=state.tasks.find(t=>t.id===editingId);if(!deleted||!confirm(`“${deleted.title}” planı silinsin mi?`))return;state.tasks=state.tasks.filter(t=>t.id!==editingId);removeQueued(editingId);save();render();$('#task-dialog').close();toast('Plan silindi.');});
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>document.getElementById(b.dataset.close).close()));
$('#add').addEventListener('click',()=>openTask());
function goToday(){selectedWeek=weekStart(new Date());render();requestAnimationFrame(()=>$('.is-today')?.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'}));}
$('#this-week').addEventListener('click',goToday);$('#week-nav').addEventListener('click',goToday);$('#today-nav').addEventListener('click',goToday);
$('#prev-week').addEventListener('click',()=>{selectedWeek=addDays(selectedWeek,-7);render();});$('#next-week').addEventListener('click',()=>{selectedWeek=addDays(selectedWeek,7);render();});
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',String(x===b));});render();}));
function openSettings(){const f=$('#settings-form');f.elements.zone.value=state.settings.zone;f.elements.seconds.checked=state.settings.seconds;f.elements.clockName.value=state.settings.clockName;$('#settings-dialog').showModal();}
$('#clock-settings').addEventListener('click',openSettings);$('#clock-edit').addEventListener('click',openSettings);
$('#settings-form').addEventListener('submit',e=>{e.preventDefault();const f=e.currentTarget;state.settings=cleanSettings({zone:f.elements.zone.value,seconds:f.elements.seconds.checked,clockName:f.elements.clockName.value.trim()||defaults.clockName});save();updateClock();$('#settings-dialog').close();toast('Saatin güncellendi.');});
function updateClock(){const now=new Date(),opt=state.settings.zone==='local'?{}:{timeZone:state.settings.zone},parts=new Intl.DateTimeFormat('en-GB',{...opt,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(now),get=type=>parts.find(p=>p.type===type).value,h=get('hour'),m=get('minute'),s=get('second');$('#live-time').replaceChildren(document.createTextNode(`${h}:${m}`));if(state.settings.seconds)$('#live-time').append(el('span','',`:${s}`));$('#clock-zone').textContent=`${state.settings.clockName} · ${state.settings.zone==='local'?'Yerel saat':state.settings.zone.split('/').pop().replaceAll('_',' ')}`;$('#clock-date').textContent=dateLabel(now,{...opt,day:'numeric',month:'long',weekday:'long'});$('#today-label').textContent=dateLabel(now,{day:'numeric',month:'long',year:'numeric'});$('#hour-hand').setAttribute('transform',`rotate(${Number(h)%12*30+Number(m)/2} 50 50)`);$('#minute-hand').setAttribute('transform',`rotate(${Number(m)*6+Number(s)/10} 50 50)`);$('#second-hand').setAttribute('transform',`rotate(${Number(s)*6} 50 50)`);$('#second-hand').style.display=state.settings.seconds?'':'none';}
async function enableSound(){try{audioContext=audioContext||new(window.AudioContext||window.webkitAudioContext)();await audioContext.resume();if(audioContext.state!=='running')throw Error();soundEnabled=true;$('#sound-toggle').textContent='◉ Alarm sesi açık · kapat';beep();}catch{toast('Ses açılamadı. Görsel alarmlar çalışmaya devam eder.');}}
function beep(){if(!soundEnabled||audioContext?.state!=='running')return;const osc=audioContext.createOscillator(),gain=audioContext.createGain(),now=audioContext.currentTime;osc.type='sine';osc.frequency.value=880;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.12,now+.02);gain.gain.exponentialRampToValueAtTime(.001,now+.5);osc.connect(gain);gain.connect(audioContext.destination);osc.start(now);osc.stop(now+.55);osc.onended=()=>{osc.disconnect();gain.disconnect();};}
$('#sound-toggle').addEventListener('click',()=>{if(soundEnabled){soundEnabled=false;$('#sound-toggle').textContent='◉ Alarm sesini aç';}else enableSound();});
function removeQueued(id){for(let i=alarmQueue.length-1;i>=0;i--)if(alarmQueue[i]===id)alarmQueue.splice(i,1);}
function checkAlarms(){state.tasks.forEach(t=>{if(isDue(t,Date.now())&&activeAlarm?.id!==t.id&&!alarmQueue.includes(t.id))alarmQueue.push(t.id);});showAlarm();}
function showAlarm(){if(activeAlarm||!alarmQueue.length||$('#task-dialog').open||$('#settings-dialog').open)return;const id=alarmQueue.shift(),task=state.tasks.find(t=>t.id===id&&isDue(t,Date.now()));if(!task){showAlarm();return;}activeAlarm=task;task.firedAt=Date.now();save();$('#alarm-title').textContent=task.title;$('#alarm-detail').textContent=`${task.time} · ${task.duration} dakika${task.note?'\n'+task.note:''}`;$('#alarm-dialog').showModal();beep();let count=0;alarmTimer=setInterval(()=>{if(++count>=10){clearInterval(alarmTimer);return;}beep();},1800);}
function finishAlarm(snooze){if(!activeAlarm)return;clearInterval(alarmTimer);const task=state.tasks.find(t=>t.id===activeAlarm.id);if(snooze&&task){task.snoozeUntil=Date.now()+5*60*1000;task.firedAt=null;save();toast('Alarm 5 dakika ertelendi.');}activeAlarm=null;$('#alarm-dialog').close();renderNext();setTimeout(showAlarm,100);}
$('#snooze').addEventListener('click',()=>finishAlarm(true));$('#dismiss-alarm').addEventListener('click',()=>finishAlarm(false));$('#alarm-dialog').addEventListener('cancel',e=>{e.preventDefault();finishAlarm(false);});
['task-dialog','settings-dialog'].forEach(id=>document.getElementById(id).addEventListener('close',()=>setTimeout(showAlarm,100)));
$('#export').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download=`hafta-yedek-${dateKey(new Date())}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Yedeğin indirildi.');});
$('#import-button').addEventListener('click',()=>$('#import').click());
$('#import').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>5*1024*1024)throw Error();const data=JSON.parse(await file.text());if(!validData(data))throw Error();if(!confirm(`Yedekte ${data.tasks.length} plan var. Mevcut planlarının yerine yüklensin mi?`))return;finishAlarm(false);alarmQueue.length=0;state={version:1,tasks:data.tasks,settings:cleanSettings(data.settings)};save();render();updateClock();toast('Yedeğin yüklendi.');}catch{toast('Yedek okunamadı. Geçerli bir Hafta JSON yedeği seç.');}finally{e.target.value='';}});
let lastDay=dateKey(new Date());
setInterval(()=>{updateClock();checkAlarms();const day=dateKey(new Date());if(day!==lastDay){lastDay=day;render();}renderNext();},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateClock();checkAlarms();render();}});
render();updateClock();checkAlarms();
if(storageFailed){$('#save-status').textContent='Yerel kayıt okunamadı · Yedeğini koru';toast('Yerel kayıt okunamadı veya depolama kapalı. Yedeklerini kontrol et.');}
