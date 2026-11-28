document.addEventListener("DOMContentLoaded", () => {
"use strict";
const SESSION_KEY="taskify_session_v1";
const session=()=>{try{return JSON.parse(localStorage.getItem(SESSION_KEY)||"null");}catch(e){return null;}};
const K={tasks:"taskify_tasks_v2",sched:"taskify_schedules_v2",profile:"taskify_profile_v2",theme:"taskify_theme_v2",focus:"taskify_pomodoro_v2"};
let tasks=[],schedules=[],editTaskId=null,editSchedId=null,pomos=0;
const $=id=>document.getElementById(id), $$=s=>[...document.querySelectorAll(s)];
const p2=n=>String(n).padStart(2,"0");
const DAYS=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
const ORD=["Senin","Selasa","Rabu","Kamis","Jumat","Sabtu","Minggu"];
const iso=d=>d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate());
const today=()=>iso(new Date());
const dayName=()=>DAYS[new Date().getDay()];
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d);};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const sKey=k=>{const s=session();return s&&s.userId?k+"::"+s.userId:k;};
const read=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(sKey(k)));return v==null?f:v;}catch(e){return f;}};
const write=(k,v)=>{try{localStorage.setItem(sKey(k),JSON.stringify(v));}catch(e){}};

function fmt(v){if(!v)return"-";const d=new Date(v+"T00:00:00");return isNaN(d.getTime())?"-":d.toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"});}
function toast(msg,type){const box=$("toast-container");if(!box)return;const el=document.createElement("div");el.className="toast "+(type||"info");el.textContent=msg;box.appendChild(el);setTimeout(()=>{el.style.opacity="0";el.style.transition=".3s";setTimeout(()=>el.remove(),320);},3000);}
function statusOf(t){if(t.completed)return{key:"completed",label:"Selesai",cls:"completed"};const d=today();if(t.deadline<d)return{key:"overdue",label:"Terlambat",cls:"overdue"};if(t.deadline===d)return{key:"today",label:"Jatuh Tempo",cls:"today"};return{key:"pending",label:"Menunggu",cls:"pending"};}
const prioKey=p=>{const v=String(p||"medium").toLowerCase();return v==="high"||v==="low"?v:"medium";};
const prioLabel=p=>{const k=prioKey(p);return k==="high"?"Tinggi":k==="low"?"Rendah":"Sedang";};
const h=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};

const META={dashboard:["Dasbor","Selamat datang kembali! Atur target akademikmu hari ini."],tasks:["Daftar Tugas","Kelola, cari, dan pantau tenggat waktu tugas kuliahmu."],schedule:["Jadwal Kuliah","Atur jadwal perkuliahan dan sesi belajar mandiri."],timer:["Timer Fokus","Gunakan teknik Pomodoro untuk menjaga konsentrasi belajar."],statistics:["Statistik","Analisis progres akademik dan distribusi beban tugasmu."],profile:["Profil","Kelola identitas dan data akademikmu."]};

function go(id){
  if(!META[id])id="dashboard";
  $$(".content-section").forEach(s=>s.classList.toggle("active-section",s.id===id));
  $$(".sidebar-menu .menu-item").forEach(m=>m.classList.toggle("active",m.dataset.target===id));
  if($("page-title"))$("page-title").textContent=META[id][0];
  if($("page-subtitle"))$("page-subtitle").textContent=META[id][1];
  if($("sidebar"))$("sidebar").classList.remove("open");
  window.scrollTo({top:0,behavior:"smooth"});
}
$$(".sidebar-menu .menu-item").forEach(m=>m.addEventListener("click",e=>{e.preventDefault();go(m.dataset.target);}));
$$(".nav-trigger").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();go(b.dataset.target);}));
const logoutLink=document.createElement("a");
logoutLink.href="#";
logoutLink.className="menu-item logout-item";
logoutLink.id="logout-btn";
logoutLink.textContent="Keluar";
logoutLink.addEventListener("click",e=>{e.preventDefault();logout();});
const menuNav=document.querySelector(".sidebar-menu");
if(menuNav)menuNav.appendChild(logoutLink);
if($("mobile-menu-btn"))$("mobile-menu-btn").addEventListener("click",()=>{if($("sidebar"))$("sidebar").classList.toggle("open");});

