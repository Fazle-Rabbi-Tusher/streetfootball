// Draws the home-screen icon (assets/app/icon-*.png). Run again after changing the design: node icon.mjs
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const font=fs.readFileSync('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2').toString('base64')
const pt=(r,deg,cx=256,cy=206)=>[cx+r*Math.cos(deg*Math.PI/180),cy+r*Math.sin(deg*Math.PI/180)]
const poly=(cx,cy,r,rot)=>Array.from({length:5},(_,i)=>pt(r,rot+72*i,cx,cy).map(v=>v.toFixed(1)).join(',')).join(' ')
let patches='',seams=''
for(let i=0;i<5;i++){
  const a=-90+72*i,[ox,oy]=pt(133,a+36),[vx,vy]=pt(50,a),[wx,wy]=pt(96,a)
  patches+=`<polygon points="${poly(ox,oy,47,a+36+180)}"/>`
  seams+=`<path d="M${vx.toFixed(1)} ${vy.toFixed(1)}L${wx.toFixed(1)} ${wy.toFixed(1)}"/>`
  const [l1x,l1y]=pt(47,a+36+180-72,ox,oy),[l2x,l2y]=pt(47,a-36+180+72,...pt(133,a-36))
  seams+=`<path d="M${wx.toFixed(1)} ${wy.toFixed(1)}L${l1x.toFixed(1)} ${l1y.toFixed(1)}M${wx.toFixed(1)} ${wy.toFixed(1)}L${l2x.toFixed(1)} ${l2y.toFixed(1)}"/>`
}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs>
 <radialGradient id="bg" cx="50%" cy="36%" r="75%"><stop offset="0" stop-color="#1b6a58"/><stop offset=".6" stop-color="#0c3a32"/><stop offset="1" stop-color="#051a17"/></radialGradient>
 <radialGradient id="ball" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#ece6d6"/><stop offset="1" stop-color="#b9b29f"/></radialGradient>
 <clipPath id="round"><circle cx="256" cy="206" r="128"/></clipPath>
</defs>
<rect width="512" height="512" fill="url(#bg)"/>
<path d="M-20 430L532 300V352L-20 482Z" fill="#e8301f"/>
<path d="M-20 492L532 362V374L-20 504Z" fill="#ffcf32"/>
<ellipse cx="256" cy="346" rx="112" ry="15" fill="#000" opacity=".3"/>
<circle cx="256" cy="206" r="128" fill="url(#ball)"/>
<g clip-path="url(#round)" fill="#14201d"><polygon points="${poly(256,206,50,-90)}"/>${patches}</g>
<g clip-path="url(#round)" stroke="#14201d" stroke-width="6" stroke-linecap="round" fill="none">${seams}</g>
<circle cx="256" cy="206" r="128" fill="none" stroke="#051a17" stroke-width="5"/>
<text x="256" y="462" text-anchor="middle" font-family="Anton" font-size="118" letter-spacing="5" fill="#f7efd6" stroke="#051a17" stroke-width="12" paint-order="stroke" transform="skewX(-8)" style="transform-origin:256px 440px">GOLI</text>
</svg>`
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
try{
  for(const size of [512,192,180]){
    const page=await browser.newPage({viewport:{width:size,height:size}})
    await page.setContent(`<style>@font-face{font-family:Anton;src:url(data:font/woff2;base64,${font})}html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`)
    await page.evaluate(()=>document.fonts.load('118px Anton'));await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:`assets/app/icon-${size}.png`,type:'png'})
    await page.close()
  }
}finally{await browser.close()}
