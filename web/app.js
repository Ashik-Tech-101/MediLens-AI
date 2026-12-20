const $=id=>document.getElementById(id),icon=s=>'<svg aria-hidden="true"><use href="icons.svg#'+s+'"/></svg>'
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
document.querySelectorAll('[data-i]').forEach(n=>n.outerHTML=icon(n.dataset.i))
const samples=[
 'Pneumonia in the right lower lobe.\nSmall right pleural effusion. Mild cardiomegaly.\nNo evidence of pneumothorax.',
 'Type 2 diabetes. Hypertension. HbA1c: 6.8%. Fasting glucose: 119 mg/dL. LDL: 90 mg/dL.',
 'Migraine. History of epilepsy. No stroke.',
 'Chronic kidney disease. Creatinine: 1.4 mg/dL. Possible anemia. Hemoglobin: 11.5 g/dL.',
 'Anemia due to iron deficiency. Hemoglobin: 10.8 g/dL. Ferritin: 12 ng/mL.',
 'Malaria. Anemia. Hemoglobin: 10.8 g/dL.'
]
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
const nice=s=>new Date(s+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
let chosen=-1
let records=[],current=null,version=0,tab=0,source='',batch=[],index=-1,progressTimer,persist=false,worker,reading=false
try{const data=localStorage.getItem('medilens.v1');if(data){records=JSON.parse(data);persist=true}}catch{}
function storeRecords(){
 try{if(persist)localStorage.setItem('medilens.v1',JSON.stringify(records));else localStorage.removeItem('medilens.v1');return true}
 catch{toast('Browser storage unavailable or full. Changes are only in this tab.');return false}
}
function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(progressTimer);progressTimer=setTimeout(()=>$('toast').hidden=true,3400)}
const dialog=document.querySelector('dialog')
function modal(title,html){$('dt').textContent=title;$('db').innerHTML=html;dialog.showModal()}
$('close').onclick=()=>dialog.close()
function page(name){
 document.querySelectorAll('main>section').forEach(n=>n.hidden=n.id!==name)
 document.querySelectorAll('nav button').forEach(n=>{n.classList.toggle('on',n.dataset.page===name);if(n.dataset.page===name)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current')})
 if(name==='tracker')tracker()
 if(name==='reports')library()
 window.scrollTo(0,0)
}
document.querySelectorAll('[data-page]').forEach(n=>n.onclick=()=>page(n.dataset.page))
$('profile').onclick=()=>page('about')
$('help').onclick=$('method').onclick=()=>modal('How MEDILENS works',
 '<p>Use de-identified English documents for one person at a time. Images must contain printed report text. This app does not interpret X-rays, MRIs or photos of symptoms.</p><p>Check OCR, units, dates and spelling before you analyze. Review each uploaded file separately, then add it to the tracker. Use Reports to remove entries or enable browser storage.</p><p>The expanded matcher indexes names and synonyms from 12,461 <a class="link" target="_blank" rel="noreferrer" href="https://www.disease-ontology.org/">Disease Ontology</a> entries plus common terms. It is rule-based and has not been clinically validated. Context, cause phrases, abbreviations and measurements can be missed or misread.</p><p>The original chest rules scored 0.682 macro F1 on 1,000 included reports. This score applies only to those 11 categories. A missed match cannot rule out a condition. The 26 transparent 2D illustrations use light and shadow to show depth. These educational images are shared across conditions. Unmapped terms show a general cell. The blue panel shows the first direct mention. Select another direct mention in Conditions to switch the illustration. A DNA image without a title means no direct mention is selected. Use PDF settings beside the sample menu to force OCR on every page.</p>')
function download(name,text,type='text/plain'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function clearResult(){
 version++;current=null;$('save').disabled=$('export').disabled=true;$('run').disabled=reading||!$('text').value.trim()
 $('tabs').replaceChildren();$('rows').innerHTML='<p class="empty">Analyze the report to see mentions, measurements and source text.</p>'
 chosen=-1;Viewer.select(null)
}
function assign(text,label,date=''){
 $('text').value=text;$('date').value=date;source=label;$('source').textContent=label;$('progress').textContent='';clearResult()
}
function endBatch(){index=-1;batch=[];$('queue').hidden=true}
$('clear').onclick=()=>{endBatch();assign('','Text',today());$('text').focus()}
$('text').oninput=()=>{if(index>=0)batch[index].text=$('text').value;else if(source==='Sample')$('source').textContent=source='Text';clearResult()}
$('date').onchange=()=>{if(index>=0)batch[index].date=$('date').value;clearResult()}
$('sample').onchange=e=>{if(e.target.selectedIndex){endBatch();assign(samples[e.target.selectedIndex-1],'Sample',today());e.target.selectedIndex=0;analyze()}}
async function request(report,date,label){
 const res=await fetch('/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({report})})
 if(!res.ok)throw Error('Check the report text and try again.')
 const data=await res.json()
 return {...data,report,date,source:label,id:crypto.randomUUID()}
}
function mentions(r){return [...new Set(r.hits.filter(h=>h.status==='Mention').map(h=>h.name))]}
async function analyze(){
 if(!$('date').value||!$('date').checkValidity())return $('date').reportValidity()
 const report=$('text').value
 if(!report.trim())return
 clearResult();const id=version
 $('run').disabled=true;$('rows').textContent='Checking report…'
 try{
 const r=await request(report,$('date').value,source)
 if(id===version){openResult(r);if(innerWidth<851)showCard()}
 }catch{if(id===version)$('rows').textContent='Could not analyze. Check the text and local server.'}
 finally{if(id===version)$('run').disabled=false}
}
$('run').onclick=analyze
function openResult(r){
 current=r;tab=0;$('export').disabled=false
 savedState();chosen=r.hits.findIndex(h=>h.status==='Mention');Viewer.select(r.hits[chosen]);render()
}
function savedState(){
 const already=current&&records.some(r=>r.date===current.date&&r.report===current.report)
 $('save').disabled=!current||already
 $('save').innerHTML=already?icon('check')+'Tracked':icon('plus')+'Add to tracker'
}
$('save').onclick=()=>{
 if(!current||records.some(r=>r.date===current.date&&r.report===current.report))return
 records.push(current);const stored=storeRecords();savedState()
 if(stored)toast('Added to tracker · '+nice(current.date))
}
function exportOne(r){
 download('MEDILENS-'+r.date+'.txt',['MEDILENS AI | '+r.date+' | '+r.source,'Research only. Review mentions against the original report.','',r.report,'','Text matches',...r.hits.map(h=>h.name+' ['+h.status+'] — '+h.quote),'','Measurements',...r.values.map(v=>v.source),'','Causal wording (unverified)',...r.causes,'','Original chest rule matches',...Object.keys(r.labels).filter(k=>r.labels[k])].join('\n'))
}
$('export').onclick=()=>exportOne(current)
function showCard(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 $('viewer').scrollIntoView({block:'center',behavior:reduced?'instant':'smooth'})
}
const settings=document.querySelector('.options')
document.addEventListener('click',e=>{if(!settings.contains(e.target))settings.open=false})
document.addEventListener('keydown',e=>{if(e.key==='Escape')settings.open=false})
function render(){
 const r=current,counts=[r.hits.length,r.values.length,r.causes.length,Object.values(r.labels).filter(Boolean).length]
 $('tabs').innerHTML=['Conditions','Measurements','Cause wording','Chest rules'].map((s,i)=>'<button aria-pressed="'+(i===tab)+'" class="'+(i===tab?'on':'')+'">'+icon(['stethoscope','flask-conical','workflow','scan-heart'][i])+s+'<span>'+counts[i]+'</span></button>').join('')
 Array.from($('tabs').children).forEach((b,i)=>b.onclick=()=>{tab=i;render()})
 let html=''
 if(tab===0){
 html=r.hits.map((h,i)=>{
 const active=h.status==='Mention'
 const tag=active?'button':'div'
 const attr=active?' data-hit="'+i+'" aria-pressed="'+(chosen===i)+'" title="Show illustration"':''
 const badge={Mention:'red',Negated:'green',Uncertain:'amber'}[h.status]||''
 return '<'+tag+attr+' class="finding'+(chosen===i?' selected':'')+'"><span class="mini"><img loading="lazy" alt="" src="'+Viewer.thumb(h)+'"></span><span class="quote"><strong>'+esc(h.name)+'</strong><span>'+esc(h.quote)+'</span></span><span class="badge '+badge+'">'+esc(h.status)+'</span><span class="pointer">'+(active?icon(chosen===i?'circle-check':'chevron-right'):'')+'</span></'+tag+'>'
 }).join('')
 }else if(tab===1)html=r.values.map(v=>'<div class="row"><div><h3>'+esc(v.label)+'</h3><p>'+esc(v.source)+'</p></div><strong>'+v.value+' '+esc(v.unit)+'</strong></div>').join('')
 else if(tab===2)html=r.causes.map(s=>'<div class="row"><div><h3>Source wording</h3><p>'+esc(s)+'</p></div></div>').join('')+'<p class="note">Causal phrases may be uncertain or negated. No cause is inferred or verified.</p>'
 else html='<p class="note">Original chest X-ray rules only. Keyword matching can misread negation and uncertain findings.</p>'+Object.entries(r.labels).map(([k,v])=>'<div class="row"><div><h3>'+esc(k)+'</h3><p>'+esc(r.evidence[k].join(' '))+'</p></div><span class="badge '+(v?'red':'')+'">'+(v?'Matched':'Unmatched')+'</span>'+'</div>').join('')
 $('rows').innerHTML=(!counts[tab]&&tab!==3?'<p class="empty">'+['No indexed terms found.','No supported measurements with units found.','No explicit cause wording found.'][tab]+'</p>':'')+html
 $('rows').querySelectorAll('[data-hit]').forEach(b=>b.onclick=()=>{
   chosen=Number(b.dataset.hit)
   Viewer.select(r.hits[chosen])
   $('rows').querySelectorAll('[data-hit]').forEach(node=>{
     node.setAttribute('aria-pressed',String(node===b))
     node.classList.toggle('selected',node===b)
     node.querySelector('.pointer').innerHTML=icon(node===b?'circle-check':'chevron-right')
   })
   showCard()
 })
}
async function ocr(image){
 worker??=await Tesseract.createWorker('eng',1,{workerPath:location.origin+'/worker.min.js',workerBlobURL:false,corePath:location.origin+'/tesseract-core-lstm.wasm.js',langPath:location.origin,cacheMethod:'none'})
 return (await worker.recognize(image)).data.text
}
async function extractFile(f){
 if(f.size>20000000)throw Error('Over 20 MB')
 if(/\.txt$/i.test(f.name))return f.text()
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 if(/\.pdf$/i.test(f.name)){
 const pdf=await import('./pdf.min.mjs');pdf.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs'
 const doc=await pdf.getDocument({data:await f.arrayBuffer(),isEvalSupported:false,useSystemFonts:true}).promise
 try{
 if(doc.numPages>20)throw Error('Split PDFs over 20 pages')
 let text=''
 for(let n=1;n<=doc.numPages;n++){
 const p=await doc.getPage(n),content=await p.getTextContent()
 let t=content.items.map(w=>(w.str||'')+(w.hasEOL?'\n':' ')).join('')
 if(!t.trim()||$('force').checked){
 const v=p.getViewport({scale:1}),view=p.getViewport({scale:Math.min(3,2600/Math.max(v.width,v.height))})
 canvas.width=view.width;canvas.height=view.height
 await p.render({canvasContext:ctx,viewport:view}).promise;t=await ocr(canvas)
 }
 text+=t+'\n';p.cleanup()
 }
 return text
 }finally{await doc.destroy()}
 }
 if(!/\.(jpe?g|png|webp)$/i.test(f.name))throw Error('Unsupported format')
 const image=await createImageBitmap(f),scale=Math.min(2,3000/Math.max(image.width,image.height))
 canvas.width=image.width*scale;canvas.height=image.height*scale;ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close()
 return ocr(canvas)
}
function pick(i){
 index=i;const f=batch[i];assign(f.text,f.label,f.date)
 $('progress').textContent='Verify text, units and report date before analysis.'
 $('queue').hidden=batch.length<2
 $('queue').innerHTML='<select aria-label="Choose uploaded report">'+batch.map((v,j)=>'<option value="'+j+'">'+(j+1)+' / '+batch.length+' · '+esc(v.name)+'</option>').join('')+'</select>'
 $('queue').firstChild.value=i;$('queue').firstChild.onchange=e=>pick(+e.target.value)
}
async function ingest(files){
 if(reading||!files.length)return
 if(files.length>12)return toast('Choose up to 12 files at once.')
 reading=true;version++
 const controls=['force','upload','text','date','clear','sample','run','save']
 controls.forEach(id=>$(id).disabled=true);$('queue').hidden=true
 let valid=[],errors=[]
 for(const f of files){
 $('progress').textContent='Reading '+f.name+' locally…'
 try{
 const text=(await extractFile(f)).trim()
 if(!text||text.includes('\0')||text.length>60000)throw Error('No readable text or over 60,000 characters')
 const date=text.match(/\b(?:19|20)\d\d-\d\d-\d\d\b/)?.[0]||''
 valid.push({text,name:f.name,label:/\.pdf$/i.test(f.name)?'PDF':/\.txt$/i.test(f.name)?'TXT':'Image OCR',date})
 }catch(e){errors.push(f.name+' — '+e.message)}
 }
 if(worker){worker.terminate();worker=null}
 controls.forEach(id=>$(id).disabled=false);reading=false;$('progress').textContent=''
 if(valid.length){batch=valid;pick(0)}else{if(index>=0)pick(index);savedState();$('run').disabled=!$('text').value.trim()}
 if(errors.length)modal('Files needing attention','<p>'+errors.map(esc).join('<br>')+'</p><p>Try an unencrypted document, clearer scan or pasted text.</p>')
}
$('upload').onclick=()=>$('files').click()
$('files').onchange=e=>{ingest(Array.from(e.target.files));e.target.value=''}
$('upload').ondragover=e=>{e.preventDefault();$('upload').classList.add('drag')}
$('upload').ondragleave=()=>$('upload').classList.remove('drag')
$('upload').ondrop=e=>{e.preventDefault();$('upload').classList.remove('drag');ingest(Array.from(e.dataTransfer.files))}
page('analyzer');assign(samples[0],'Sample',today());analyze()