function setTheme(t){
  const dark=t==="dark";
  document.body.classList.toggle("dark-mode",dark);
  if($("theme-toggle"))$("theme-toggle").textContent=dark?"Mode Terang":"Mode Gelap";
  try{localStorage.setItem(K.theme,dark?"dark":"light");}catch(e){}
}
if($("theme-toggle"))$("theme-toggle").addEventListener("click",()=>{
  const next=document.body.classList.contains("dark-mode")?"light":"dark";
  setTheme(next);toast("Mode "+(next==="dark"?"gelap":"terang")+" diaktifkan.","info");
});
function setProfile(name){
  const raw=typeof name==="string"?name:(name&&name.fullName)||"Mahasiswa";
  const n=raw.trim()||"Mahasiswa";
  if($("profile-name"))$("profile-name").textContent=n;
  if($("profile-initial"))$("profile-initial").textContent=n.charAt(0).toUpperCase();
  if($("welcome-greeting"))$("welcome-greeting").textContent="Halo, "+n+"!";
}
function askText(title,value,onDone){
  const wrap=h("div","prompt-overlay");
  const box=h("div","prompt-box");
  box.appendChild(h("h4",null,title));
  const input=h("input","prompt-input");
  input.type="text";input.value=value||"";
  const row=h("div","prompt-actions");
  const cancel=h("button","secondary-button","Batal");cancel.type="button";
  const ok=h("button","primary-button","Simpan");ok.type="button";
  row.append(cancel,ok);box.append(input,row);wrap.appendChild(box);
  const close=()=>wrap.remove();
  cancel.addEventListener("click",close);
  ok.addEventListener("click",()=>{const v=input.value.trim();close();if(v)onDone(v);});
  input.addEventListener("keydown",e=>{if(e.key==="Enter")ok.click();if(e.key==="Escape")close();});
  document.body.appendChild(wrap);input.focus();input.select();
}
if($("edit-profile-btn"))$("edit-profile-btn").addEventListener("click",()=>{
  const cur=read(K.profile,"Mahasiswa");
  askText("Ubah nama profil",cur,v=>{write(K.profile,v);setProfile(v);toast("Nama profil diperbarui.","success");});
});
function setDate(){
  if(!$("current-date"))return;
  $("current-date").textContent=new Date().toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
}

/* ---------- tasks ---------- */
function saveTasks(){write(K.tasks,tasks);}
function openForm(){
  const f=$("task-form");if(!f)return;
  f.style.display="block";
  f.scrollIntoView({behavior:"smooth",block:"center"});
  if($("task-name"))$("task-name").focus();
}
function closeForm(){
  const f=$("task-form");if(!f)return;
  f.reset();f.style.display="none";editTaskId=null;
  if($("task-submit-btn"))$("task-submit-btn").textContent="Simpan Tugas";
  if($("task-form-title"))$("task-form-title").textContent="Tambah Tugas Baru";
}
if($("add-task-button"))$("add-task-button").addEventListener("click",()=>{
  const f=$("task-form");
  if(f.style.display==="block")closeForm();else openForm();
});
if($("quick-add-task-btn"))$("quick-add-task-btn").addEventListener("click",()=>{go("tasks");openForm();});
if($("cancel-task"))$("cancel-task").addEventListener("click",closeForm);

if($("task-form"))$("task-form").addEventListener("submit",e=>{
  e.preventDefault();
  const name=$("task-name").value.trim();
  const course=$("task-course").value.trim();
  const deadline=$("task-deadline").value;
  const priority=$("task-priority").value;
  const notes=$("task-notes")?$("task-notes").value.trim():"";
  if(!name||!course||!deadline){toast("Lengkapi nama tugas, mata kuliah, dan deadline.","error");return;}
  if(editTaskId===null&&deadline<today()){if(!confirm("Tenggat sudah lewat. Tetap tambahkan tugas?"))return;}
  if(editTaskId!==null){
    const t=tasks.find(x=>x.id===editTaskId);
    if(t)Object.assign(t,{name,course,deadline,priority,notes});
    toast("Tugas berhasil diperbarui.","success");
  }else{
    tasks.push({id:uid(),name,course,deadline,priority,notes,completed:false});
    toast("Tugas berhasil ditambahkan.","success");
  }
  saveTasks();closeForm();renderAll();
});

