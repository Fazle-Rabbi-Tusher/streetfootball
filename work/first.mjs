// The first lines of the page that run, when hardly anything else of it has arrived: they start the film behind the title (menu-film.mjs).
// build.mjs writes them right after the video, before the letters, the pictures, the sounds and the game.
import {Film,title,darkAt} from './menu-film.mjs'

const el=document.getElementById('film'),ask=new URLSearchParams(location.search).get('scene')
let prefs={};try{prefs=JSON.parse(localStorage.getItem('goli-prefs-1'))||{}}catch{}
// Not for people who asked their device for less motion or less data. Automatic tests ask for it with ?scene=2.
const calm=navigator.webdriver||matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData
if(ask==='2'||!ask&&!calm){
  const film=window.openingFilm=new Film(el)
  // Round and round until the page is there. menu-scene.mjs goes on with it.
  film.roll(title({look:prefs.theme===0?'painted':'chuti',pitch:prefs.pitch,night:darkAt(prefs.time)}),0,true).then(ok=>{if(ok)document.body.classList.add('rolling')})
}
