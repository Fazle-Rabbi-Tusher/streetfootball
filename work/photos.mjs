// Every pitch and player is modelled now. The one photograph left is the grain of the tarmac.
import tar from './assets/asphalt.jpg'
export const photos={}
export const photosReady=Promise.all(Object.entries({tar}).map(async([id,url])=>{
  const image=new Image()
  image.src=url
  await image.decode()
  photos[id]=image
}))