function editTask(id){
  const t=tasks.find(x=>x.id===id);if(!t)return;
  editTaskId=id;
  $("task-name").value=t.name;$("task-course").value=t.course;
  $("task-deadline").value=t.deadline;$("task-priority").value=t.priority;
  if($("task-notes"))$("task-notes").value=t.notes||"";
  if($("task-form-title"))$("task-form-title").textContent="Edit Tugas";
  if($("task-submit-btn"))$("task-submit-btn").textContent="Perbarui Tugas";
  openForm();
}
function deleteTask(id){
  const t=tasks.find(x=>x.id===id);if(!t)return;
  if(!confirm('Hapus tugas "'+t.name+'"?'))return;
  tasks=tasks.filter(x=>x.id!==id);
  if(editTaskId===id)closeForm();
  saveTasks();renderAll();toast("Tugas dihapus.","warning");
}
function toggleTask(id){
  const t=tasks.find(x=>x.id===id);if(!t)return;
  t.completed=!t.completed;
  saveTasks();renderAll();
  toast(t.completed?"Tugas ditandai selesai.":"Tugas dikembalikan ke daftar aktif.",t.completed?"success":"info");
}

function renderTasks(){
  const body=$("task-list");if(!body)return;
  body.textContent="";
  const q=($("search-task")?$("search-task").value:"").trim().toLowerCase();
  const sf=$("filter-status")?$("filter-status").value:"all";
  const pf=$("filter-priority")?$("filter-priority").value:"all";
  const list=tasks.filter(t=>{
    const txt=(t.name+" "+t.course).toLowerCase();
    if(q&&txt.indexOf(q)===-1)return false;
    if(sf!=="all"&&statusOf(t).key!==sf)return false;
    if(pf!=="all"&&t.priority!==pf)return false;
    return true;
  }).sort((a,b)=>a.deadline.localeCompare(b.deadline));

  if(!list.length){
    const row=h("tr"),td=h("td");
    td.colSpan=7;td.style.textAlign="center";td.style.padding="28px";
    td.textContent=tasks.length?"Tidak ada tugas yang cocok dengan pencarian.":"Belum ada tugas. Klik 'Tambah Tugas Baru' untuk mulai.";
    row.appendChild(td);body.appendChild(row);return;
  }
  list.forEach((t,i)=>{
    const row=h("tr");
    row.appendChild(h("td",null,i+1));
    const nameCell=h("td");
    const strong=h("strong",null,t.name);
    if(t.completed){strong.style.textDecoration="line-through";strong.style.opacity="0.6";}
    nameCell.appendChild(strong);
    if(t.notes)nameCell.appendChild(h("span","task-note-sub",t.notes));
    row.appendChild(nameCell);
    row.appendChild(h("td",null,t.course));
    row.appendChild(h("td",null,fmt(t.deadline)));
    const pc=h("td");pc.appendChild(h("span","priority "+prioKey(t.priority),prioLabel(t.priority)));row.appendChild(pc);
    const sc=h("td");const st=statusOf(t);sc.appendChild(h("span","status "+st.cls,st.label));row.appendChild(sc);
    const ac=h("td"),group=h("div","action-group");
    const done=h("button","complete-btn",t.completed?"\u21a9":"\u2713");
    done.type="button";done.title="Tandai selesai";done.addEventListener("click",()=>toggleTask(t.id));
    const ed=h("button","edit-btn","\u270e");ed.type="button";ed.title="Edit";ed.addEventListener("click",()=>editTask(t.id));
    const del=h("button","delete-btn","\u2715");del.type="button";del.title="Hapus";del.addEventListener("click",()=>deleteTask(t.id));
    group.append(done,ed,del);ac.appendChild(group);row.appendChild(ac);
    body.appendChild(row);
  });
}
["search-task","filter-status","filter-priority"].forEach(id=>{
  const el=$(id);if(!el)return;
  el.addEventListener("input",renderTasks);el.addEventListener("change",renderTasks);
});

