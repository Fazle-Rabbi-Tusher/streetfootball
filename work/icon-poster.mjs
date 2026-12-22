// Draws the home-screen icon (assets/app/icon-*.png) from a poster image the owner supplied: its own ball and grass, with its
// text and the tournament's badge taken out and the game's words put in. The poster itself is not kept in the repository. Usage: node icon-poster.mjs <poster.jpg> assets/app/icon
// (icon.mjs draws the earlier icon, which needs no image.)
import {chromium} from 'playwright-core'
import fs from 'node:fs'
const [,,src,out]=process.argv
const img='data:image/jpeg;base64,'+fs.readFileSync(src).toString('base64')
const font=fs.readFileSync('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2').toString('base64')
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
try{
  const page=await browser.newPage()
  // Find the ball: three points on its left edge and one on its top give the circle.
  const ball=await page.evaluate(async src=>{
    const im=new Image();im.src=src;await im.decode()
    const c=document.createElement('canvas');c.width=im.width;c.height=im.height
    const x=c.getContext('2d');x.drawImage(im,0,0)
    const d=x.getImageData(0,0,c.width,c.height).data,W=c.width
    const green=(X,Y)=>{const i=(Y*W+X)*4;return d[i+1]>d[i]+25&&d[i+1]>d[i+2]+25}
    // From inside the ball outward: the edge is where the grass begins.
    const edge=Y=>{for(let X=440;X>150;X--)if(green(X,Y)&&green(X-1,Y)&&green(X-2,Y)&&green(X-3,Y))return [X+1,Y]}
    const pts=[330,417,520].map(edge)
    let top=0;for(let Y=300;Y>120;Y--)if(green(455,Y)&&green(455,Y-1)&&green(455,Y-2)&&green(455,Y-3)){top=Y+1;break}
    return {pts,top}
  },img)
  const [[x1,y1],[x2,y2],[x3,y3]]=[ball.pts[0],ball.pts[2],[455,ball.top]]
  const D=2*(x1*(y2-y3)+x2*(y3-y1)+x3*(y1-y2))
  const cx=((x1*x1+y1*y1)*(y2-y3)+(x2*x2+y2*y2)*(y3-y1)+(x3*x3+y3*y3)*(y1-y2))/D
  const cy=((x1*x1+y1*y1)*(x3-x2)+(x2*x2+y2*y2)*(x1-x3)+(x3*x3+y3*y3)*(x2-x1))/D
  const r=Math.hypot(x1-cx,y1-cy)
  console.log('ball',cx.toFixed(1),cy.toFixed(1),r.toFixed(1),JSON.stringify(ball))
  // The crop, the disc behind the ball and the stripe, all in the poster's own pixels.
  const L=120,T=52,S=770,C=[589,551,204]
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${L} ${T} ${S} ${S}">
<defs>
 <image id="poster" href="${img}" width="941" height="1156"/>
 <svg id="tile" viewBox="14 142 186 216" width="186" height="216" preserveAspectRatio="none"><use href="#poster"/></svg>
 <pattern id="grass" width="370" height="430" patternUnits="userSpaceOnUse">
  <use href="#tile"/><use href="#tile" transform="translate(371 0) scale(-1 1)"/>
  <use href="#tile" transform="translate(0 431) scale(1 -1)"/><use href="#tile" transform="translate(371 431) scale(-1 -1)"/>
 </pattern>
 <clipPath id="ball"><circle cx="${cx}" cy="${cy}" r="${r-1}"/></clipPath>
 <clipPath id="disc"><circle cx="${C[0]}" cy="${C[1]}" r="${C[2]}"/></clipPath>
 <path id="arc" d="M${cx-(r+16)*Math.cos(.16)} ${cy+(r+16)*Math.sin(.16)}A${r+16} ${r+16} 0 0 1 ${cx-(r+16)*Math.sin(.42)} ${cy-(r+16)*Math.cos(.42)}"/>
</defs>
<rect x="0" y="0" width="941" height="1156" fill="url(#grass)"/>
<path id="band" d="M-200 1197L1197 -200L1377 -200L-200 1377Z" fill="#e9efe8"/>
<circle cx="${C[0]}" cy="${C[1]}" r="${C[2]}" fill="#0a2f30"/>
<path d="M-200 1197L1197 -200L1377 -200L-200 1377Z" fill="#2c55a6" clip-path="url(#disc)"/>
<use href="#poster" clip-path="url(#ball)"/>
<g font-family="Anton" fill="#f4f6f1" transform="translate(${L+36} ${T+112}) skewX(-9)"><text font-size="88" letter-spacing="1">GOLI FOOTBALL</text></g>
<text font-family="Georgia,serif" font-weight="700" font-size="39" letter-spacing="3" fill="#0d3312"><textPath href="#arc" startOffset="50%" text-anchor="middle">3 V 3  •  5 V 5</textPath></text>
<g font-family="Georgia,serif" font-weight="700" fill="#f4f6f1" text-anchor="middle" letter-spacing="3">
 <text font-size="32" transform="translate(668 652) rotate(-45)">PLAY ONLINE</text>
 <text font-size="26" transform="translate(700 684) rotate(-45)">WITH FRIENDS</text>
</g>
<g font-family="Georgia,serif" font-weight="700" fill="#16302c" text-anchor="middle" letter-spacing="3">
 <text font-size="26" transform="translate(800 296) rotate(-45)">BANGLADESH</text>
 <text font-size="26" transform="translate(348 748) rotate(-45)">FREE TO PLAY</text>
</g>
</svg>`
  for(const size of [512,192,180]){
    await page.setViewportSize({width:size,height:size})
    await page.setContent(`<style>@font-face{font-family:Anton;src:url(data:font/woff2;base64,${font})}html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`)
    await page.evaluate(()=>document.fonts.load('92px Anton'));await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:`${out}-${size}.png`,type:'png'})
  }
}finally{await browser.close()}
