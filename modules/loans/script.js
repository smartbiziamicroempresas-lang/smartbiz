/* SmartBiz Loans — almacenamiento local + alertas + QR share */
const LS_KEYS = { LOANS:"smartbiz_loans", SCHEDULES:"smartbiz_schedules" };

// --- Utilidades de fecha ---
function toISODate(d){ return d.toISOString().slice(0,10); }
function parseISO(s){ const [y,m,da]=s.split("-").map(Number); return new Date(y, m-1, da); }
function addMonthsKeepDay(dt, months, targetDay){
  const d = new Date(dt); const y=d.getFullYear(); const m=d.getMonth()+months;
  const candidate = new Date(y, m, 1);
  const day = Math.min(targetDay, daysInMonth(candidate.getFullYear(), candidate.getMonth()));
  candidate.setDate(day); return candidate;
}
function daysInMonth(year, monthIndex){ return new Date(year, monthIndex+1, 0).getDate(); }
function formatPEN(n){ return "S/ " + (Number(n||0)).toLocaleString("es-PE",{minimumFractionDigits:2, maximumFractionDigits:2}); }
function fmtDate(d){ return new Intl.DateTimeFormat("es-PE",{year:"numeric",month:"short",day:"2-digit"}).format(d); }
function todayLocal(){ const now=new Date(); return new Date(now.getFullYear(), now.getMonth(), now.getDate()); }

// --- Fecha: normalizar formatos comunes a yyyy-mm-dd ---
function normalizeDateInput(el){
  if(!el) return; let v=(el.value||"").trim(); if(!v) return;
  let m=v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); // dd/mm/aaaa
  if(m){ const dd=m[1].padStart(2,"0"), mm=m[2].padStart(2,"0"), yyyy=m[3]; el.value=`${yyyy}-${mm}-${dd}`; return; }
  m=v.match(/^(\d{1,2})\-(\d{1,2})\-(\d{4})$/); // dd-mm-aaaa
  if(m){ const dd=m[1].padStart(2,"0"), mm=m[2].padStart(2,"0"), yyyy=m[3]; el.value=`${yyyy}-${mm}-${dd}`; return; }
}

// --- Persistencia ---
function load(key){ try{ return JSON.parse(localStorage.getItem(key) || "[]"); }catch(_){ return []; } }
function save(key,val){ localStorage.setItem(key, JSON.stringify(val)); }

// --- Cálculo de calendario (Francés) ---
function buildFrenchSchedule(loan){
  const P=Number(loan.principal); const tea=Number(loan.tea)/100; const n=Number(loan.termMonths); const fee=Number(loan.fee||0);
  const r=tea/12; const cuota = r===0 ? (P/n) : (P*r)/(1-Math.pow(1+r,-n));
  const start=parseISO(loan.disbursementDate); const firstDue=addMonthsKeepDay(start,1,Number(loan.dueDay));
  let saldo=P; const rows=[];
  for(let k=1;k<=n;k++){
    const dueDate=addMonthsKeepDay(firstDue,k-1,Number(loan.dueDay));
    const interes=saldo*r; const amort=cuota - interes; saldo=Math.max(0, saldo-amort);
    rows.push({ id:crypto.randomUUID(), loanId:loan.id, installmentNo:k, dueDate:toISODate(dueDate),
      interestDue:round2(interes), principalDue:round2(amort), feeDue:round2(fee), totalDue:round2(cuota+fee), balance:round2(saldo), status:"pendiente" });
  } return rows;
}
function round2(n){ return Math.round((n+Number.EPSILON)*100)/100; }

// --- Estado/UI ---
let loans = load(LS_KEYS.LOANS);
let schedules = load(LS_KEYS.SCHEDULES);
const el = s => document.querySelector(s);

function refresh(){
  loans = load(LS_KEYS.LOANS); schedules = load(LS_KEYS.SCHEDULES);
  paintLoans(); paintSchedule(); paintKPIs(); checkUpcomingNotifications();
}

function paintLoans(){
  const tbody=el("#tbl-loans tbody"); tbody.innerHTML="";
  if(loans.length===0){ el("#loans-empty").classList.remove("hidden"); el("#tbl-loans").classList.add("hidden"); return; }
  el("#loans-empty").classList.add("hidden"); el("#tbl-loans").classList.remove("hidden");
  loans.forEach(ln=>{
    const tr=document.createElement("tr");
    tr.innerHTML=`
      <td>${escapeHTML(ln.lender)}</td>
      <td>${escapeHTML(ln.productName)}</td>
      <td>${formatPEN(ln.principal)}</td>
      <td>${(Number(ln.tea)).toFixed(2)}%</td>
      <td>${ln.termMonths} m</td>
      <td>${fmtDate(parseISO(ln.disbursementDate))}</td>
      <td>${ln.status}</td>
      <td><button class="btn small" data-edit="${ln.id}">Editar</button>
          <button class="btn small danger" data-del="${ln.id}">Eliminar</button></td>`;
    tbody.appendChild(tr);
  });
  tbody.addEventListener("click",(ev)=>{
    const id=ev.target.getAttribute("data-del"); const eid=ev.target.getAttribute("data-edit");
    if(id){ if(confirm("¿Eliminar préstamo y su calendario?")){ loans=loans.filter(x=>x.id!==id); schedules=schedules.filter(x=>x.loanId!==id); save(LS_KEYS.LOANS,loans); save(LS_KEYS.SCHEDULES,schedules); refresh(); } }
    if(eid){ openModalForEdit(eid); }
  }, {once:true});
}