/* ---------- dashboard ---------- */
function renderDashboard(){
  const total=tasks.length;
  const done=tasks.filter(t=>t.completed).length;
  const overdue=tasks.filter(t=>!t.completed&&t.deadline<today()).length;
  const pending=total-done-overdue;
  const pct=total?Math.round((done/total)*100):0;
  if($("total-tasks"))$("total-tasks").textContent=total;
  if($("completed-tasks"))$("completed-tasks").textContent=done;
  if($("pending-tasks"))$("pending-tasks").textContent=pending;
  if($("overdue-tasks"))$("overdue-tasks").textContent=overdue;
  if($("nav-task-badge"))$("nav-task-badge").textContent=total-done;
  if($("progress-number"))$("progress-number").textContent=pct+"%";
  if($("progress-fill"))$("progress-fill").style.width=pct+"%";
  if($("progress-description"))$("progress-description").textContent=done+" dari "+total+" tugas berhasil diselesaikan.";

  const todayBox=$("dashboard-today-schedule");
  if(todayBox){
    todayBox.textContent="";
    const list=schedules.filter(s=>s.day===dayName()).sort((a,b)=>a.start.localeCompare(b.start));
    if(!list.length){
      const p=h("p",null,"Tidak ada jadwal kuliah hari "+dayName()+".");
      p.style.fontSize="12px";p.style.color="var(--text-light)";
      todayBox.appendChild(p);
    }else{
      list.forEach(s=>{
        const pill=h("div","today-schedule-pill");
        pill.appendChild(h("strong",null,s.course));
        pill.appendChild(h("span",null,s.start+" - "+s.end));
        todayBox.appendChild(pill);
      });
    }
  }

  const up=$("upcoming-list");
  if(up){
    up.textContent="";
    const list=tasks.filter(t=>!t.completed&&t.deadline>=today()).sort((a,b)=>a.deadline.localeCompare(b.deadline)).slice(0,5);
    if(!list.length){
      const p=h("p",null,"Tidak ada tugas mendatang. Semua aman!");
      p.style.fontSize="12px";p.style.color="var(--text-light)";
      up.appendChild(p);
    }else{
      list.forEach(t=>{
        const item=h("div","upcoming-item");
        const info=h("div");
        info.appendChild(h("h4",null,t.name));
        info.appendChild(h("p",null,t.course+" \u2022 "+fmt(t.deadline)));
        item.appendChild(info);
        item.appendChild(h("span","priority "+prioKey(t.priority),prioLabel(t.priority)));
        up.appendChild(item);
      });
    }
  }
}

/* ---------- schedule ---------- */
function resetSchedForm(){
  const f=$("schedule-form");if(!f)return;
  f.reset();editSchedId=null;
  if($("schedule-form-title"))$("schedule-form-title").textContent="Tambah Jadwal Belajar";
  if($("schedule-submit-btn"))$("schedule-submit-btn").textContent="Tambah Jadwal";
  if($("cancel-schedule"))$("cancel-schedule").style.display="none";
}
if($("cancel-schedule"))$("cancel-schedule").addEventListener("click",resetSchedForm);

if($("schedule-form"))$("schedule-form").addEventListener("submit",e=>{
  e.preventDefault();
  const course=$("schedule-course").value.trim();
  const day=$("schedule-day").value;
  const start=$("schedule-start").value;
  const end=$("schedule-end").value;
  const room=$("schedule-room")?$("schedule-room").value.trim():"";
  if(!course||!day||!start||!end){toast("Lengkapi data jadwal terlebih dahulu.","error");return;}
  if(start>=end){toast("Jam selesai harus lebih besar dari jam mulai.","error");return;}
  const bentrok=schedules.some(s=>s.id!==editSchedId&&s.day===day&&start<s.end&&end>s.start);
  if(bentrok){toast("Jadwal bentrok dengan mata kuliah lain di hari itu.","error");return;}
  if(editSchedId!==null){
    const item=schedules.find(s=>s.id===editSchedId);
    if(item)Object.assign(item,{course,day,start,end,room});
    toast("Jadwal berhasil diperbarui.","success");
  }else{
    schedules.push({id:uid(),course,day,start,end,room});
    toast("Jadwal berhasil ditambahkan.","success");
  }
  write(K.sched,schedules);resetSchedForm();renderAll();
});

function editSchedule(id){
  const s=schedules.find(x=>x.id===id);if(!s)return;
  editSchedId=id;
  $("schedule-course").value=s.course;$("schedule-day").value=s.day;
  $("schedule-start").value=s.start;$("schedule-end").value=s.end;
  if($("schedule-room"))$("schedule-room").value=s.room||"";
  if($("schedule-form-title"))$("schedule-form-title").textContent="Edit Jadwal Belajar";
  if($("schedule-submit-btn"))$("schedule-submit-btn").textContent="Simpan Perubahan";
  if($("cancel-schedule"))$("cancel-schedule").style.display="inline-block";
  $("schedule-form").scrollIntoView({behavior:"smooth",block:"center"});
}
function deleteSchedule(id){
  const s=schedules.find(x=>x.id===id);if(!s)return;
  if(!confirm("Hapus jadwal "+s.course+" ("+s.day+")?"))return;
  schedules=schedules.filter(x=>x.id!==id);
  if(editSchedId===id)resetSchedForm();
  write(K.sched,schedules);renderAll();toast("Jadwal dihapus.","warning");
}

