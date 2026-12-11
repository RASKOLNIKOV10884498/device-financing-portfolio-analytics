/* Synthetic portfolio reference module. All data are embedded; no network calls. */
(function (global) {
  'use strict';
  const COLORS = {blue:'#2879b5',teal:'#16877b',violet:'#7867b3',muted:'#718297',amber:'#a66b18',coral:'#c45555'};
  const NUMERIC = new Set(['count','integer','money','number','percent','decimal','decimal2dp']);

  function create(api) {
    const payload = api.payload || global.SYNTHETIC_METRICS_PAYLOAD ||
      JSON.parse(document.getElementById('sametro-metrics-data')?.textContent || 'null');
    if (!payload || !Array.isArray(payload.tables)) {
      throw new Error('The embedded SAMETRO metrics reference is unavailable.');
    }
    const esc = api.esc || (x => String(x ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
    const tables = new Map(payload.tables.map(t => [t.id,t]));
    const sections = new Map(payload.sections.map(s => [String(s.id),s]));
    const facets = new Map(payload.facets.map(f => [f.id,f]));
    const state = {topic:'portfolio',section:'all',table:'T001',query:'',navQuery:'',page:0,pageSize:20,raw:false};
    const $ = id => document.getElementById(id);
    const number = (v, digits=0) => v===null || v===undefined || v==='' ? '—' :
      Number(v).toLocaleString('en-GH',{minimumFractionDigits:digits,maximumFractionDigits:digits});
    function fmt(v,format,raw=false) {
      if (v===null || v===undefined) return '—';
      if (raw && NUMERIC.has(format)) return String(v);
      if (format==='money') return 'GHS '+number(v,2);
      if (format==='percent') return number(v,2)+'%';
      if (format==='count' || format==='integer') return number(v);
      if (format==='decimal' || format==='decimal2dp' || format==='number') return number(v,2);
      return String(v);
    }
    const unique = a => [...new Set(a)];
    const sourceTable = ref => ref.split('.')[0];
    const sourceButtons = ids => unique(ids).map(id => `<button type="button" class="pm-source" data-metric-open="${esc(id)}" data-go="8" title="Open calculation table ${esc(id)}">${esc(id)} <span aria-hidden="true">↗</span></button>`).join('');
    const sourceFor = (ref,more=[]) => sourceButtons([sourceTable(ref),...more.map(sourceTable)]);

    function scopeBanner(register=false) {
      return `<div class="pm-scope" role="note"><span class="pm-scope-mark" aria-hidden="true"></span><div><strong>Full portfolio · 9 June 2026</strong><span>Fixed synthetic reference. Global dashboard filters do not apply to this page.</span></div><button class="pm-text-button" type="button" data-go="${register?'10':'8'}">${register?'View portfolio metrics':'Browse all calculations'} <span aria-hidden="true">→</span></button></div>`;
    }
    function renderKpi(k) {
      const currency=k.format==='money';
      return `<article class="pm-kpi" data-pm-kpi="${esc(k.id)}" data-source-cell="${esc(k.ref)}"><div class="pm-kpi-label">${esc(k.label)}</div><div class="pm-kpi-value">${currency?'<span class="pm-currency">GHS</span>':''}<strong>${esc(currency?number(k.value,2):fmt(k.value,k.format))}</strong></div>${k.support.length?`<div class="pm-kpi-support">${k.support.map(s=>`<span data-source-cell="${esc(s.ref)}">${esc(s.label)} <b>${esc(fmt(s.value,s.format))}</b></span>`).join('')}</div>`:''}<p>${esc(k.note)}</p><div class="pm-kpi-source">${sourceFor(k.ref,k.support.map(s=>s.ref))}</div></article>`;
    }

    function renderBrandStrip(items) {
      if(!items?.length)return '';
      return `<section class="pm-brand-strip" id="pm-brand-strip" aria-labelledby="pm-brand-heading"><div class="pm-brand-heading"><h2 id="pm-brand-heading">Brands at a glance</h2><span>Count and share of all synthetic orders</span></div><div class="pm-brand-grid">${items.map(b=>`<article class="pm-brand-cell" data-pm-brand="${esc(b.id.replace('brand-',''))}" style="--brand-color:${COLORS[b.color]||COLORS.blue}"><button type="button" class="pm-brand-name" data-source-cell="${esc(b.label_ref)}" data-metric-open="${esc(sourceTable(b.ref))}" data-go="8" title="Open the brand composition in ${esc(sourceTable(b.ref))}">${esc(b.label)} <span aria-hidden="true">↗</span></button><strong data-source-cell="${esc(b.ref)}">${esc(fmt(b.value,b.format))}</strong><span class="pm-brand-share" data-source-cell="${esc(b.support[0].ref)}">${esc(fmt(b.support[0].value,b.support[0].format))}<small> of orders</small></span></article>`).join('')}</div></section>`;
    }

    function chartRows(ch) {
      const labels=unique(ch.series.flatMap(s=>s.points.map(p=>p.label)));
      return labels.map(label => {
        const ps=ch.series.map(s=>s.points.find(p=>p.label===label));
        const context=[];
        const seen=new Set();
        ps.forEach((p,si)=>(p?.context||[]).forEach(c=>{
          const sig=c.label+'|'+String(c.value);
          if(seen.has(sig))return;
          seen.add(sig);
          // Cohort-specific bases must not be combined into a common sample.
          const prefix=ch.id==='early-repayment'?ch.series[si].name+': ':'';
          context.push({...c,label:prefix+c.label});
        }));
        return {label,points:ps,context};
      });
    }
    function renderChartData(ch) {
      const rows=chartRows(ch);
      const open=rows.length<=7;
      return `<details class="pm-chart-data" ${open?'open':''}><summary>Exact figures and populations <span>${rows.length} ${rows.length===1?'category':'categories'}</span></summary><div class="pm-data-scroll"><table><caption class="pm-sr-only">Exact values for ${esc(ch.title)}</caption><thead><tr><th scope="col">Category</th>${ch.series.map(s=>`<th scope="col">${esc(s.name)}${ch.unit==='money'?' (GHS)':''}</th>`).join('')}<th scope="col">Counts, amounts and bases</th></tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${esc(r.label)}</th>${r.points.map(p=>`<td class="pm-number" ${p?`data-source-cell="${esc(p.ref)}"`:''}>${p?esc(fmt(p.value,ch.unit==='count'?'count':ch.unit)): '—'}</td>`).join('')}<td class="pm-bases">${r.context.length?r.context.map(c=>`<span data-source-cell="${esc(c.ref)}">${esc(c.label)}: <b>${esc(fmt(c.value,c.format))}</b></span>`).join(''):'See the stated basis below the chart.'}</td></tr>`).join('')}</tbody></table></div></details>`;
    }
    function renderChart(ch) {
      const id='pm-chart-'+ch.id;
      api.queue(()=>plotChart(ch,id));
      return `<section class="panel pm-chart ${ch.full?'full':''}" data-pm-chart="${esc(ch.id)}"><div class="pm-chart-heading"><span class="section-tag">${ch.unit==='money'?'GHANA CEDIS':ch.unit==='percent'?'PERCENTAGE COMPARISON':'RECORD COUNTS'}</span><h2>${esc(ch.title)}</h2><p>${esc(ch.question)}</p></div><div id="${esc(id)}" class="chart" role="img" aria-label="${esc(ch.title+'. '+ch.explanation)}" data-reference-cells="${esc(ch.series.flatMap(s=>s.points.map(p=>p.ref)).join(','))}"></div><div class="pm-chart-explanation"><p>${esc(ch.explanation)}</p><p class="pm-basis"><strong>Basis:</strong> ${esc(ch.basis)}</p><div class="pm-source-row"><span>Synthetic reference</span>${sourceButtons(ch.tables)}</div></div>${renderChartData(ch)}</section>`;
    }
    function plotChart(ch,id) {
      const el=$(id); if(!el)return;
      const mobile=el.clientWidth<500;
      if(ch.kind==='bridge') {
        const p=ch.series[0].points;
        const y=[Number(p[0].value),-Number(p[1].value),Number(p[2].value)];
        api.plot(id,[{type:'waterfall',orientation:'v',measure:['absolute','relative','total'],x:p.map(a=>a.label),y,
          text:[fmt(p[0].value,'money'),'−'+fmt(p[1].value,'money'),fmt(p[2].value,'money')],
          textposition:'outside',textfont:{size:mobile?10:12},cliponaxis:false,
          customdata:p.map(a=>[fmt(a.value,'money'),a.ref]),
          hovertemplate:'%{x}<br>%{customdata[0]}<br>%{customdata[1]}<extra></extra>',
          connector:{line:{color:'#8296b1',width:1}},
          increasing:{marker:{color:COLORS.blue}},decreasing:{marker:{color:COLORS.teal}},totals:{marker:{color:COLORS.blue}}}],
          {height:ch.height,layout:{margin:{l:65,r:25,t:32,b:68},font:{size:mobile?11:13}},
           xaxis:{automargin:true},yaxis:{rangemode:'tozero',range:[0,Number(p[0].value)*1.2],tickprefix:'GHS ',tickformat:'~s'}});
        return;
      }
      const traces=ch.series.map(s=>{
        const values=s.points.map(p=>Number(p.value));
        const labels=s.points.map(p=>p.label);
        const custom=s.points.map(p=>['',p.context.map(c=>esc(c.label)+': '+esc(fmt(c.value,c.format))).join('<br>')+'<br>'+p.ref]);
        const tr=api.bar(labels,values,{name:s.name,color:COLORS[s.color]||COLORS.blue,horizontal:true,custom,fmt:ch.unit==='count'?',.0f':',.2f',suffix:ch.unit==='percent'?'%':'',text:true});
        tr.text=s.points.map(p=>fmt(p.value,ch.unit==='count'?'count':ch.unit));
        tr.textfont={size:mobile?10:12};
        tr.textposition='auto';
        tr.hovertemplate='%{y}<br>'+esc(s.name)+': '+(ch.unit==='money'?'GHS ':'')+'%{x:'+ (ch.unit==='count'?',.0f':',.2f')+'}'+(ch.unit==='percent'?'%':'')+'<br>%{customdata[1]}<extra></extra>';
        return tr;
      });
      const max=Math.max(0,...ch.series.flatMap(s=>s.points.map(p=>Number(p.value))));
      const left=mobile?(ch.id.includes('product')?130:122):Math.min(210,Math.max(145,el.clientWidth*.29));
      const layout={margin:{l:left,r:32,t:18,b:ch.series.length>1?80:48},font:{size:mobile?11:13}};
      const axis={rangemode:'tozero',automargin:true,range:[0,max?max*1.2:1],
        ...(ch.unit==='percent'?{ticksuffix:'%'}:ch.unit==='money'?{tickprefix:'GHS ',tickformat:'~s'}:{tickformat:',d'})};
      api.plot(id,traces,{height:ch.height,horizontal:true,legend:ch.series.length>1,barmode:'group',layout,
        xaxis:axis,yaxis:{autorange:'reversed',automargin:true}});
    }
    function shortcuts(ids) {
      return `<div class="pm-shortcuts"><div><span class="section-tag">EXPLORE THE NUMBERS</span><h2>Related reference tables</h2></div><div class="pm-shortcut-grid">${ids.map(id=>{const t=tables.get(id);return `<button type="button" data-metric-open="${esc(id)}" data-go="8"><b>${esc(id)}</b><span>${esc(t?.title||id)}</span><span class="pm-arrow" aria-hidden="true">↗</span></button>`}).join('')}</div></div>`;
    }
    function renderPortfolio() {
      const f=facets.get(state.topic)||payload.facets[0];
      return `<div class="pm-root">${scopeBanner()}<nav class="pm-tabs" role="tablist" aria-label="Portfolio metric topics">${payload.facets.map(x=>`<button type="button" id="pm-topic-${esc(x.id)}" data-pm-topic="${esc(x.id)}" role="tab" aria-selected="${x.id===f.id}" aria-controls="pm-topic-content" tabindex="${x.id===f.id?'0':'-1'}">${esc(x.label)}</button>`).join('')}</nav><div id="pm-topic-content" role="tabpanel" aria-labelledby="pm-topic-${esc(f.id)}"><section class="pm-intro"><span class="section-tag">${esc(f.eyebrow)}</span><h2>${esc(f.title)}</h2><p>${esc(f.intro)}</p></section><div class="pm-kpi-grid">${f.kpis.map(renderKpi).join('')}</div>${renderBrandStrip(f.brand_strip)}<div class="pm-chart-grid">${f.charts.map(renderChart).join('')}</div><section class="pm-readout"><div class="pm-readout-mark" aria-hidden="true">→</div><div><h2>${esc(f.readout.title)}</h2><p>${esc(f.readout.text)}</p><div class="pm-source-row">${sourceButtons(f.readout.tables)}</div></div></section>${shortcuts(f.table_shortcuts)}<div class="pm-bottom-guide"><p><strong>Need every calculation?</strong> The reference contains all ${number(payload.counts.tables)} synthetic tables, with search, unrounded values and CSV export. All values are generated examples.</p><button class="btn" type="button" data-go="8">Open calculation reference</button></div></div></div>`;
    }
    function openTable(id) {
      if(!tables.has(id))return;
      state.table=id;state.section=String(tables.get(id).section);state.query='';state.page=0;
      api.navigate(8);
    }
    function bindSourceButtons(root) {
      root?.querySelectorAll('[data-metric-open]').forEach(b=>b.onclick=e=>{
        e.preventDefault();e.stopPropagation();openTable(b.dataset.metricOpen);
      });
    }
    function bindPortfolio() {
      const root=document.querySelector('.pm-root');
      root?.querySelectorAll('[data-pm-topic]').forEach(b=>{
        b.onclick=()=>{state.topic=b.dataset.pmTopic;api.rerender();};
        b.onkeydown=e=>{
          if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
          e.preventDefault();
          let i=payload.facets.findIndex(f=>f.id===state.topic);
          i=e.key==='Home'?0:e.key==='End'?payload.facets.length-1:(i+(e.key==='ArrowRight'?1:-1)+payload.facets.length)%payload.facets.length;
          state.topic=payload.facets[i].id;api.rerender();$('pm-topic-'+state.topic)?.focus();
        };
      });
      bindSourceButtons(root);
    }

    function sectionTables() { return payload.tables.filter(t=>state.section==='all'||String(t.section)===state.section); }
    function currentTable() {
      const available=sectionTables();
      if(!available.some(t=>t.id===state.table))state.table=available[0]?.id||'T001';
      return tables.get(state.table);
    }
    function words(q) {return q.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);}
    function matchingRows(t) {
      const terms=words(state.query);
      return !terms.length?t.rows:t.rows.filter(r=>{
        const text=t.columns.map(c=>[r[c.key]??'',fmt(r[c.key],r._formats[c.key])].join(' ')).join(' ').toLocaleLowerCase();
        return terms.every(w=>text.includes(w));
      });
    }
    function matchingTables() {
      const terms=words(state.navQuery);
      const candidates=sectionTables();
      if(!terms.length)return candidates;
      return candidates.filter(t=>{
        const hay=[t.id,t.title,sections.get(String(t.section)).title,...t.columns.map(c=>c.label),...t.rows.flatMap(r=>t.columns.map(c=>r[c.key]??''))].join(' ').toLocaleLowerCase();
        return terms.every(w=>hay.includes(w));
      });
    }
    function renderNavResults() {
      const found=matchingTables();
      return `<div class="metric-nav-count" role="status">${number(found.length)} matching ${found.length===1?'table':'tables'}</div><div class="metric-nav-results">${found.map(t=>`<button type="button" data-metric-select="${esc(t.id)}" ${state.table===t.id?'aria-current="true"':''}><b>${esc(t.id)}</b><span>${esc(t.title)}<small>Section ${t.section} · ${esc(sections.get(String(t.section)).title)}</small></span><em>${number(t.rows.length)} rows</em></button>`).join('')||'<p class="metric-empty">No table matches. Try a product, measure or table ID.</p>'}</div>`;
    }
    function renderSourceKey() {
      if (!payload.sources?.length) return '';
      return `<details class="metric-definitions metric-source-key"><summary>Source keys S1–S6</summary><dl>${(payload.sources||[]).map(s=>`<dt>${esc(s.id)} · ${esc(s.title)}</dt><dd>${esc(s.description)}</dd>`).join('')}</dl></details>`;
    }
    function renderRegister() {
      const t=currentTable(),s=sections.get(String(t.section));
      return `<div class="metric-root">${scopeBanner(true)}<section class="metric-reference-intro"><div><span class="section-tag">SYNTHETIC CALCULATION REFERENCE</span><h2>Find the calculation. See its exact result.</h2><p>Choose a section and table, or search the navigator for a measure, product or table ID. Each table documents its synthetic calculation. Search within a table to export only the matching rows.</p></div><div class="metric-reference-counts"><span><b>${number(payload.counts.tables)}</b> tables</span><span><b>${number(payload.counts.sections)}</b> sections</span><span><b>${number(payload.counts.numeric_results)}</b> numeric results</span></div></section><div class="metric-controls"><label for="metric-section">Reference section<select id="metric-section"><option value="all" ${state.section==='all'?'selected':''}>All ${payload.counts.sections} sections</option>${payload.sections.map(s=>`<option value="${s.id}" ${state.section===String(s.id)?'selected':''}>${String(s.id).padStart(2,'0')} · ${esc(s.title)}</option>`).join('')}</select></label><label for="metric-table">Reference table<select id="metric-table">${sectionTables().map(x=>`<option value="${esc(x.id)}" ${x.id===t.id?'selected':''}>${esc(x.id)} · ${esc(x.title)}</option>`).join('')}</select></label></div><details class="metric-navigator"><summary>Find a table by name, category or recorded value</summary><label for="metric-nav-search">Search the table navigator<input id="metric-nav-search" type="search" value="${esc(state.navQuery)}" placeholder="For example: income, Samsung, T037, monthly" autocomplete="off"></label><div id="metric-nav-results">${renderNavResults()}</div></details><section class="panel metric-active-table" aria-labelledby="metric-table-title"><div class="metric-table-top"><div><span class="section-tag">SECTION ${t.section} · ${esc(s.title)}</span><h2 id="metric-table-title"><span class="metric-id">${esc(t.id)}</span> ${esc(t.title)}</h2></div><span class="metric-status ${t.illustrative?'illustrative':''}">${t.illustrative?'Hypothetical illustration':t.unavailable?'Additional records needed':'Synthetic data'}</span></div><p class="metric-section-intro">${esc(s.intro)}</p>${t.illustrative?'<div class="metric-special-note"><strong>Illustrative calculations.</strong> These use stated assumptions and are not achieved savings, actual collections or a validated forecast.</div>':''}${t.unavailable?'<div class="metric-special-note">A missing result remains unavailable; it is not displayed as zero.</div>':''}<div class="metric-table-tools"><label for="metric-search">Search rows in ${esc(t.id)}<input type="search" id="metric-search" value="${esc(state.query)}" placeholder="Search any displayed column…" autocomplete="off"></label><label class="metric-check"><input type="checkbox" id="metric-raw" ${state.raw?'checked':''}> Show unrounded numbers</label><button type="button" id="metric-download" class="btn primary">Download matching CSV</button></div><div id="metric-result-area">${renderTableBody(t)}</div><div class="metric-notes">${t.notes.map(n=>`<p>${esc(n)}</p>`).join('')}</div><details class="metric-definitions"><summary>Definitions and source</summary>${t.definition?`<p><strong>Calculation:</strong> ${esc(t.definition)}</p>`:""}<p><strong>Source:</strong> ${esc(t.source)}</p>${t.columns.some(c=>c.formula||c.denominator)?`<dl>${t.columns.filter(c=>c.formula||c.denominator).map(c=>`<dt>${esc(c.label)}</dt><dd>${c.formula?esc(c.formula):''}${c.denominator?`<br>Denominator: ${esc(c.denominator)}`:''}</dd>`).join('')}</dl>`:''}<p>Cells are identified as ${esc(t.id)}.R001.column. CSV values retain the saved reference precision; displayed GHS and percentages use two decimal places. A dash indicates an unavailable or inapplicable value, according to the table notes.</p></details></section><div class="metric-reference-end"><div><strong>Observed results and illustrations stay separate.</strong><p>These figures describe generated data only.</p></div><div>${sourceButtons([])}</div></div>${renderSourceKey()}<p id="metric-live" class="pm-sr-only" role="status" aria-live="polite"></p></div>`;
    }
    function renderTableBody(t) {
      const rows=matchingRows(t);
      const maxPage=Math.max(0,Math.ceil(rows.length/state.pageSize)-1);
      state.page=Math.min(state.page,maxPage);
      const start=state.page*state.pageSize,shown=rows.slice(start,start+state.pageSize);
      return `<div class="metric-results-summary"><span><strong>${number(rows.length)}</strong> matching rows of ${number(t.rows.length)} · ${esc(t.id)}</span><button type="button" id="metric-reset-search" ${state.query?'':'disabled'}>Clear row search</button></div><div class="metric-table-scroll ${state.raw?'metric-raw-values':''}"><table id="metric-data-table"><caption class="pm-sr-only">${esc(t.id+' '+t.title)}. Full portfolio at 9 June 2026.</caption><thead><tr><th scope="col" class="metric-row-number">Row</th>${t.columns.map(c=>`<th scope="col">${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${shown.map(r=>`<tr data-metric-row="${r._row}"><td class="metric-row-number">${String(r._row).padStart(3,'0')}</td>${t.columns.map(c=>{
        const v=r[c.key],f=r._formats[c.key],numeric=NUMERIC.has(f),ref=`${t.id}.R${String(r._row).padStart(3,'0')}.${c.key}`;
        const text=fmt(v,f,state.raw);
        const unit=state.raw&&numeric&&['money','percent'].includes(f)?`<span class="metric-cell-unit">${f==='money'?'GHS':'% (0–100)'}</span>`:'';
        const body=c.key==='order_id'&&String(v).startsWith('SO-GH-')?`<button type="button" class="linkbtn" data-order="${esc(v)}">${esc(text)}</button>`:esc(text);
        const resultNote=c.key==='result'&&r._result_note?`<span class="metric-result-note">${esc(r._result_note)}</span>`:'';
        return `<td class="${numeric?'metric-numeric':'metric-text'}" data-source-cell="${esc(ref)}" title="${esc(ref)}">${body}${unit}${resultNote}</td>`;
      }).join('')}</tr>`).join('')||`<tr><td colspan="${t.columns.length+1}" class="metric-empty">No rows match this search. Clear the search to see the complete table.</td></tr>`}</tbody></table></div><div class="metric-pager"><button type="button" id="metric-prev" class="btn" ${state.page===0?'disabled':''}>Previous</button><span>${rows.length?number(start+1)+'–'+number(Math.min(start+state.pageSize,rows.length)):'0'} of ${number(rows.length)} matching rows</span><button type="button" id="metric-next" class="btn" ${state.page>=maxPage?'disabled':''}>Next</button><label for="metric-page-size">Rows per page<select id="metric-page-size">${[20,50,100].map(n=>`<option value="${n}" ${state.pageSize===n?'selected':''}>${n}</option>`).join('')}</select></label></div>`;
    }
    function updateRows() {
      const t=currentTable();
      $('metric-result-area').innerHTML=renderTableBody(t);bindRowControls();
      $('metric-live').textContent=matchingRows(t).length+' matching rows in '+t.id+'.';
    }
    function bindRowControls() {
      $('metric-prev').onclick=()=>{state.page=Math.max(0,state.page-1);updateRows();};
      $('metric-next').onclick=()=>{state.page++;updateRows();};
      $('metric-page-size').onchange=e=>{state.pageSize=Number(e.target.value);state.page=0;updateRows();};
      $('metric-reset-search').onclick=()=>{state.query='';state.page=0;$('metric-search').value='';updateRows();};
    }
    function bindNavResults() {
      $('metric-nav-results')?.querySelectorAll('[data-metric-select]').forEach(b=>b.onclick=()=>{
        state.table=b.dataset.metricSelect;state.query='';state.page=0;api.rerender();
        $('metric-table-title')?.scrollIntoView({block:'start',behavior:'smooth'});
      });
    }
    function unitName(format) {
      return format==='money'?'GHS':format==='percent'?'percent (0–100)':format==='count'||format==='integer'?'count':format==='date'?'date':format==='text'?'text':'number';
    }
    function downloadRows() {
      const t=currentTable(),rows=matchingRows(t);
      const cols=[{key:'_table',label:'Table ID',format:'text'},{key:'_row',label:'Table row',format:'count'},...t.columns];
      // Dynamic result columns can mix GHS, counts and percentages; retain an
      // explicit unit column per such result so exported values are meaningful.
      const dynamic=t.columns.filter(c=>c.format==='dynamic');
      const headers=cols.map(c=>c.label).concat(dynamic.map(c=>c.label+' unit'),t.id==='T169'?['Result meaning']:[]);
      function quoted(v,numeric=false) {
        let s=String(v??'');
        if(!numeric && /^[=+@\-\t\r]/.test(s))s="'"+s;
        return '"'+s.replace(/"/g,'""')+'"';
      }
      const body=rows.map(r=>{
        const fields=cols.map(c=>quoted(c.key==='_table'?t.id:r[c.key],c.key==='_row'||NUMERIC.has(r._formats[c.key])));
        fields.push(...dynamic.map(c=>quoted(unitName(r._formats[c.key]))));
        if(t.id==='T169')fields.push(quoted(r._result_note||r._meaning||''));
        return fields.join(',');
      });
      const blob=new Blob(['\ufeff'+headers.map(h=>quoted(h)).join(',')+'\r\n'+body.join('\r\n')],{type:'text/csv;charset=utf-8'});
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download=`SYNTHETIC_${t.id}_Matching_Rows_2026-06-09.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
      $('metric-live').textContent=`CSV prepared: ${rows.length} matching rows from ${t.id}.`;
    }
    function bindRegister() {
      $('metric-section').onchange=e=>{state.section=e.target.value;state.query='';state.page=0;currentTable();api.rerender();};
      $('metric-table').onchange=e=>{state.table=e.target.value;state.query='';state.page=0;api.rerender();};
      $('metric-search').oninput=e=>{state.query=e.target.value;state.page=0;updateRows();};
      $('metric-raw').onchange=e=>{state.raw=e.target.checked;updateRows();};
      $('metric-nav-search').oninput=e=>{state.navQuery=e.target.value;$('metric-nav-results').innerHTML=renderNavResults();bindNavResults();};
      $('metric-download').onclick=downloadRows;
      bindRowControls();bindNavResults();bindSourceButtons(document.querySelector('.metric-root'));
    }
    const instance={renderPortfolio,bindPortfolio,renderRegister,bindRegister,formatValue:fmt,
      // Read-only inspection surface for validation of reference coverage.
      inspect:()=>({counts:{...payload.counts},reportingDate:payload.reporting_date,tableIds:[...tables.keys()],topic:state.topic,selectedTable:state.table,sourceMap:payload.source_map})};
    global.SametroMetrics.sourceMap=payload.source_map;
    global.SametroMetrics.referenceCounts={...payload.counts};
    return instance;
  }
  global.SametroMetrics={create};
})(window);
