/* Pure scheduling helpers, shared by the app and Node's built-in test runner. */
(function (root) {
  'use strict';
  const pad = n => String(n).padStart(2, '0');
  const dateKey = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  function parseDate(key) { const [y,m,d] = key.split('-').map(Number); return new Date(y,m-1,d,12); }
  function weekStart(date) { const d = new Date(date); d.setHours(12,0,0,0); d.setDate(d.getDate() - (d.getDay()+6)%7); return d; }
  function addDays(date, count) { const d = new Date(date); d.setDate(d.getDate()+count); return d; }
  function scheduledAt(task) { return new Date(`${task.date}T${task.time}:00`).getTime(); }
  function dueAt(task) { return task.snoozeUntil || scheduledAt(task); }
  function isDue(task, now) { return task.alarm && !task.done && !task.firedAt && dueAt(task) <= now && dueAt(task) >= now - 24*60*60*1000; }
  function validTask(t) {
    if (!t || typeof t.id !== 'string' || !t.id || t.id.length>100 || typeof t.title !== 'string' || !t.title.trim() || t.title.length>100) return false;
    if (typeof t.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(t.date) || dateKey(parseDate(t.date))!==t.date) return false;
    if (typeof t.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time)) return false;
    return ['work','personal','health'].includes(t.category) && [15,30,60,90,120].includes(t.duration) && typeof t.alarm==='boolean' && typeof t.done==='boolean' && typeof t.note==='string' && t.note.length<=500 && ['firedAt','snoozeUntil'].every(k => t[k]===null || (Number.isFinite(t[k]) && t[k]>0 && t[k]<=8640000000000000));
  }
  function validData(d) { return d && d.version===1 && Array.isArray(d.tasks) && d.tasks.length<=5000 && d.tasks.every(validTask) && new Set(d.tasks.map(t=>t.id)).size===d.tasks.length; }
  const api = {pad,dateKey,parseDate,weekStart,addDays,scheduledAt,dueAt,isDue,validTask,validData};
  if (typeof module !== 'undefined' && module.exports) module.exports=api;
  else root.HaftaCore=api;
})(typeof window !== 'undefined' ? window : globalThis);