function paintSchedule(){
  const tbody=el("#tbl-schedule tbody"); tbody.innerHTML="";
  const pending=schedules.filter(r=>r.status!=="pagado").sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  if(pending.length===0){ el("#schedules-empty").classList.remove("hidden"); el("#tbl-schedule").classList.add("hidden"); return; }
  el("#schedules-empty").classList.add("hidden"); el("#tbl-schedule").classList.remove("hidden");
  pending.forEach(r=>{
    const ln=loans.find(l=>l.id===r.loanId); const due=parseISO(r.dueDate); const t=todayLocal();
    let badge=`<span class="badge-ok">A tiempo</span>`; if(due.getTime()===t.getTime()) badge=`<span class="badge-due">Vence hoy</span>`; if(due<t) badge=`<span class="badge-late">Vencido</span>`;
    const tr=document.createElement("tr");
    tr.innerHTML=`
      <td>${fmtDate(due)}</td>
      <td>${escapeHTML(ln ? (ln.lender+" — "+ln.productName) : "—")}</td>
      <td>${formatPEN(r.totalDue)}</td>
      <td>${formatPEN(r.interestDue)}</td>
      <td>${formatPEN(r.principalDue)}</td>
      <td>${formatPEN(r.balance)}</td>
      <td>${badge}</td>
      <td><button class="btn small" data-pay="${r.id}">Marcar pagado</button></td>`;
    tbody.appendChild(tr);
  });
  tbody.addEventListener("click",(ev)=>{
    const id=ev.target.getAttribute("data-pay"); if(id){ const ix=schedules.findIndex(x=>x.id===id); if(ix>-1){ schedules[ix].status="pagado"; save(LS_KEYS.SCHEDULES,schedules); refresh(); } }
  }, {once:true});
}

function paintKPIs(){
  const pend=schedules.filter(r=>r.status!=="pagado");
  const saldo=pend.length? pend[pend.length-1].balance : 0;
  const month=new Date().getMonth()+1; const year=new Date().getFullYear(); const monthStr=String(month).padStart(2,"0");
  const cuotaMes=pend.filter(r=>r.dueDate.startsWith(`${year}-${monthStr}`)).reduce((a,b)=>a+b.totalDue,0);
  const next=pend.sort((a,b)=>a.dueDate.localeCompare(b.dueDate))[0];
  el("#kpi-saldo").textContent=formatPEN(saldo);
  el("#kpi-cuota").textContent=formatPEN(cuotaMes);
  el("#kpi-next").textContent=next? `${fmtDate(parseISO(next.dueDate))} — ${formatPEN(next.totalDue)}` : "—";
  const ventasMensuales=Number(localStorage.getItem("smartbiz_ventas_mensuales")||"10000");
  const ratio=cuotaMes/Math.max(1,ventasMensuales);
  let chip=`<span class="chip green">Bajo</span>`; if(ratio>=0.1 && ratio<0.2) chip=`<span class="chip amber">Medio</span>`; if(ratio>=0.2) chip=`<span class="chip red">Alto</span>`;
  el("#kpi-risk").innerHTML = chip;
}

// --- Formulario modal ---
const modal=document.getElementById("loan-modal"); const form=document.getElementById("loan-form");
form.setAttribute("novalidate","");
document.getElementById("btn-add-loan").addEventListener("click", ()=> openModalForCreate());

function openModalForCreate(){
  setDatePlaceholder(); form.reset(); form.dataset.editing=""; 
  if(!form.disbursementDate.value){ form.disbursementDate.value = toISODate(todayLocal()); }
  form.disbursementDate.addEventListener('blur', ()=> normalizeDateInput(form.disbursementDate));
  modal.showModal();
}
function openModalForEdit(id){
  setDatePlaceholder();
  const ln=loans.find(x=>x.id===id); if(!ln) return;
  form.reset(); form.lender.value=ln.lender; form.productName.value=ln.productName; form.principal.value=ln.principal;
  form.tea.value=ln.tea; form.fee.value=ln.fee||0; form.termMonths.value=ln.termMonths; form.amortizationMethod.value=ln.amortizationMethod;
  form.dueDay.value=ln.dueDay; form.disbursementDate.value=ln.disbursementDate; form.status.value=ln.status; form.dataset.editing=id;
  form.disbursementDate.addEventListener('blur', ()=> normalizeDateInput(form.disbursementDate));
  modal.showModal();
}
function setDatePlaceholder(){ const elDate=form?.disbursementDate; if(elDate){ elDate.setAttribute("placeholder","aaaa-mm-dd"); } }

