/* Mijn Caddy - changelog.js
   Versiegeschiedenis: tik op "versie …" onderaan Tas. Nieuwste bovenaan.
   Bij elke nieuwe versie hier een regel toevoegen (zelfde nummer als APP_VERSION in config.js en VERSION in sw.js). */
"use strict";
const CHANGELOG=[
  {v:"2026.12.13-6",items:[
    "Holes met een bocht (dogleg): het advies volgt de route van de hole en legt op naar de bocht, in plaats van recht over bomen te slaan.",
    "Tik op het holenummer om een andere hole te bekijken; met één knop terug naar de hole waar je bent.",
    "Versiegeschiedenis: tik op het versienummer onderaan Tas.",
    "Advies laten voorlezen (🔊) en puttadvies op de green uit de hoogtekaart."]},
  {v:"2026.12.13-5",items:[
    "Tasadvies: bij elke club staat op welke holes je hem gebruikt (afslag, layup, approach).",
    "Spreidingsovaal op de kaart: waar ±8 van de 10 slagen landen.",
    "Coach: trainingsadviezen voor deze week.",
    "Spelvormen: matchplay, skins en scramble met je flightgenoten."]},
  {v:"2026.12.13-4",items:[
    "Coach op Ronde: officiële en schaduwhandicap, prognose, doelhandicap met voortgang.",
    "Waar verlies je slagen (lange spel, putten, strafslagen) en trendgrafiek.",
    "Notities, tee en handicapdoel gaan mee in de back-up."]},
  {v:"2026.12.13-3",items:[
    "Nieuw windmodel met één mikpunt en betrouwbaarheid.",
    "Windlijnen op de kaart (doellijn, balvlucht, mikrichting) en windpijl.",
    "Punt op de kaart verslepen; notitie per hole; je tee; batterij sparen; laatste weer bewaard."]},
  {v:"2026.12.13-2",items:[
    "Veilig opslaan: rondes worden nooit automatisch verwijderd.",
    "Slagen horen bij de ronde; hole afronden met putts en strafslagen.",
    "Kaart zoomen en verschuiven; opgeslagen banen beheren; app opent zonder internet; samenvatting na de ronde."]},
  {v:"2026.12.13-1",items:["App-pictogram voor het beginscherm van je iPhone."]},
  {v:"Eerder",items:[
    "Inloggen met een maillink en synchroniseren tussen toestellen.",
    "Hellingen van de green uit de hoogtekaart (AHN).",
    "Skins (uiterlijk) en een opgeruimde indeling voor tijdens het spel."]}
];
function changelogHtml(){
  return`<details class="why" data-key="changelog"><summary>Mijn Caddy · versie ${esc(APP_VERSION)} · wat is er nieuw?</summary>
    ${CHANGELOG.map(c=>`<div class="label">${esc(c.v)}${c.v===APP_VERSION?" (deze versie)":""}</div><ul class="tips">${c.items.map(t=>`<li><span>${esc(t)}</span></li>`).join("")}</ul>`).join("")}</details>`;
}
