'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const a=$('a'),b=$('b'),report=$('report');
const sample=['Guest,Table,Meal\nMia,1,Fish\nSam,2,Pasta\nEli,1,Pasta\nZoe,2,Fish','Guest,Table,Meal\nMia,2,Fish\nSam,1,Pasta\nEli,1,Pasta\nZoe,2,Fish'];
let epoch=0;
function reset(){
  epoch++;report.hidden=true;report.innerHTML='';$('status').textContent='';
  $('mode').textContent=a.value===sample[0]&&b.value===sample[1]?'Sample · Two guests swap tables':'';
  $('check').disabled=false;
}
function fill(x,y){a.value=x;b.value=y;reset()}
$('demo').onclick=()=>fill(...sample);
$('clear').onclick=()=>{fill('','');a.focus()};
for(const item of [a,b]){
  item.oninput=reset;
  const f=$('f'+item.id);
  f.onchange=async()=>{
    const file=f.files[0];if(!file)return;
    f.value='';item.value='';reset();const version=epoch;
    $('check').disabled=true;
    try{
      if(file.size>1e6)throw Error('Choose a file of 1 MB or less.');
      if(!/\.(csv|tsv|txt)$/i.test(file.name))throw Error('Choose CSV, TSV or plain text.');
      const data=await file.text();
      if(version===epoch){item.value=data;reset()}
    }catch(e){if(version===epoch){reset();$('status').textContent=e.message||'File could not be read.'}}
  };
}
function counts(items){
  return '<table><thead><tr><th>Meal</th><th>Was</th><th>Now</th><th>Change</th></tr></thead><tbody>'+
    items.map(m=>'<tr><td>'+esc(m.meal)+'</td><td>'+m.old+'</td><td>'+m.now+'</td><td>'+
    (m.delta?'<strong class="'+(m.delta<0?'neg':'')+'">'+(m.delta>0?'+':'')+m.delta+'</strong>':'0')+'</td></tr>').join('')+'</tbody></table>';
}
function where(p){return p?'Table '+esc(p.table)+' · '+esc(p.meal):'Off list'}
function draw(r){
  const active=r.sections.filter(s=>s.affected),n=r.changes.length;
  const fixed=!r.totals.some(m=>m.delta);
  report.innerHTML='<div id="proof"><div id="summary"><div class="kicker">PlateDelta &nbsp; / &nbsp; '+($('mode').textContent?'Sample':'Comparison')+'</div><h2>'+
    (n?active.length+' table'+(active.length===1?'':'s')+' to check':'No changes')+'</h2><div class="row"><span>'+r.before.length+' → '+r.after.length+' guests</span><span>'+n+' guest change'+(n===1?'':'s')+'</span></div><div style="margin-top:10px">'+
    (fixed?'Event meal totals unchanged':'Event meal totals changed')+'</div></div>'+
    (n?'<h3>Kitchen changes</h3><div class="grid">'+active.map(s=>'<article><h3>Table '+esc(s.table)+'</h3>'+counts(s.items)+
    (s.items.some(i=>i.delta)?'':'<small>Same counts. Check the guest cards.</small>')+'</article>').join('')+'</div>':'')+'</div>'+
    '<nav><button id="export">Kitchen CSV</button><button id="print">Print report</button><button id="edit">Edit lists ↑</button></nav>'+
    '<div id="extra"></div><h3>Whole event</h3><article>'+counts(r.totals)+'</article>'+
    (n?'<h3>Guest changes</h3><article>'+r.changes.map(c=>'<div class="guest"><div class="row"><b>'+esc((c.now||c.old).name)+(r.byId?' · '+esc((c.now||c.old).key):'')+'</b><span class="chip">'+esc(c.type)+'</span></div>'+
    (c.old&&c.now&&c.old.name!==c.now.name?'Previously '+esc(c.old.name)+' · ':'')+where(c.old)+' → '+where(c.now)+'</div>').join('')+'</article>':'');
  $('export').onclick=()=>{
    const url=URL.createObjectURL(new Blob([PD.kitchen(r)],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download='PlateDelta-kitchen.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  $('print').onclick=()=>window.print();
  $('edit').onclick=()=>{a.focus();$('entry').scrollIntoView()};
  report.hidden=false;report.focus({preventScroll:true});report.scrollIntoView();
  if(window.onPlateReport)window.onPlateReport(r);
}
$('check').onclick=()=>{
  reset();
  try{draw(PD.compare(a.value,b.value))}
  catch(e){report.hidden=true;$('status').textContent=e.message;$('status').scrollIntoView({block:'nearest'})}
};
fill(...sample);
