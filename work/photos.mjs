import face from './assets/faces.jpg'
import street from './assets/facade.jpg'
import gate from './assets/endwall.jpg'
import tar from './assets/asphalt.jpg'
import bank from './assets/riverside.jpg'
export const photos={}
export const photosReady=Promise.all(Object.entries({face,street,gate,tar,bank}).map(async([id,url])=>{
  const image=new Image()
  image.src=url
  await image.decode()
  photos[id]=image
}))
