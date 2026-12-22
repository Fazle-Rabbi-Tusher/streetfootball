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
// A worn street ball: faded panels, grimy seams, scuffs, and one panel torn open with its flap hanging.
const threads=Array.from({length:9},(_,i)=>{
  const t=i/8,x=290+t*74,y=226-Math.sin(t*3.1)*14+(i%2?4:-2)
  return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l${(i%3-1)*6} ${10+(i%2)*6}"/>`
}).join('')
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs>
 <radialGradient id="bg" cx="50%" cy="36%" r="75%"><stop offset="0" stop-color="#1b6a58"/><stop offset=".6" stop-color="#0c3a32"/><stop offset="1" stop-color="#051a17"/></radialGradient>
 <radialGradient id="ball" cx="36%" cy="28%" r="85%"><stop offset="0" stop-color="#e6dcc3"/><stop offset=".55" stop-color="#c2b494"/><stop offset="1" stop-color="#6f634d"/></radialGradient>
 <radialGradient id="shade" cx="36%" cy="28%" r="85%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
 <clipPath id="round"><circle cx="256" cy="206" r="128"/></clipPath>
 <filter id="grime" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".014" numOctaves="4" seed="11"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .22  0 0 0 0 .13  0 0 0 2.4 -1.05"/></filter>
 <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .16  0 0 0 0 .12  0 0 0 0 .08  0 0 0 1.5 -.62"/></filter>
 <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter>
</defs>
<rect width="512" height="512" fill="url(#bg)"/>
<path d="M-20 430L532 300V352L-20 482Z" fill="#e8301f"/>
<path d="M-20 492L532 362V374L-20 504Z" fill="#ffcf32"/>
<ellipse cx="256" cy="346" rx="112" ry="15" fill="#000" opacity=".3"/>
<circle cx="256" cy="206" r="128" fill="url(#ball)"/>
<g clip-path="url(#round)">
 <g fill="#5b5247" opacity=".8" filter="url(#rough)"><polygon points="${poly(256,206,50,-90)}"/>${patches}</g>
 <rect x="128" y="78" width="256" height="256" filter="url(#grime)"/>
 <rect x="128" y="78" width="256" height="256" filter="url(#grain)"/>
 <g stroke="#2a2018" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none" filter="url(#rough)"><polygon points="${poly(256,206,50,-90)}"/>${seams}</g>
 <g stroke="#e9dfc8" stroke-width="2.2" stroke-linecap="round" opacity=".6"><path d="M196 150l22 9M214 137l9 13M176 232l19 4M236 300l17-7M318 150l-12 16"/></g>
 <!-- the torn panel: the dark inside of the ball, the flap of leather hanging off it, loose threads -->
 <path d="M270 262L292 222L336 214L366 244L360 290L318 310L282 296Z" fill="#150e09" filter="url(#rough)"/>
 <path d="M286 264L300 236L332 230L352 250L348 282L318 296L294 288Z" fill="#8a3520" filter="url(#rough)"/>
 <path d="M300 262L310 244L330 240L340 254L338 274L318 284L304 278Z" fill="#b5492b" opacity=".7"/>
 <path d="M270 262L282 296L318 310L300 338L262 330L246 292Z" fill="#00000055" transform="translate(4 5)"/>
 <path d="M270 262L282 296L318 310L300 338L262 330L246 292Z" fill="#d9ccab" stroke="#2a2018" stroke-width="3.5" stroke-linejoin="round"/>
 <path d="M282 296L318 310L300 338Z" fill="#9a8c6e"/>
 <g stroke="#efe6cf" stroke-width="2" stroke-linecap="round">${threads}</g>
 <circle cx="256" cy="206" r="128" fill="url(#shade)"/>
</g>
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
