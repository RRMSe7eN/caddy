/* Mijn Caddy - toast.js
   Korte melding bovenin die vanzelf verdwijnt (zoals bij iPhone-apps). Tik erop = meteen weg.
   Eén korte regel (msg), eventueel een klein tweede regeltje (sub) en een knop "Terug" (undo).
   Staat buiten #view, zodat opnieuw tekenen hem niet weghaalt. */
"use strict";
let toastTimer=null,toastUndo=null;
// opt: {kind:"ok"|"warn"|"info", sub:"tweede regel", undo:functie, btn:"knoptekst" (standaard Terug)}
function toast(msg,opt){
  opt=opt||{};let el=document.getElementById("toast");
  if(!el){el=document.createElement("div");el.id="toast";el.className="toast";el.setAttribute("role","status");el.setAttribute("aria-live","polite");document.body.appendChild(el);
    el.addEventListener("click",e=>{const f=e.target.closest("[data-undo]")&&toastUndo;toastUndo=null;hideToast();if(f)f();});}
  toastUndo=opt.undo||null;
  const kind=opt.kind||(opt.undo?"undo":"info"),icon={ok:"✓",warn:"!",undo:"✕",info:"i"}[kind];
  const ms=opt.undo?5000:Math.min(6000,Math.max(2600,(msg.length+(opt.sub||"").length)*60));
  el.className="toast "+kind;el.style.setProperty("--t",ms+"ms");
  el.innerHTML=`<i class="ti" aria-hidden="true">${icon}</i><span class="tx"><b>${esc(msg)}</b>${opt.sub?`<small>${esc(opt.sub)}</small>`:""}</span>${toastUndo?`<button type="button" data-undo>${esc(opt.btn||"Terug")}</button>`:""}<s class="tbar" aria-hidden="true"></s>`;
  void el.offsetWidth;el.classList.add("show"); // opnieuw laten inschuiven, ook als er al een melding stond
  clearTimeout(toastTimer);toastTimer=setTimeout(hideToast,ms);
}
function hideToast(){const el=document.getElementById("toast");if(el)el.classList.remove("show");clearTimeout(toastTimer);}
// Na het invullen van een score: "Hole 3 · 4 slagen" met "par · 2 punten" eronder
function scoreToast(i){
  const h=round.holes[i];if(!h||h.score==null)return;
  const d=h.score-h.par,sf=typeof roundStableford==="function"?roundStableford(hcpRound()):null,pt=sf&&sf.points?sf.points[i]:null;
  toast(`Hole ${holeLabel(i)} · ${h.score} slagen`,{kind:"ok",sub:`${(SCORE_NAMES[d]||("+"+d)).toLowerCase()}${pt!=null?` · ${pt} punt${pt===1?"":"en"}`:""}`});
}
