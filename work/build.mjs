import fs from 'node:fs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>fs.readFileSync(f,'utf8'),base=f=>fs.readFileSync(f).toString('base64')
// Recorded shouts in assets/voice/ are built in and replace the speech voice (see voice.mjs).
const clips={},types={mp3:'audio/mpeg',ogg:'audio/ogg',m4a:'audio/mp4',wav:'audio/wav'}
if(fs.existsSync('assets/voice'))for(const f of fs.readdirSync('assets/voice').sort()){
  const m=f.toLowerCase().match(/^([a-z]+)\d*\.(mp3|ogg|m4a|wav)$/)
  if(m)(clips[m[1]]||=[]).push('data:'+types[m[2]]+';base64,'+base('assets/voice/'+f))
}
// The sounds of the match, cut by sound-cut.mjs. Where they come from is in assets/sounds/CREDITS.md.
const sounds={}
for(const f of fs.readdirSync('assets/sounds').sort())if(f.endsWith('.mp3'))sounds[f.slice(0,-4)]=base('assets/sounds/'+f)
// The public room server address is baked in from package.json ("roomServer") or GOLI_SERVER.
const {outputFiles}=await build({absWorkingDir:process.cwd(),entryPoints:['main.mjs'],bundle:true,loader:{'.jpg':'dataurl'},minify:true,write:false,legalComments:'inline',target:'es2020',define:{DIAGNOSTIC:String(process.argv.includes('--test')),VOICE_CLIPS:JSON.stringify(clips),SOUND_CLIPS:JSON.stringify(sounds),DEFAULT_SERVER:JSON.stringify(process.env.GOLI_SERVER||JSON.parse(read('package.json')).roomServer||'')}})
let fonts='',licenses=read('node_modules/three/LICENSE')
for(const [family,pkg,weight,subset] of [['Anton','anton',400,'latin'],['Condensed','barlow-condensed',700,'latin'],['Barlow','barlow',600,'latin'],['Hind','hind-siliguri',500,'bengali'],['Hind','hind-siliguri',700,'bengali']]){
  const root='node_modules/@fontsource/'+pkg+'/'
  fonts+='@font-face{font-family:'+family+';src:url(data:font/woff2;base64,'+base(root+'files/'+pkg+'-'+subset+'-'+weight+'-normal.woff2')+') format("woff2");font-weight:'+weight+';font-display:swap}'
  if(!licenses.includes('\n\n'+family+'\n'))licenses+='\n\n'+family+'\n'+read(root+'LICENSE')
}
const icon=(_,id)=>'<svg class="icon" aria-hidden="true"><use href="#i-'+id+'"/></svg>'
let html=read('index.html').replace(/@([a-z]+)/g,icon)
// The Install button, its sheet and the rotate-your-phone hint live in install.html, install.css and install.mjs.
const [,button,body]=read('install.html').split(/<!-- PART \d[^>]*-->/)
html=html.replace('<!--INSTALL_BUTTON-->',()=>button.trim()).replace('<!--INSTALL_BODY-->',()=>body.trim())
html=html.replace('/*CSS*/',()=>fonts+(read('ui.css')+read('install.css')).replaceAll('COVER_ART','data:image/jpeg;base64,'+base('assets/keyart.jpg')).replaceAll('FIELD_DAY','data:image/webp;base64,'+base('assets/field-day.webp')).replaceAll('FIELD_NIGHT','data:image/webp;base64,'+base('assets/field-night.webp'))
  .replaceAll('RIVER_DAY','data:image/webp;base64,'+base('assets/river-day.webp')).replaceAll('RIVER_NIGHT','data:image/webp;base64,'+base('assets/river-night.webp'))
  .replace(/PAINTED_(STREET|RIVER|FIELD|TEAM)/g,(_,k)=>'data:image/webp;base64,'+base('assets/painted-'+k.toLowerCase()+'.webp')))
html=html.replace('/*JS*/',()=>outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
html+='\n<!-- Third party notices\n'+licenses.replaceAll('--','—')+'\n-->'
fs.mkdirSync('dist',{recursive:true})
if(process.argv.includes('--test')){
  // The test page is opened straight from disk, where the home-screen icon and app details do not exist.
  fs.writeFileSync(process.argv.find(v=>/^--out=[\w-]+\.html$/.test(v))?.slice(6)||'test.html',html.replace(/<link rel="(manifest|apple-touch-icon|icon)"[^>]*>\n/g,''))
}else{
  // dist/ is the whole site: the page plus the icon and app details a phone reads when the game is added to its home screen.
  fs.writeFileSync('dist/Goli Football.html',html)
  for(const f of fs.readdirSync('assets/app'))fs.copyFileSync('assets/app/'+f,'dist/'+f)
}
console.log('Built offline file',html.length)
