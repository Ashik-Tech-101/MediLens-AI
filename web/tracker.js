const sorted=arr=>[...arr].sort((a,b)=>a.date.localeCompare(b.date))
const unique=a=>[...new Set(a)]
const options=a=>a.map(v=>'<option>'+esc(v)+'</option>').join('')
const metricKey=v=>v.label+' · '+v.unit
let demo=[],tracking=[],active=[],angle=.36
async function loadDemo(){
 if(!demo.length)demo=await Promise.all([7.9,7.6,7.8,7.2,6.8,6.9].map((v,i)=>request('Type 2 diabetes. '+(i!==3?'Hypertension. ':'')+(i===2||i===3?'Anemia. ':'')+(i>3?'No edema. ':'')+'HbA1c: '+v+'%. LDL: '+[128,118,122,113,112,108][i]+' mg/dL. Hemoglobin: '+[13,12,11,11.5,12.1,12.5][i]+' g/dL.','2025-0'+(i+1)+'-12','Demo')))
 return demo
}
async function tracker(demoMode=false){
 const box=$('tracker')
 box.innerHTML='<div class="pagehead"><div><h1>Health tracker</h1></div><div class="flex"><button class="secondary" id="demo">'+(demoMode?'My reports':'Explore demo')+'</button><button class="primary" id="trackAdd">' +icon('plus')+'Add report</button></div></div><div id="trackBody"></div>'
 $('trackAdd').onclick=()=>page('analyzer')
 $('demo').onclick=()=>tracker(!demoMode)
 const body=$('trackBody')
 if(demoMode)body.innerHTML='<p>Loading synthetic reports…</p>'
 try{
 const set=demoMode?await loadDemo():records
 if(body!==$('trackBody'))return
 tracking=sorted(set)
 }catch{body.innerHTML='<p>Could not load the demo. Check the local server.</p>';return}
 if(!tracking.length){
 body.innerHTML='<article class="empty welcome"><b>'+icon('chart-no-axes-combined')+'</b><h2>Start a report timeline</h2><p class="note">Review a dated report in Analyzer and select Add to tracker. Keep reports for one person together.</p><br><button id="startDemo" class="primary" style="margin:auto">Explore six sample reports →</button></article>'; $('startDemo').onclick=()=>tracker(true);return
 }
 const conditions=unique(tracking.flatMap(r=>r.hits.map(h=>h.name))).sort()
 body.innerHTML=(demoMode?'<p class="badge amber" style="margin-bottom:15px">Synthetic demo · Separate from your reports</p>':'')+
 '<div id="stats" class="stats"></div><article class="tools"><label>Condition<select id="condition"><option value="">All conditions</option>'+options(conditions)+'</select></label><label>From<input type="date" id="from"></label><label>Through<input type="date" id="to"></label><button id="restore" class="secondary">Reset</button></article>'+
 '<div class="two block"><article class="chartdark"><div class="title"><h2>'+icon('chart-column')+'Mentions by report</h2><button id="rotateChart" title="Reset rotation" aria-label="Reset rotation">'+icon('rotate-ccw')+'</button></div><p class="note">Drag to rotate · Select a column to open its report</p><canvas class="chart" id="bars" aria-label="Number of distinct condition mentions in each report"></canvas><p id="barText"></p></article>'+
 '<article><div class="title"><h2>'+icon('chart-line')+'Lab trends</h2><select aria-label="Measurement" id="lab"></select></div><canvas class="chart" id="line" aria-label="Lab measurement by date"></canvas><p id="labText"></p></article></div>'+
 '<article class="block"><h2>'+icon('layers')+'Condition history</h2><p class="note">Select a label to read its report. A dash means no indexed mention in that report.</p><div class="scroll" id="matrix"></div></article>'+
 '<article class="block"><div class="title"><h2>'+icon('history')+'Report timeline</h2><button id="csv" class="secondary">'+icon('download')+'CSV</button></div><p class="note">Counts include distinct direct mentions only. Missing mentions do not indicate recovery. Select two dates to compare reports.</p><div class="tools block"><select id="first" aria-label="First report"></select><select id="second" aria-label="Second report"></select><button id="compare" class="primary">' +icon('arrow-right')+'Compare</button></div><div class="scroll" id="timeline"></div></article>'
 ;['from','to','condition'].forEach(id=>$(id).onchange=filter)
 $('restore').onclick=()=>{$('from').value=$('to').value=$('condition').value='';filter()}
 $('lab').onchange=plotLine
 $('rotateChart').onclick=()=>{angle=.36;plotBars()}
 $('compare').onclick=compare
 $('csv').onclick=csv
 let down
 $('bars').onpointerdown=e=>{down=[e.clientX,angle];$('bars').setPointerCapture(e.pointerId)}
 $('bars').onpointermove=e=>{if(down){angle=Math.max(-.92,Math.min(.92,down[1]+(e.clientX-down[0])*.008));plotBars()}else hover('bars',e)}
 $('bars').onpointerup=e=>{if(down&&Math.abs(e.clientX-down[0])<5)hover('bars',e,true);down=null}
 $('bars').onpointercancel=()=>down=null
 $('line').onpointermove=e=>hover('line',e)
 $('line').onclick=e=>hover('line',e,true)
 filter()
}
function filter(){
 const key=$('condition').value
 active=tracking.filter(r=>(!$('from').value||r.date>=$('from').value)&&(!$('to').value||r.date<=$('to').value)&&(!key||r.hits.some(h=>h.name===key)))
 const names=key?[key]:unique(active.flatMap(r=>r.hits.map(h=>h.name))).sort()
 const grid=active.map(r=>{const map=new Map();for(const h of r.hits){if(!map.has(h.name))map.set(h.name,new Set());map.get(h.name).add(h.status)}return map})
 $('matrix').innerHTML=!active.length||!names.length?'<p class="empty">No indexed mentions for this selection.</p>':'<table><thead><tr><th>Condition</th>'+active.map(r=>'<th>'+nice(r.date)+'</th>').join('')+'</tr></thead><tbody>'+names.map(name=>'<tr><th>'+esc(name)+'</th>'+grid.map((map,i)=>'<td>'+(map.has(name)?[...map.get(name)].map(s=>'<button data-r="'+i+'" class="badge '+({Mention:'red',Negated:'green',Uncertain:'amber'}[s]||'')+'">'+esc(s)+'</button>').join(''):'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
 $('matrix').onclick=e=>{if(e.target.dataset.r)preview(active[+e.target.dataset.r])}
 const metrics=unique(active.flatMap(r=>r.values.map(metricKey)))
 const stats=[['files',active.length,'Reports'],['activity',unique(active.flatMap(mentions)).length,'Distinct mentions'],['flask-conical',metrics.length,'Lab series']]
 $('stats').innerHTML=stats.map(([i,n,label])=>'<article class="metric"><b>'+icon(i)+'</b><strong>'+n+'</strong><p>'+label+'</p></article>').join('')
 const prior=$('lab').value
 $('lab').innerHTML=options(metrics);$('lab').hidden=!metrics.length
 if(metrics.includes(prior))$('lab').value=prior
 $('timeline').innerHTML='<table><thead><tr><th>Date</th><th>Source</th><th>Direct mentions</th><th>Lab values</th><th>View</th></tr></thead><tbody>'+active.map((r,i)=>'<tr><td>'+nice(r.date)+'</td><td>'+esc(r.source)+'</td><td>'+esc(mentions(r).join(', ')||'—')+'</td><td>'+r.values.length+'</td><td><button class="link" data-view="'+i+'">Open →</button></td></tr>').join('')+'</tbody></table>'
 $('timeline').querySelectorAll('button').forEach(b=>b.onclick=()=>preview(active[+b.dataset.view]))
 const opts=options(active.map((r,i)=>nice(r.date)+' · '+(i+1)))
 $('first').innerHTML=$('second').innerHTML=opts;$('second').selectedIndex=active.length-1
 $('compare').disabled=active.length<2;$('csv').disabled=!active.length
 plotBars();plotLine()
}
function compare(){
 const a=active[$('first').selectedIndex],b=active[$('second').selectedIndex]
 if(a===b)return toast('Select two different reports.')
 const x=mentions(a),y=mentions(b)
 const group=(label,arr)=>'<p><strong>'+label+'</strong><br>'+esc(arr.join(', ')||'—')+'</p>'
 const values=unique([...a.values,...b.values].map(metricKey))
 const read=(r,k)=>r.values.filter(v=>metricKey(v)===k).map(v=>v.value).join(', ')||'—'
 modal('Report comparison','<p>'+nice(a.date)+' → '+nice(b.date)+'</p>'+group('Only in the first report',x.filter(k=>!y.includes(k)))+group('In both reports',x.filter(k=>y.includes(k)))+group('Only in the second report',y.filter(k=>!x.includes(k)))+values.map(k=>'<p>'+esc(k)+' &nbsp; '+read(a,k)+' → '+read(b,k)+'</p>').join('')+'<p class="note">Differences describe report contents, not changes in disease severity.</p>')
}
function csv(){
 const rows=[['Date','Source','Direct mentions','Measurement','Value','Unit']]
 for(let r of active)for(let v of r.values.length?r.values:[{}])rows.push([r.date,r.source,mentions(r).join(' | '),v.label,v.value,v.unit])
 download('MEDILENS-timeline.csv',rows.map(row=>row.map(s=>'"'+String(s??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv')
}
function preview(r){
 modal(nice(r.date)+' · '+r.source,'<p class="report">'+esc(r.report)+'</p><p>Direct mentions: '+esc(mentions(r).join(', ')||'None')+'</p><button id="exportOne" class="secondary">Export report</button>')
 $('exportOne').onclick=()=>exportOne(r)
}
function chart(id){
 const canvas=$(id),w=canvas.clientWidth,h=canvas.clientHeight,c=canvas.getContext('2d'),d=devicePixelRatio
 canvas.width=w*d;canvas.height=h*d;c.scale(d,d);c.textAlign='center';c.font='12px Manrope, Arial';canvas.points=[]
 return {canvas,w,h,c}
}
function hover(id,e,open=false){
 const el=$(id),x=e.clientX-el.getBoundingClientRect().left,y=e.clientY-el.getBoundingClientRect().top
 const distance=p=>Math.hypot(x-p.x,(y-p.y)*(id==='bars'?.14:1))
 const point=el.points.reduce((nearest,p)=>!nearest||distance(nearest)>distance(p)?p:nearest,null)
 if(!point)return
 $(id==='bars'?'barText':'labText').textContent=point.text
 if(open)preview(point.r)
}
function plotBars(){
 const {canvas,c,w,h}=chart('bars')
 $('barText').textContent=active.length?'All direct mentions in selected reports · not severity':'No matching reports'
 if(!active.length)return
 const counts=active.map(r=>mentions(r).length),max=Math.max(...counts,1),step=(w-72)/active.length
 const project=(x,y,z)=>[w/2+(x*Math.cos(angle)-z*Math.sin(angle))*(1+z*.001),h-54-y+.14*(x*Math.sin(angle)+z*Math.cos(angle))]
 const shape=(coords,fill)=>{c.beginPath();coords.forEach(v=>c.lineTo(...project(...v)));c.closePath();c.fillStyle=fill;c.fill()}
 const a=(w-60)/2
 shape([[-a,0,-48],[a,0,-48],[a,0,48],[-a,0,48]],'#4788db27')
 c.strokeStyle='#79caff40'
 for(let i=0;i<9;i++){
 c.beginPath();c.moveTo(...project(-a,0,i*12-48));c.lineTo(...project(a,0,i*12-48));c.stroke()
 }
 const order=active.map((r,i)=>i);if(angle<0)order.reverse()
 for(const i of order){
 const r=active[i],x=step*(i-(active.length-1)/2),d=Math.min(23,step*.31),t=Math.max(2,counts[i]/max*(h-122)),sign=angle>0?1:-1
 const g=c.createLinearGradient(0,h-54-t,0,h-54);g.addColorStop(0,'#36e5f6');g.addColorStop(1,'#214cff')
 shape([[x-d,0,d],[x+d,0,d],[x+d,t,d],[x-d,t,d]],g)
 const side=x+d*sign
 shape([[side,0,d],[side,0,-d],[side,t,-d],[side,t,d]],'#1960c7')
 shape([[x-d,t,d],[x+d,t,d],[x+d,t,-d],[x-d,t,-d]],'#89f5ff')
 const [X,Y]=project(x,t,0)
 c.fillStyle='#e0faff'
 if(step>23)c.fillText(counts[i],X,Y-14)
 if(i%Math.max(1,Math.ceil(56/(step*Math.cos(angle))))===0)c.fillText(nice(r.date).slice(0,6),...project(x,-21,24))
 canvas.points.push({x:X,y:Y+t/2,r,text:nice(r.date)+' · '+counts[i]+' distinct mentions'})
 }
}
function plotLine(){
 const {canvas,c,w,h}=chart('line'),key=$('lab').value
 const list=active.flatMap(r=>r.values.filter(v=>metricKey(v)===key).map(v=>({r,value:v.value,time:Date.parse(r.date)})))
 if(!list.length){$('labText').textContent='No comparable values with recognized units.';return}
 const nums=list.map(n=>n.value),lo=Math.min(...nums),hi=Math.max(...nums),pad=(hi-lo||Math.abs(lo)||1)*.18,min=lo-pad,max=hi+pad
 const start=list[0].time,end=list.at(-1).time
 const points=list.map(({r,value,time})=>({x:60+(w-92)*(end===start?.5:(time-start)/(end-start)),y:h-40-(h-70)*(value-min)/(max-min),r,text:nice(r.date)+' · '+value+' '+key.split(' · ')[1]}))
 canvas.points=points
 for(let i=0;i<=4;i++){
 const y=30+i*(h-70)/4;c.fillStyle='#607799';c.fillText(+(max-(max-min)*i/4).toPrecision(3),25,y+4)
 c.strokeStyle='#e4ecf7';c.beginPath();c.moveTo(54,y);c.lineTo(w-19,y);c.stroke()
 }
 const g=c.createLinearGradient(0,23,0,h-35);g.addColorStop(0,'#2378ff48');g.addColorStop(1,'#2378ff02')
 c.beginPath();points.forEach(p=>c.lineTo(p.x,p.y));c.strokeStyle='#2264ef';c.lineWidth=2.8;c.stroke()
 c.lineTo(points.at(-1).x,h-40);c.lineTo(points[0].x,h-40);c.fillStyle=g;c.fill()
 let label=-50
 points.forEach((p,i)=>{
 c.beginPath();c.arc(p.x,p.y,5,0,Math.PI*2);c.fillStyle='#006bea';c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke()
 c.fillStyle='#355578'
 if(p.x-label>52){c.fillText(nice(p.r.date).slice(0,6),p.x,h-14);c.fillText(nums[i],p.x,p.y-13);label=p.x}
 })
 $('labText').textContent='Latest · '+points.at(-1).text
}
window.addEventListener('resize',()=>{if(!$('tracker').hidden&&$('bars')){plotBars();plotLine()}})
function library(){
 $('reports').innerHTML='<div class="pagehead"><div><h1>My reports</h1></div><button id="new" class="primary">' +icon('scan-line')+'Analyze report</button></div><article><div class="tools"><input id="search" type="search" placeholder="Search conditions, text or date" aria-label="Search reports"><button id="persist" class="secondary">'+icon('database')+(persist?'Browser storage on':'Tab only')+'</button><button class="danger" id="removeAll">' +icon('trash-2')+'Clear all</button></div><p class="note">'+(persist?'Reports persist in this browser on this local address. They are unencrypted.':'Tracker entries clear on refresh unless you enable browser storage.')+' Use de-identified text for one person only.</p><div id="entries"></div></article>'
 $('new').onclick=()=>page('analyzer')
 $('persist').onclick=()=>{
 if(!confirm(persist?'Remove the saved browser copy? The current tab keeps the reports.':'Store de-identified reports as unencrypted text in this browser? Anyone with access to this browser profile could read them.'))return
 persist=!persist;if(!storeRecords())persist=!persist;library()
 }
 $('removeAll').onclick=()=>{if(confirm('Delete all tracked reports from this tab and its browser storage?')){records=[];storeRecords();savedState();library()}}
 $('search').oninput=entries;entries()
}
function entries(){
 const list=sorted(records).reverse().filter(r=>(r.report+' '+r.date+' '+mentions(r).join(' ')).toLowerCase().includes($('search').value.toLowerCase()))
 $('entries').innerHTML=list.map((r,i)=>'<div class="row"><b>'+icon('file-text')+'</b><div><h3>'+nice(r.date)+' · '+esc(r.source)+'</h3><p>'+esc(mentions(r).join(', ')||'No direct mentions')+' · '+r.values.length+' measurements</p></div><button data-index="'+i+'">Review</button><button aria-label="Delete report" data-delete="'+i+'">'+icon('trash-2')+'</button></div>').join('')||'<div class="empty welcome"><b>'+icon('folder-open')+'</b><h2>No matching reports</h2><p>Save a report from the analyzer or try a different search.</p><button class="link" id="libraryStart">Open analyzer →</button></div>'
 if($('libraryStart'))$('libraryStart').onclick=()=>page('analyzer')
 $('entries').querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>{
 const r=list[+b.dataset.index];endBatch();assign(r.report,r.source,r.date);openResult(r);page('analyzer')
 })
 $('entries').querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{
 if(confirm('Delete this tracker entry?')){records=records.filter(r=>r!==list[+b.dataset.delete]);storeRecords();savedState();entries()}
 })
}
