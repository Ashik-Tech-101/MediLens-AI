// The card displays only the selected direct mention and its shared illustration.
const Viewer=(()=>{
 const names=['Lungs','Heart','Brain','Kidneys','Red blood cells','Liver','Long bone','Eye','Thyroid','Stomach','Pancreas','Intestines','Skin','Tooth','Uterus','Bladder','Artery','Virus','Bacteria','DNA','Cell','Joint','Breast tissue','Ear','Skeletal muscle','Spinal column']
 const card=document.getElementById('viewer'),img=document.getElementById('organ'),heading=document.getElementById('organTitle')
 function anatomy(hit){
   const key=(hit.raw||hit.name).toLowerCase().replace(/\s+/g,' ')
   const id=atlasMap.get(key)??atlasMap.get(hit.name.toLowerCase())??20
   return names[id]||'Cell'
 }
 const source=name=>'anatomy-'+name.toLowerCase().replaceAll(' ','-')+'.png'
 function select(hit){
   const direct=hit?.status==='Mention'
   const name=direct?anatomy(hit):'DNA'
   heading.textContent=direct?hit.name:''
   img.alt=direct?name+' illustration for the report term '+hit.name:'Decorative DNA illustration'
   card.classList.toggle('resting',!direct)
   const src=source(name)
   if(img.getAttribute('src')!==src){
     img.classList.remove('ready')
     img.src=src
   }
 }
 img.onload=()=>img.classList.add('ready')
 img.onerror=()=>img.classList.remove('ready')
 // Fine wave lines and sparse points add depth behind the transparent artwork.
 const svg=card.querySelector('svg')
 let lines=''
 for(let j=0;j<27;j++){
   lines+='<path d="M-30 '+(246+6*j)+' C133 '+(550-j*4)+' 335 '+(206+j*13)+' 643 '+(391-j*5)+'" />'
 }
 let seed=93
 const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 let dots=''
 for(let i=0;i<92;i++){
   const x=rnd()*600,y=rnd()*460
   if(y<80&&x<390)continue
   dots+='<circle cx="'+x+'" cy="'+y+'" r="'+(.5+rnd()**3*2.3)+'" opacity="'+(.12+rnd()*.52)+'"/>'
 }
 svg.innerHTML='<g fill="none" stroke="#89e5ff" stroke-width=".8" opacity=".23">'+lines+'</g><g fill="#d9faff">'+dots+'</g>'
 return {select,thumb:hit=>source(anatomy(hit))}
})()