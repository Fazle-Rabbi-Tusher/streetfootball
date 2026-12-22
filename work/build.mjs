import fs from 'node:fs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=f=>fs.readFileSync(f,'utf8'),base=f=>fs.readFileSync(f).toString('base64')
// The public room server address is baked in from package.json ("roomServer") or GOLI_SERVER.
const {outputFiles}=await build({absWorkingDir:process.cwd(),entryPoints:['main.mjs'],bundle:true,loader:{'.jpg':'dataurl'},minify:true,write:false,legalComments:'inline',target:'es2020',define:{DIAGNOSTIC:String(process.argv.includes('--test')),DEFAULT_SERVER:JSON.stringify(process.env.GOLI_SERVER||JSON.parse(read('package.json')).roomServer||'')}})
let fonts='',licenses=read('node_modules/three/LICENSE')
for(const [family,pkg,weight,subset] of [['Anton','anton',400,'latin'],['Condensed','barlow-condensed',700,'latin'],['Barlow','barlow',600,'latin'],['Hind','hind-siliguri',700,'bengali']]){
  const root='node_modules/@fontsource/'+pkg+'/'
  fonts+='@font-face{font-family:'+family+';src:url(data:font/woff2;base64,'+base(root+'files/'+pkg+'-'+subset+'-'+weight+'-normal.woff2')+') format("woff2");font-weight:'+weight+';font-display:swap}'
  licenses+='\n\n'+family+'\n'+read(root+'LICENSE')
}
const icon=(_,id)=>'<svg class="icon" aria-hidden="true"><use href="#i-'+id+'"/></svg>'
let html=read('index.html').replace(/@([a-z]+)/g,icon)
html=html.replace('/*CSS*/',()=>fonts+read('ui.css').replaceAll('COVER_ART','data:image/jpeg;base64,'+base('assets/keyart.jpg')))
html=html.replace('/*JS*/',()=>outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
html+='\n<!-- Third party notices\n'+licenses.replaceAll('--','—')+'\n-->'
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync(process.argv.includes('--test')?'test.html':'dist/Goli Football.html',html)
console.log('Built offline file',html.length)
