/* Mijn Caddy - toast.js
   Korte melding bovenin die na een paar seconden vanzelf verdwijnt (zoals bij iPhone-apps). Optioneel met
   "Ongedaan maken". Staat buiten #view, zodat opnieuw tekenen hem niet weghaalt. */
"use strict";
let toastTimer=null,toastUndo=null;
// kind: "ok" (✓), "warn" (⚠) of leeg; undo: functie voor de knop "Ongedaan maken"
function toast(msg,opt){
  opt=opt||{};let el=document.getElementById("toast");
  if(!el){el=document.createElement("div");el.id="toast";el.setAttribute("role","status");el.setAttribute("aria-live","polite");document.body.appendChild(el);
    el.addEventListener("click",e=>{if(e.target.closest("[data-undo]")&&toastUndo){const f=toastUndo;toastUndo=null;hideToast();f();}else hideToast();});}
  toastUndo=opt.undo||null;
  const icon=opt.kind==="ok"?"✓ ":opt.kind==="warn"?"⚠ ":"";
  el.className="toast show"+(opt.kind?" "+opt.kind:"");
  el.innerHTML=`<span>${icon}${esc(msg)}</span>${toastUndo?`<button type="button" data-undo>Ongedaan maken</button>`:""}`;
  clearTimeout(toastTimer);toastTimer=setTimeout(hideToast,Math.min(7000,Math.max(opt.undo?5000:3000,msg.length*55)));
}
function hideToast(){const el=document.getElementById("toast");if(el)el.classList.remove("show");clearTimeout(toastTimer);}
// "Hole 3: 4 slagen (par) · 2 punten" na het invullen van een score
function scoreToast(i){
  const h=round.holes[i];if(!h||h.score==null)return;
  const d=h.score-h.par,sf=typeof roundStableford==="function"?roundStableford(hcpRound()):null,pt=sf&&sf.points?sf.points[i]:null;
  toast(`Hole ${holeLabel(i)}: ${h.score} slagen (${(SCORE_NAMES[d]||("+"+d)).toLowerCase()})${pt!=null?` · ${pt} punt${pt===1?"":"en"}`:""}`,{kind:"ok"});
}
