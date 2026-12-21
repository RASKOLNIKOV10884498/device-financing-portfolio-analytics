function createExecutive({sum,by,rankHalf,pct,esc,planName,diff,SNAP,sourceRows,csvDownload}){
 const tabs=['Overview','Collections simulator','Credit analysis','Action plan']
 let tab=0,segment='plan',staff=2,hours=5,minutes=30,age=false
 const cash=v=>'GH₵'+(v/100).toLocaleString('en-US')
 const jump=(i,l)=>`<button class="dx-link" data-view="${i}">${l} →</button>`
 const card=(t,b,e='')=>`<section class="dx-card"><div class="dx-title"><h2>${t}</h2>${e}</div>${b}</section>`
 const tiles=items=>`<div class="dx-grid">${items.map(([l,v,n])=>`<div class="dx-card dx-kpi"><span>${l}</span><strong>${v}</strong><small>${n}</small></div>`).join('')}</div>`
 const bar=p=>`<div class="dx-bar"><i style="width:${p}%"></i></div>`
 function curve(r,k){
  const total=sum(r,'gross')
  if(!total)return '<p>No overdue orders in this selection.</p>'
  let acc=0
  const pts=[[42,181],...r.map((o,i)=>[42+434*(i+1)/r.length,181-164*(acc+=o.gross)/total])]
  const [x,y]=pts[k],path='M'+pts.join(' L')
  return `<svg class="dx-curve" viewBox="0 0 500 211" role="img" aria-label="${k} orders cover ${pct(sum(r.slice(0,k),'gross'),total)} of overdue value">
  <defs><linearGradient id="dxFill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#11af9a" stop-opacity=".38"/><stop offset="1" stop-color="#11af9a" stop-opacity=".02"/></linearGradient></defs>
  ${[0,25,50,75,100].map((p,i)=>`<path d="M42 ${181-i*41}h434" stroke="#e1e8ed"/><text x="33" y="${185-i*41}" text-anchor="end">${p}%</text>`).join('')}
  ${[...new Set([0,...[1,2,3,4,5].map(i=>Math.round(i*r.length/5))])].map(n=>`<text x="${42+434*n/r.length}" y="202" text-anchor="middle">${n}</text>`).join('')}
  <path d="${path} V181 H42Z" fill="url(#dxFill)"/><path d="M42 181L476 17" stroke="#9aabbe" stroke-dasharray="5 5"/>
  <path d="${path}" stroke="#008d7e" stroke-width="3" fill="none"/><path d="M${x} 181 V${y}" stroke="#0d3850" stroke-dasharray="4 3"/><circle cx="${x}" cy="${y}" r="5" fill="#10394f" stroke="white" stroke-width="2"/>
  <g transform="translate(${Math.max(43,Math.min(x-47,381))},${y<55?y+10:y-35})"><rect width="94" height="25" rx="6" fill="#12364c"/><text x="47" y="17" style="fill:white" text-anchor="middle">${k} orders</text></g></svg>
  <small>Orders reviewed · dashed line shows proportional coverage</small>`
 }
 function aging(rows){
  const buckets=[['1–7 days',7,'#12a996'],['8–14 days',14,'#517cc0'],['15–30 days',30,'#edaa51'],['31+ days',Infinity,'#ce5962']]
  const amounts=[0,0,0,0]
  for(const [,date,value,paid] of rows)if(!paid&&date<SNAP)amounts[buckets.findIndex(b=>diff(SNAP,date)<=b[1])]+=value
  const total=amounts.reduce((a,b)=>a+b,0)
  let end=0
  const stops=buckets.map((b,i)=>`${b[2]} ${end}% ${(end+=100*amounts[i]/(total||1))}%`)
  return `<div class="dx-ring" style="background:${total?`conic-gradient(${stops})`:'#eef2f4'}"><div><strong>${pct(amounts[2]+amounts[3],total)}</strong>15+ days</div></div>${buckets.map(([l,,c],i)=>`<div class="dx-line"><i style="background:${c}"></i>${l}<b>${cash(amounts[i])}</b></div>`).join('')}`
 }
 function summary(a,rows,s,h){
  return tiles([['Contract value',cash(s.credit),`${s.N} financing orders`],['Gross overdue',cash(s.gross),`${s.affected} orders · ${s.unpaid} installments`],['Marked paid',pct(s.mp,s.m),`${s.mp} of ${s.m} due through 9 Jun`],['Next 30 days',cash(sum(a,'up30')),'Scheduled and still unpaid']])+
  `<div class="dx-pair">${card('Overdue value by review volume',`<p>${h.k?`Reviewing <b>${h.k} of ${h.r.length}</b> orders covers <b>${pct(h.acc,h.total)}</b> of overdue value (${cash(h.acc)}).`:'No overdue installments match the filters.'}</p>${curve(h.r,h.k)}<div class="dx-foot"><button class="dx-btn" data-go="1" data-queue-go="half" ${h.k?'':'disabled'}>Review top ${h.k} orders ↗</button>${jump(1,'Simulate staffing')}</div>`)}
  ${card('Overdue aging',aging(rows),'<button class="dx-link" data-go="1">Collections ↗</button>')}</div>
  <div class="dx-pair">${card('Exposure by repayment plan',[...by(a,'plan')].map(([name,g])=>{const v=sum(g,'gross');return `<div class="dx-line">${esc(planName(name))}<b>${cash(v)} · ${pct(v,h.total)}</b></div>${bar(100*v/(h.total||1))}`}).join('')||'No orders selected.',jump(2,'Compare groups'))}
  ${card('Reconciliation priority',`<p>Check ${cash(s.alloc)} of reported allocations against receipts. The difference of ${cash(s.gross-s.alloc)} is unverified.</p>${jump(3,'See owners and targets')}`)}</div>`
 }
 function queue(h){
  const ranked=[...h.r]
  if(age)ranked.sort((a,b)=>b.oldest-a.oldest||b.gross-a.gross)
  const slots=Math.floor(staff*hours*60/minutes)
  return {ranked,slots,picked:ranked.slice(0,slots)}
 }
 function result(h){
  const {ranked,slots,picked}=queue(h),gross=sum(picked,'gross')
  const next=sum(ranked.slice(slots,slots+5),'gross')
  const alternate=age?h.r:[...h.r].sort((a,b)=>b.oldest-a.oldest||b.gross-a.gross)
  const other=alternate.slice(0,slots)
  return tiles([['Orders reviewed',picked.length,`${slots} slots · ${ranked.length-picked.length} left`],['Value covered',cash(gross),`${pct(gross,h.total)} of gross overdue`],['Allocations',cash(sum(picked,'alloc')),'Verify against receipts'],['Next five slots',cash(next),'Additional value covered']])+
  `<div class="dx-pair">${card('Coverage at this capacity',curve(ranked,picked.length)+`<p>At the same capacity, ${age?"value first":"oldest first"} covers <b>${cash(sum(other,"gross"))}</b> across ${other.length} orders, including ${other.filter(o=>o.oldest>=15).length} aged 15 days or more.</p>`,`<button class="dx-link" id="dx-export" ${picked.length?'':'disabled'}>Export queue ↓</button>`)}
  ${card('Selected orders',`<p>${picked.filter(o=>o.oldest>=15).length} have a payment at least 15 days overdue. Open an order for its full schedule.</p><div class="dx-list">${picked.map(o=>`<div class="dx-line"><button class="dx-link" data-order="${o.id}">${o.id}</button>${o.oldest}d<b>${cash(o.gross)}</b></div>`).join('')||'No orders to review.'}</div>`)}</div>`
 }
 function simulator(h){
  return card('Plan one review shift',`<div class="dx-controls">${[['staff','Reviewers',0,10,staff],['hours','Hours per reviewer',1,8,hours],['minutes','Minutes per order',5,60,minutes]].map(([key,l,min,max,v])=>`<label>${l} <output>${v}</output><input type="range" id="dx-${key}" min="${min}" max="${max}" value="${v}"></label>`).join('')}<label>Review first<select id="dx-priority"><option value="value">Highest value</option><option value="age" ${age?'selected':''}>Oldest overdue</option></select></label></div><p>Assumes all hours are available for review. Coverage measures scheduled value examined. Recoveries are unknown.</p>`,`<button class="dx-link" id="dx-reset">Reset</button>`)+`<div id="dx-results" aria-live="polite">${result(h)}</div>`
 }

 function profiles(a,rows){
  const schedules=by(sourceRows,r=>r[0]),visible=by(rows,r=>r[0])
  return a.map(o=>{
   const due=(visible.get(o.idx)||[]).filter(r=>r[6]<=4&&r[1]<SNAP)
   const burden=o.income>0?sum(schedules.get(o.idx).filter(r=>diff(r[1],o.start)<=30),r=>r[2])/o.income:null
   return {...o,plan:planName(o.plan),burden,dueCount:o.due,due,load:burden==null?'Unknown':burden<15?'Under 15%':burden<30?'15% to <30%':'30% and above'}
  })
 }
 function credit(a,rows){
  const orders=profiles(a,rows),matched=orders.filter(o=>o.due.length===4)
  const compare=(list,key)=>[...by(list,key)].map(([label,g])=>{
   const missed=g.filter(o=>o.due.slice(1).some(r=>!r[3])).length
   return `<div class="dx-line">${esc(label)}<b>${missed} / ${g.length} · ${pct(missed,g.length)}</b></div>${bar(100*missed/g.length)}`
  }).join('')||'<p>No complete four-payment histories in this window.</p>'
  const group=[...by(orders,segment)].map(([l,g])=>{
   const u=sum(g,'unpaid'),d=sum(g,'dueCount'),income=g.filter(o=>o.burden!=null)
   return `<tr><th>${esc(l)}</th><td>${g.length}</td><td>${u} / ${d}</td><td>${pct(u,d)}</td><td>${cash(sum(g,'gross'))}</td><td>${income.length?(sum(income,'burden')/income.length).toFixed(1)+'%':'—'}</td></tr>`
  }).join('')
  return card('Portfolio segments',`<div class="dx-scroll"><table><thead><tr><th>Group</th><th>Orders</th><th>Unpaid / due</th><th>Overdue rate</th><th>Gross overdue</th><th>Mean burden</th></tr></thead><tbody>${group||'<tr><td colspan="6">No orders match these filters.</td></tr>'}</tbody></table></div>
  <p>Burden divides the scheduled installments in the first 30 days after origination by assumed monthly income. It uses the full schedule, excluding upfront payments. Income frequency and other debts are unverified. Bands are illustrative.</p>`,
  `<select id="dx-segment" aria-label="Group by">${[['plan','Plan'],['device','Device'],['load','Payment burden'],['store','Store']].map(([k,l])=>`<option value="${k}" ${segment===k?'selected':''}>${l}</option>`).join('')}</select>`)+
  `<div class="dx-pair">${card('Later misses by first payment',compare(matched,o=>o.due[0][3]?'First paid':'First unpaid')+`<p>${matched.length} of ${a.length} orders have all first four installments due before 9 June in this window. Bars show the share with any unpaid installment in positions 2–4.</p>`)}
  ${card('Later misses by plan',compare(matched,'plan')+`<p>Same four positions, different elapsed time. Plan, product and payment behaviour are linked by the synthetic generator. Differences cannot establish causes.</p><button data-go="2" class="dx-link">Explore credit details ↗</button>`)}</div>`
 }
 function actions(a,rows,s,h){
  const {picked}=queue(h), missing=a.filter(o=>o.modelMissing).length
  const matched=profiles(a,rows).filter(o=>o.due.length===4)
  const tasks=[
   ['Finance','Before outreach',`${cash(s.alloc)} in allocations against ${cash(s.gross)} overdue.`,`Match receipts or document exceptions for 100% of selected orders before quoting balances.`,5],
   ['Collections','Next shift',`${picked.length} planned reviews cover ${cash(sum(picked,'gross'))} under current simulator settings.`,`Log review time and outcome for every case. Compare completed reviews with the planned count.`,1],
   ['Credit risk','Within two weeks',`${matched.filter(o=>o.due.slice(1).some(r=>!r[3])).length} of ${matched.length} eligible orders missed at least one of payments 2–4.`,`Compare reminder and control groups over four payments. Track missed payments and complaints before expanding.`,2],
   ['Operations','Within one week',`${missing} of ${a.length} orders lack a model identifier.`,`Resolve or document every missing model. Recheck the missing count before product comparisons.`,6]]
  return `<p>Proposed targets for a pilot using verified operational data. Outcomes are unmeasured.</p>`+tasks.map(([owner,time,baseline,target,page],i)=>card(`0${i+1}　${owner}`,`<p><b>${baseline}</b> ${target}</p><button class="dx-link" data-go="${page}">Inspect evidence ↗</button>`, `<small>${time}</small>`)).join('')
 }
 function render(a,rows,s){
  const h=rankHalf(a)
  return `<div id="dx"><div class="dx-tabs">${tabs.map((l,i)=>`<button data-view="${i}" aria-pressed="${i===tab}">${l}</button>`).join('')}</div>${[()=>summary(a,rows,s,h),()=>simulator(h),()=>credit(a,rows),()=>actions(a,rows,s,h)][tab]()}</div>`
 }
 function bind(a,rows,s){
  const root=document.querySelector('#content'),h=rankHalf(a)
  const refresh=()=>{root.innerHTML=render(a,rows,s);bind(a,rows,s)}
  const dx=root.querySelector('#dx')
  dx.onclick=e=>{
   const b=e.target
   if(b.dataset.view!==undefined){tab=+b.dataset.view;refresh();root.querySelector('[aria-pressed=true]').focus()}
   if(b.id==='dx-reset'){staff=2;hours=5;minutes=30;age=false;refresh()}
   if(b.id==='dx-export')csvDownload('review-queue',['Rank','Order','Gross GHS','Allocated GHS','Oldest days','Strategy'],queue(h).picked.map((o,i)=>[i+1,o.id,o.gross/100,o.alloc/100,o.oldest,age?'Oldest':'Value']))
  }
  dx.oninput=e=>{
   const b=e.target
   if(b.id==='dx-segment'){segment=b.value;refresh();root.querySelector('#dx-segment').focus();return}
   if(tab!==1)return
   if(b.type==='range')b.previousElementSibling.value=b.value
   staff=+dx.querySelector('#dx-staff').value
   hours=+dx.querySelector('#dx-hours').value
   minutes=+dx.querySelector('#dx-minutes').value
   age=dx.querySelector('#dx-priority').value==='age'
   dx.querySelector('#dx-results').innerHTML=result(h)
  }
 }
 return {render,bind}
}
