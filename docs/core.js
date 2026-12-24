'use strict';
const PD = (() => {
  const clean = s => s.normalize('NFC').trim().replace(/\s+/g,' ');
  function parse(source,label='List') {
    function fail(msg){throw new Error(label+' — '+msg)}
    if(source.length>1e6) fail('Use a smaller list (1 MB max).');
    const text=source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trimStart();
    if(/[\x00\ufffd]/.test(text)) fail('Save a UTF-8 CSV or paste cells instead.');
    const first=text.split('\n',1)[0];
    const sep=first.includes('\t')?'\t':first.includes(';')&&!first.includes(',')?';':',';
    const rows=[];
    let row=[],value='',quoted=false,closed=false;
    for(let i=0;i<=text.length;i++){
      const c=text[i]??'\n';
      if(quoted){
        if(c!=='"')value+=c;
        else if(text[i+1]==='"'){value+='"';i++}
        else {quoted=false;closed=true}
      }else if(c===sep||c==='\n'){
        row.push(clean(value));value='';closed=false;
        if(row.length>100)fail('Keep only the necessary columns.');
        if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}
      }else if(c==='"'&&!value&&!closed)quoted=true;
      else if(c==='"'||(closed&&c!==' '))fail('Check quotes near record '+(rows.length+1)+'.');
      else value+=c;
    }
    if(quoted)fail('Close the last quoted field.');
    if(rows.length<2)fail('Include headers and at least one guest.');
    if(rows.length>2001)fail('Limit each list to 2,000 guests.');
    const headers=rows.shift().map(s=>s.toLowerCase());
    function col(field,aliases,required=true){
      const ix=headers.flatMap((h,i)=>aliases.includes(h)?[i]:[]);
      if(ix.length>1)fail('More than one '+field+' column.');
      if(required&&!ix.length)fail('Missing '+field+' header. Use Guest, Table, Meal.');
      return ix[0];
    }
    const guest=col('Guest',['name','guest','guest name','full name']),
          table=col('Table',['table','table no','table number','table #']),
          meal=col('Meal',['meal','meal choice','entree','entrée','main']),
          id=col('ID',['id','guest id'],false), seen=new Set();
    const people=rows.map((cells,i)=>{
      const prefix='Record '+(i+2)+' ';
      if(cells.length!==headers.length)fail(prefix+'has the wrong number of columns.');
      const name=cells[guest],place=cells[table],dish=cells[meal],key=id===undefined?name.toLowerCase():cells[id];
      if(!name||!place||!dish||!key)fail(prefix+'has an empty name, table, meal or ID.');
      if([name,place,dish,key].some(x=>x.length>100))fail(prefix+'has a field longer than 100 characters.');
      if(seen.has(key))fail(prefix+(id===undefined?'repeats a name. Add a unique ID column to both lists.':'repeats an ID. Use one unique ID per guest.'));
      seen.add(key);
      return {key,name,table:place,meal:dish};
    });
    return {people,byId:id!==undefined};
  }
  const sort=(a,b)=>a.localeCompare(b,'en',{numeric:true});
  function compare(a,b){
    const left=parse(a,'Original'), right=parse(b,'Revised');
    if(left.byId!==right.byId)throw Error('Use ID columns in both lists or neither.');
    const before=left.people,after=right.people;
    const previous=new Map(before.map(p=>[p.key,p])),next=new Map(after.map(p=>[p.key,p]));
    const changes=[], touched=new Set(),tables=new Map(),totals=new Map();
    function tally(map,meal,k){
      if(!map.has(meal))map.set(meal,{meal,old:0,now:0});
      map.get(meal)[k]++;
    }
    for(const [list,k] of [[before,'old'],[after,'now']])for(const p of list){
      if(!tables.has(p.table))tables.set(p.table,new Map());
      tally(tables.get(p.table),p.meal,k);tally(totals,p.meal,k);
    }
    for(const key of new Set([...previous.keys(),...next.keys()])){
      const old=previous.get(key),now=next.get(key);
      const type=!old?'Added':!now?'Removed':[['table','Moved'],['meal','Meal'],['name','Name']].filter(([k])=>old[k]!==now[k]).map(([,v])=>v).join(' + ');
      if(!type)continue;
      if(old)touched.add(old.table);
      if(now)touched.add(now.table);
      changes.push({old,now,type});
    }
    const meals=map=>[...map.values()].sort((a,b)=>sort(a.meal,b.meal)).map(x=>({...x,delta:x.now-x.old}));
    const sections=[...tables.keys()].sort(sort).map(table=>({table,affected:touched.has(table),items:meals(tables.get(table))}));
    return {before,after,changes,sections,totals:meals(totals),byId:left.byId};
  }
  function csv(rows){
    return '\uFEFF'+rows.map(row=>row.map(val=>{
      let x=String(val??'');
      if(typeof val==='string'&&/^[\s\u0000-\u001f]*[=+@\-＝＋＠－]/.test(x))x="'"+x;
      return '"'+x.replace(/"/g,'""')+'"';
    }).join(',')).join('\r\n');
  }
  function kitchen(r){
    return csv([['Scope','Table','Meal','Original','Revised','Change'],
      ...r.sections.filter(s=>s.affected).flatMap(s=>s.items.map(m=>['Table',s.table,m.meal,m.old,m.now,m.delta])),
      ...r.totals.map(m=>['Event','',m.meal,m.old,m.now,m.delta])]);
  }
  return {compare,parse,kitchen,csv,sort};
})();
if(typeof module!=='undefined')module.exports=PD;
