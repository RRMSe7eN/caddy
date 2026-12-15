/* Mijn Caddy - skins.js
   Uiterlijk van de app (skins): welke er zijn, de keuze bewaren op dit apparaat en toepassen.
   De kleuren zelf staan in css/styles.css onder :root[data-skin="…"]. Eigen ontwerpen, geen kopie van een merk of game. */
"use strict";
const SKINS=[
  {id:"klassiek",name:"Klassiek",txt:"Groen; licht of donker kies je hieronder",bar:"#1E5E39"},
  {id:"zon",name:"Fel zonlicht",txt:"Extra contrast, goed leesbaar in de zon",bar:"#000000"},
  {id:"neon",name:"Neon Sunset",txt:"Jaren-80-retro: paars, roze en cyaan",bar:"#1A0B2E"},
  {id:"clubhouse",name:"Clubhouse",txt:"Crème, marine en goud",bar:"#14213D"}
];
SKINS.forEach(s=>Object.defineProperties(s,{name:{get:()=>t("skin."+s.id)},txt:{get:()=>t("skin."+s.id+".t")}})); // naam en uitleg in de gekozen taal
const SKIN_KEY=LS+".skin";
function loadSkin(){try{const s=storeLS().getItem(SKIN_KEY);return SKINS.some(k=>k.id===s)?s:"klassiek";}catch(e){return"klassiek";}}
function applySkin(id){
  const s=SKINS.find(k=>k.id===id)||SKINS[0];
  if(s.id==="klassiek")delete document.documentElement.dataset.skin;else document.documentElement.dataset.skin=s.id;
  const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",s.bar);
  return s.id;
}
function setSkin(id){const s=applySkin(id);storeSet(SKIN_KEY,s,false);return s;}
applySkin(loadSkin());
// Licht of donker: automatisch (zoals je iPhone), of vast. Geldt voor Klassiek (css/touch.css).
const THEMES=[["auto","Automatisch"],["light","Licht"],["dark","Donker"]],THEME_KEY=LS+".theme";
THEMES.forEach(x=>Object.defineProperty(x,1,{get:()=>t("theme."+x[0])}));
function loadTheme(){try{const t=storeLS().getItem(THEME_KEY);return THEMES.some(x=>x[0]===t)?t:"auto";}catch(e){return"auto";}}
function applyTheme(t){if(t==="auto")delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t;return t;}
function setTheme(t){t=THEMES.some(x=>x[0]===t)?t:"auto";applyTheme(t);storeSet(THEME_KEY,t,false);return t;}
applyTheme(loadTheme());