function renderSchedules(){
  const body=$("schedule-list");if(!body)return;
  body.textContent="";
  const list=schedules.slice().sort((a,b)=>{
    const d=ORD.indexOf(a.day)-ORD.indexOf(b.day);
    return d!==0?d:a.start.localeCompare(b.start);
  });
  if($("schedule-count"))$("schedule-count").textContent=schedules.length+" Jadwal";
  if($("empty-schedule"))$("empty-schedule").style.display=schedules.length?"none":"block";

  list.forEach((s,i)=>{
    const row=h("tr");
    row.appendChild(h("td",null,i+1));
    const course=h("td");course.appendChild(h("strong",null,s.course));row.appendChild(course);
    const day=h("td",null,s.day);
    if(s.day===dayName())day.appendChild(h("span","today-tag","Hari Ini"));
    row.appendChild(day);
    row.appendChild(h("td",null,s.start+" - "+s.end));
    row.appendChild(h("td",null,s.room||"-"));
    const ac=h("td"),group=h("div","action-group");
    const ed=h("button","edit-btn","\u270e");ed.type="button";ed.title="Edit jadwal";ed.addEventListener("click",()=>editSchedule(s.id));
    const del=h("button","delete-btn","\u2715");del.type="button";del.title="Hapus jadwal";del.addEventListener("click",()=>deleteSchedule(s.id));
    group.append(ed,del);ac.appendChild(group);row.appendChild(ac);
    body.appendChild(row);
  });
}

/* ---------- pomodoro ---------- */
const RING=553;
let duration=25*60,left=duration,timerId=null,running=false,activeLabel="Sesi Fokus";
function paintTimer(){
  if($("timer-display"))$("timer-display").textContent=p2(Math.floor(left/60))+":"+p2(left%60);
  if($("timer-ring")){
    const progress=duration?left/duration:0;
    $("timer-ring").style.strokeDashoffset=RING*(1-progress);
  }
}
function stopTimer(){if(timerId!==null)clearInterval(timerId);timerId=null;running=false;}
$$(".mode-btn").forEach(btn=>btn.addEventListener("click",()=>{
  stopTimer();
  $$(".mode-btn").forEach(b=>b.classList.remove("active"));
  btn.classList.add("active");
  const minutes=parseInt(btn.dataset.minutes,10);
  activeLabel=btn.dataset.label;
  duration=minutes*60;left=duration;
  if($("timer-mode-title"))$("timer-mode-title").textContent="Pomodoro "+activeLabel;
  if($("timer-mode-subtitle")){
    $("timer-mode-subtitle").textContent=minutes===25
      ?"Fokus mengerjakan tugas selama 25 menit tanpa distraksi."
      :"Istirahat sejenak selama "+minutes+" menit untuk menyegarkan pikiran.";
  }
  paintTimer();
}));
if($("start-timer"))$("start-timer").addEventListener("click",()=>{
  if(running)return;
  running=true;
  const endAt=Date.now()+left*1000;
  timerId=setInterval(()=>{
    left=Math.max(0,Math.ceil((endAt-Date.now())/1000));
    paintTimer();
    if(left>0)return;
    stopTimer();
    if(activeLabel==="Sesi Fokus"){
      pomos+=1;
      try{localStorage.setItem(K.focus,String(pomos));}catch(e){}
      if($("pomodoro-sessions"))$("pomodoro-sessions").textContent=pomos;
      toast("Sesi fokus selesai! Tambah 1 sesi Pomodoro.","success");
    }else{
      toast("Waktu istirahat selesai. Siap lanjut belajar?","info");
    }
    left=duration;paintTimer();
  },250);
});
if($("pause-timer"))$("pause-timer").addEventListener("click",()=>{
  if(!running)return;stopTimer();toast("Timer dijeda.","info");
});
if($("reset-timer"))$("reset-timer").addEventListener("click",()=>{
  stopTimer();left=duration;paintTimer();
});