form.addEventListener("submit",(ev)=>{
  ev.preventDefault(); normalizeDateInput(form.disbursementDate);
  const data=Object.fromEntries(new FormData(form).entries());
  const loan={ id: form.dataset.editing || crypto.randomUUID(), lender:data.lender.trim(), productName:data.productName.trim(),
    principal:Number(data.principal), tea:Number(data.tea), fee:Number(data.fee||0), termMonths:Number(data.termMonths),
    amortizationMethod:data.amortizationMethod, dueDay:Number(data.dueDay), disbursementDate:data.disbursementDate, status:data.status };
  const exists=loans.findIndex(x=>x.id===loan.id); if(exists>-1) loans[exists]=loan; else loans.push(loan); save(LS_KEYS.LOANS,loans);
  schedules=schedules.filter(x=>x.loanId!==loan.id); schedules.push(...buildFrenchSchedule(loan)); save(LS_KEYS.SCHEDULES,schedules);
  modal.close(); refresh();
});

// --- Notificaciones (3 días antes y día D) ---
async function ensureNotificationPermission(){
  if(!("Notification" in window)){ alert("Tu navegador no soporta notificaciones."); return false; }
  if(Notification.permission==="granted") return true;
  if(Notification.permission!=="denied"){ const res=await Notification.requestPermission(); return res==="granted"; }
  return false;
}
function notify(title, body){ try{ new Notification(title,{body}); }catch(_){ } }
function checkUpcomingNotifications(){
  const t=todayLocal(); const threeDays=new Date(t); threeDays.setDate(t.getDate()+3);
  const tISO=toISODate(t), tISO3=toISODate(threeDays);
  const pend=schedules.filter(r=>r.status!=="pagado");
  const dueIn3=pend.filter(r=>r.dueDate===tISO3); const dueToday=pend.filter(r=>r.dueDate===tISO);
  const keyRun="smartbiz_notif_run_"+tISO; if(sessionStorage.getItem(keyRun)) return; sessionStorage.setItem(keyRun,"1");
  dueIn3.forEach(r=>{ const ln=loans.find(l=>l.id===r.loanId); notify("Recordatorio: cuota en 3 días", `${ln?.lender||"Banco"} — ${ln?.productName||"Préstamo"} • ${formatPEN(r.totalDue)} • ${fmtDate(parseISO(r.dueDate))}`); });
  dueToday.forEach(r=>{ const ln=loans.find(l=>l.id===r.loanId); notify("¡Vence hoy tu cuota!", `${ln?.lender||"Banco"} — ${ln?.productName||"Préstamo"} • ${formatPEN(r.totalDue)} • Marca como pagado desde SmartBiz.`); });
}
document.getElementById("btn-notif").addEventListener("click", async ()=>{ const ok=await ensureNotificationPermission(); if(ok){ notify("Recordatorios activados","Te avisaré 3 días antes y el día de pago."); } });

// --- Exportar CSV ---
document.getElementById("btn-export").addEventListener("click", ()=>{
  const rows=[["Fecha","Banco","Producto","Cuota","Interés","Amortización","Saldo","Estado"]];
  const byDate=[...schedules].sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  byDate.forEach(r=>{ const ln=loans.find(l=>l.id===r.loanId); rows.push([r.dueDate, ln?.lender||"", ln?.productName||"", r.totalDue, r.interestDue, r.principalDue, r.balance, r.status]); });
  const csv=rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");
  const blob=new Blob([csv],{type:"text/csv;charset=utf-8"}); const url=URL.createObjectURL(blob);
  const a=document.createElement("a"); a.href=url; a.download="smartbiz_calendario_pagos.csv"; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
});

// --- Compartir SmartBiz (QR + copiar + WhatsApp) ---
(function(){
  const btnShare=document.getElementById("btn-share-smartbiz"); const modal=document.getElementById("share-modal");
  if(!btnShare || !modal) return;
  const elImg=document.getElementById("qr-img"); const elUrl=document.getElementById("share-url");
  const btnCopy=document.getElementById("btn-copy-link"); const btnDL=document.getElementById("btn-download-qr"); const btnWA=document.getElementById("btn-wa");
  function buildURL(){ return window.location.href; }
  function openShare(){
    const url=buildURL(); const enc=encodeURIComponent(url); const qr=`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${enc}`;
    elImg.src=qr; elUrl.value=url; btnDL.href=qr; btnWA.href=`https://wa.me/?text=${enc}`; modal.showModal();
  }
  btnShare.addEventListener("click", openShare);
  btnCopy?.addEventListener("click", async ()=>{ try{ await navigator.clipboard.writeText(elUrl.value); notify("Enlace copiado","Se copió el enlace de SmartBiz."); }catch(_){ alert("No se pudo copiar. Selecciona y copia manualmente."); } });
})();

// --- Helpers ---
function escapeHTML(s){ return s.replace(/[&<>\"']/g, c=>({ "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#039;" }[c])); }
window.addEventListener("load", refresh);
