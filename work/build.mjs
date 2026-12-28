import fs from 'node:fs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>fs.readFileSync(f,'utf8'),base=f=>fs.readFileSync(f).toString('base64')
// The sounds of the match, cut by sound-cut.mjs. Where they come from is in assets/sounds/CREDITS.md.
const sounds={}
for(const f of fs.readdirSync('assets/sounds').sort())if(f.endsWith('.mp3'))sounds[f.slice(0,-4)]=base('assets/sounds/'+f)
// The public room server address is baked in from package.json ("roomServer") or GOLI_SERVER.
const {outputFiles}=await build({absWorkingDir:process.cwd(),entryPoints:['main.mjs'],bundle:true,loader:{'.jpg':'dataurl'},minify:true,write:false,legalComments:'inline',target:'es2020',define:{DIAGNOSTIC:String(process.argv.includes('--test')),SOUND_CLIPS:JSON.stringify(sounds),DEFAULT_SERVER:JSON.stringify(process.env.GOLI_SERVER||JSON.parse(read('package.json')).roomServer||'')}})
let fonts='',licenses=read('node_modules/three/LICENSE')
// The Chuti look has letters of its own: signboards, comic words, handwriting and plain text, Bangla and English in one family. The browser takes each letter from the file it is in.
const chuti=[['Alkatra','alkatra',[700]],['Atma','atma',[700]],['Baloo Da 2','baloo-da-2',[500,700,800]],['Kalam','kalam',[400,700]]].flatMap(([family,pkg,weights])=>weights.flatMap(w=>(pkg==='kalam'?['latin']:['bengali','latin']).map(subset=>['"'+family+'"',pkg,w,subset,true])))
for(const [family,pkg,weight,subset,part] of [['Anton','anton',400,'latin'],['Condensed','barlow-condensed',700,'latin'],['Barlow','barlow',600,'latin'],['Hind','hind-siliguri',500,'bengali'],['Hind','hind-siliguri',700,'bengali'],...chuti]){
  const root='node_modules/@fontsource/'+pkg+'/',range=part?read(root+weight+'.css').split(pkg+'-'+subset+'-'+weight+'-normal */')[1].match(/unicode-range:[^;]+/)[0].replace(/\s+/g,''):''
  fonts+='@font-face{font-family:'+family+';src:url(data:font/woff2;base64,'+base(root+'files/'+pkg+'-'+subset+'-'+weight+'-normal.woff2')+') format("woff2");font-weight:'+weight+';font-display:swap;'+range+'}'
  const name=family.replaceAll('"','');if(!licenses.includes('\n\n'+name+'\n'))licenses+='\n\n'+name+'\n'+read(root+'LICENSE')
}
const icon=(_,id)=>'<svg class="icon" aria-hidden="true"><use href="#i-'+id+'"/></svg>'
// @play is an icon, but not the words that begin a rule in the few styles at the top of the page.
let html=read('index.html').replace(/@(?!keyframes|media)([a-z]+)/g,icon)
// The film behind the title starts with the first lines of the page (first.mjs).
const first=await build({absWorkingDir:process.cwd(),entryPoints:['first.mjs'],bundle:true,minify:true,write:false,target:'es2020'})
html=html.replace('/*FIRST*/',()=>first.outputFiles[0].text.trim())
// The Install button, its sheet and the rotate-your-phone hint live in install.html, install.css and install.mjs.
const [,button,body]=read('install.html').split(/<!-- PART \d[^>]*-->/)
html=html.replace('<!--INSTALL_BUTTON-->',()=>button.trim()).replace('<!--INSTALL_BODY-->',()=>body.trim())
// The styles of the painted look, then those of the Chuti look on top. The title pictures go into the page with them.
html=html.replace('/*CSS*/',()=>fonts+(read('ui.css')+read('install.css')+read('chuti/skin.css')+read('chuti/hud.css')).replace(/assets\/[\w-]+\.webp/g,f=>'data:image/webp;base64,'+base(f)))
html=html.replace('/*JS*/',()=>outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
html+='\n<!-- Third party notices\n'+licenses.replaceAll('--','—')+'\n-->'
fs.mkdirSync('dist',{recursive:true})
if(process.argv.includes('--test')){
  // The test page is opened straight from disk, where the home-screen icon and app details do not exist.
  fs.writeFileSync(process.argv.find(v=>/^--out=[\w-]+\.html$/.test(v))?.slice(6)||'test.html',html.replace(/<link rel="(manifest|apple-touch-icon|icon)"[^>]*>\n/g,''))
}else{
  // dist/ is the whole site: the page, the films that open it, and the icon and app details a phone reads when the game is added to its
  // home screen.
  fs.writeFileSync('dist/Goli Football.html',html)
  for(const f of fs.readdirSync('assets/app'))fs.copyFileSync('assets/app/'+f,'dist/'+f)
}
console.log('Built offline file',html.length)
