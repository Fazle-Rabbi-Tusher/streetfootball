// Draws the home-screen icon (assets/app/icon-*.png). Run again after changing the design: node icon.mjs
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const font=fs.readFileSync('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2').toString('base64')
// A tournament-poster look: grass, a white stripe across the corner, a classic black and white ball
// with printed-dot shading over a blue and a dark disc, and the game's name in tall slanted letters.
const CX=276,CY=296,RAD=118
const pt=(r,deg,cx=CX,cy=CY)=>[cx+r*Math.cos(deg*Math.PI/180),cy+r*Math.sin(deg*Math.PI/180)]
const poly=(cx,cy,r,rot)=>Array.from({length:5},(_,i)=>pt(r,rot+72*i,cx,cy).map(v=>v.toFixed(1)).join(',')).join(' ')
let patches=''
for(let i=0;i<5;i++){
  const a=-90+72*i+14,[ox,oy]=pt(113,a+36,CX-6,CY-9)
  patches+=`<polygon points="${poly(ox,oy,45,a+36+180)}"/>`
}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs>
 <linearGradient id="turf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#58b93c"/><stop offset="1" stop-color="#2f8f2b"/></linearGradient>
 <filter id="blades" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .16" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .06  0 0 0 0 .3  0 0 0 0 .04  0 0 0 1.9 -.8"/></filter>
 <filter id="tufts" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .75  0 0 0 0 .95  0 0 0 0 .3  0 0 0 1.2 -.62"/></filter>
 <pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="2" fill="#1c2340"/></pattern>
 <radialGradient id="fade" cx="34%" cy="30%" r="80%"><stop offset=".5" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient>
 <mask id="shade"><circle cx="${CX}" cy="${CY}" r="${RAD}" fill="url(#fade)"/></mask>
 <clipPath id="round"><circle cx="${CX}" cy="${CY}" r="${RAD}"/></clipPath>
</defs>
<rect width="512" height="512" fill="url(#turf)"/>
<rect width="512" height="512" filter="url(#tufts)" opacity=".5"/>
<rect width="512" height="512" filter="url(#blades)" opacity=".75"/>
<path d="M-30 470L470 -30L560 -30L560 30L30 560L-30 560Z" fill="#f4f1e6"/>
<circle cx="${CX+54}" cy="${CY+50}" r="${RAD*.95}" fill="#3f55c9" opacity=".93"/>
<circle cx="${CX+76}" cy="${CY+70}" r="${RAD*.84}" fill="#10403b" opacity=".9"/>
<circle cx="${CX}" cy="${CY}" r="${RAD}" fill="#fbfaf5"/>
<g clip-path="url(#round)">
 <rect x="${CX-RAD}" y="${CY-RAD}" width="${2*RAD}" height="${2*RAD}" fill="url(#dots)" mask="url(#shade)"/>
 <g fill="#151515"><polygon points="${poly(CX-6,CY-9,46,-90+14)}"/>${patches}</g>
</g>
<g font-family="Anton" fill="#fbfaf5" stroke="#1d6a22" paint-order="stroke">
 <text font-size="104" letter-spacing="3" stroke-width="8" transform="translate(40 112) skewX(-10)">GOLI</text>
 <text font-size="50" letter-spacing="2" stroke-width="6" transform="translate(36 166) skewX(-10)">FOOTBALL</text>
 <text font-size="34" letter-spacing="3" stroke-width="6" transform="translate(262 490) skewX(-10)">3 V 3  •  5 V 5</text>
</g>
<text font-family="Anton" font-size="23" letter-spacing="3" fill="#14312c" text-anchor="middle" transform="translate(96 404) rotate(-45)">STREET FOOTBALL</text>
<text font-family="Anton" font-size="23" letter-spacing="3" fill="#14312c" text-anchor="middle" transform="translate(418 82) rotate(-45)">BANGLADESH</text>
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