/* ---------- statistics ---------- */
function chartRow(label,value,pct,color){
  const row=h("div");
  const head=h("div","chart-row-label");
  head.appendChild(h("span",null,label));
  head.appendChild(h("span",null,value));
  const track=h("div","chart-track");
  const fill=h("div","chart-fill");
  fill.style.width=pct+"%";fill.style.background=color;
  track.appendChild(fill);
  row.append(head,track);
  return row;
}
function renderStatistics(){
  const total=tasks.length;
  const done=tasks.filter(t=>t.completed).length;
  const overdue=tasks.filter(t=>!t.completed&&t.deadline<today()).length;
  const rate=total?Math.round((done/total)*100):0;

  const summary=$("statistics-summary");
  if(summary){
    summary.textContent="";
    [["Total Tugas",total],["Tugas Selesai",done],["Terlambat",overdue],["Tingkat Penyelesaian",rate+"%"]].forEach(([label,value])=>{
      const card=h("div","statistics-item");
      card.appendChild(h("h3",null,label));
      card.appendChild(h("p",null,value));
      summary.appendChild(card);
    });
  }
  const pc=$("priority-chart");
  if(pc){
    pc.textContent="";
    [["Prioritas Tinggi","High","var(--red)"],["Prioritas Sedang","Medium","var(--orange)"],["Prioritas Rendah","Low","var(--green)"]].forEach(([label,key,color])=>{
      const count=tasks.filter(t=>t.priority===key).length;
      const pct=total?Math.round((count/total)*100):0;
      pc.appendChild(chartRow(label,count+" tugas ("+pct+"%)",pct,color));
    });
  }
  const cc=$("course-chart");
  if(cc){
    cc.textContent="";
    const courses=[...new Set(tasks.map(t=>t.course))];
    if(!courses.length){
      const p=h("p",null,"Belum ada data mata kuliah.");
      p.style.fontSize="12px";p.style.color="var(--text-light)";
      cc.appendChild(p);
    }else{
      courses.forEach(course=>{
        const items=tasks.filter(t=>t.course===course);
        const finished=items.filter(t=>t.completed).length;
        const pct=Math.round((finished/items.length)*100);
        cc.appendChild(chartRow(course,finished+"/"+items.length+" selesai ("+pct+"%)",pct,"var(--primary)"));
      });
    }
  }
}

/* ---------- motivation ---------- */
const QUOTES=["Hal-hal besar butuh waktu. Terus melangkah!","Kemajuan kecil tetap kemajuan. Jangan menyerah!","Masa depanmu dibentuk oleh apa yang kamu kerjakan hari ini.","Konsistensi lebih penting daripada kesempurnaan.","Fokus pada tujuanmu, bukan pada hambatannya.","Satu tugas setiap kali. Selangkah lebih dekat."];
if($("change-quote"))$("change-quote").addEventListener("click",()=>{
  const el=$("motivation-text");if(!el)return;
  const cur=el.textContent.trim();
  let next=cur;
  while(QUOTES.length>1&&next===cur)next=QUOTES[Math.floor(Math.random()*QUOTES.length)];
  el.textContent=next;
});

/* ---------- profile page ---------- */
function getProfile(){
  const p=read(K.profile,null);
  return (p&&typeof p==="object")?p:{};
}
function initialOf(name){
  const n=(name||"Mahasiswa").trim();
  return n?n.charAt(0).toUpperCase():"S";
}
function renderProfile(){
  const p=getProfile();
  const name=p.fullName||"Mahasiswa";
  const nick=p.nickname||name;
  const set=(id,val)=>{const el=$(id);if(el)el.textContent=val||"-";};
  set("display-full-name",name);
  set("display-nim",p.nim||"-");
  set("display-email",p.email||"-");
  set("display-major-univ",p.major||"-");
  set("display-semester",p.semester?("Semester "+p.semester):"-");
  set("display-bio",p.bio||"Belum ada bio.");
  set("sidebar-profile-name",nick);
  set("sidebar-profile-major",p.major||"Anggota Taskify");
  set("sidebar-avatar-initial",initialOf(nick));
  set("profile-large-initial",initialOf(nick));
  const done=tasks.filter(t=>t.completed).length;
  const total=tasks.length;
  const rate=total?Math.round((done/total)*100):0;
  set("profile-stat-completed",done);
  set("profile-stat-schedules",schedules.length);
  set("profile-stat-rate",rate+"%");

  const imgs=["sidebar-avatar-img","profile-large-img"];
  imgs.forEach(id=>{const img=$(id);if(!img)return;if(p.photo){img.src=p.photo;img.hidden=false;}else{img.removeAttribute("src");img.hidden=true;}});
  const inits=["sidebar-avatar-initial","profile-large-initial"];
  inits.forEach(id=>{const el=$(id);if(el)el.hidden=!!p.photo;});
  const rm=$("remove-photo-btn");
  if(rm)rm.style.display=p.photo?"inline-block":"none";

  const form=$("profile-form");
  if(form&&!form.dataset.filled){
    const fill=(id,val)=>{const el=$(id);if(el&&val)el.value=val;};
    fill("input-full-name",p.fullName);
    fill("input-nickname",p.nickname);
    fill("input-nim",p.nim);
    fill("input-email",p.email);
    fill("input-major",p.major);
    fill("input-semester",p.semester);
    fill("input-bio",p.bio);
    form.dataset.filled="1";
  }
}
if($("profile-form"))$("profile-form").addEventListener("submit",e=>{
  e.preventDefault();
  const val=id=>{const el=$(id);return el?el.value.trim():"";};
  const p=getProfile();
  const next={
    fullName:val("input-full-name")||p.fullName||"Mahasiswa",
    nickname:val("input-nickname"),
    nim:val("input-nim"),
    email:val("input-email"),
    major:val("input-major"),
    semester:val("input-semester"),
    bio:val("input-bio"),
    photo:p.photo||""
  };
  write(K.profile,next);
  renderProfile();
  setProfile(next.fullName);
  toast("Profil berhasil disimpan.","success");
});
if($("profile-photo-input"))$("profile-photo-input").addEventListener("change",e=>{
  const file=e.target.files&&e.target.files[0];
  if(!file)return;
  const reader=new FileReader();
  reader.onload=()=>{
    const p=getProfile();
    p.photo=String(reader.result);
    write(K.profile,p);
    renderProfile();
    toast("Foto profil diperbarui.","success");
  };
  reader.readAsDataURL(file);
});
if($("remove-photo-btn"))$("remove-photo-btn").addEventListener("click",()=>{
  const p=getProfile();
  p.photo="";
  write(K.profile,p);
  renderProfile();
  toast("Foto profil dihapus.","warning");
});

/* ---------- render & init ---------- */
function renderAll(){
  renderTasks();renderDashboard();renderSchedules();renderStatistics();renderProfile();
}
function logout(){try{localStorage.removeItem(SESSION_KEY);}catch(e){}window.location.href="login.html";}
function init(){
  const user=session();
  if(!user){window.location.replace("login.html");return;}
  setTheme(localStorage.getItem(K.theme)||"light");
  setProfile(read(K.profile,"Mahasiswa"));
  const profInit=read(K.profile,null);
  if(!profInit||!profInit.fullName){write(K.profile,Object.assign({},profInit||{},{fullName:user.name||"Mahasiswa",email:user.email||""}));}
  setProfile(read(K.profile,"Mahasiswa"));
  pomos=parseInt(localStorage.getItem(K.focus)||"0",10)||0;
  if($("pomodoro-sessions"))$("pomodoro-sessions").textContent=pomos;
  tasks=read(K.tasks,null);
  if(!Array.isArray(tasks)){
    tasks=[
      {id:uid(),name:"Praktikum Algoritma & Pemrograman",course:"Algoritma Pemrograman",deadline:addDays(2),priority:"High",notes:"Kumpulkan file .py dan laporan PDF",completed:false},
      {id:uid(),name:"Perancangan ERD & Normalisasi",course:"Basis Data",deadline:addDays(4),priority:"Medium",notes:"Gunakan draw.io lalu ekspor PNG",completed:false},
      {id:uid(),name:"Quiz Struktur Data Dasar",course:"Struktur Data",deadline:addDays(-1),priority:"Low",notes:"Sudah dikerjakan di e-learning",completed:true}
    ];
    write(K.tasks,tasks);
  }
  schedules=read(K.sched,null);
  if(!Array.isArray(schedules)){
    schedules=[
      {id:uid(),course:"Algoritma Pemrograman",day:"Senin",start:"08:00",end:"10:30",room:"Lab Kom 1"},
      {id:uid(),course:"Basis Data",day:dayName(),start:"13:00",end:"15:30",room:"Gedung Vokasi R.204"}
    ];
    write(K.sched,schedules);
  }
  setDate();paintTimer();renderAll();go("dashboard");
  console.log("Taskify siap digunakan.");
}
init();
});
