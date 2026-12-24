const {compare,parse,csv,kitchen}=require('../docs/core.js');
const test=require('node:test'),a=require('node:assert/strict');
const h='Guest,Table,Meal\n',x=h+'Mia,1,Fish\nSam,2,Pasta',y=h+'Mia,2,Fish\nSam,1,Pasta';
test('same totals, different dispatch',()=>{
 const r=compare(x,y);
 a.deepEqual(r.totals.map(m=>m.delta),[0,0]);
 a.deepEqual(r.sections.map(s=>s.items.map(m=>m.delta)),[[-1,1],[1,-1]]);
 a.deepEqual(r.changes.map(c=>c.type),['Moved','Moved']);
 a.ok(!kitchen(r).includes('Mia'));
});
test('same table, meal exchange still needs cards',()=>{
 const r=compare(x.replace('2','1'),h+'Mia,1,Pasta\nSam,1,Fish');
 a.equal(r.changes.length,2);a.ok(r.sections[0].affected);a.ok(r.sections[0].items.every(m=>m.delta===0));
});
test('order does not matter',()=>a.equal(compare(x,h+'Sam,2,Pasta\nMia,1,Fish').changes.length,0));
test('name conflict',()=>a.throws(()=>parse(x+'\nmIA,1,Pasta'),/unique ID/));
test('stable IDs handle duplicate guests and rename',()=>{
 const b='ID,'+h+'01,A,1,F\n02,A,1,F';
 a.equal(compare(b,b.replace('02,A','02,B')).changes[0].type,'Name');
 a.throws(()=>compare(b,y),/both/);a.throws(()=>parse(b.replace('02','01')),/repeats an ID/);
});
test('remove, add, move and change',()=>a.deepEqual(compare(x,h+'Sam,3,Rice\nAl,5,Fish').changes.map(c=>c.type),['Removed','Moved + Meal','Added']));
test('quoted field, escaped quote and BOM',()=>a.equal(parse('\uFEFF'+h+'"Li, ""Ray""",1,"Fish\r\nplate"').people[0].name,'Li, "Ray"'));
test('reordered tabs, alias and extra column',()=>a.equal(parse('Name\tPlus\tMeal choice\tTable #\nJo\tt\tFish\t2').people[0].table,'2'));
test('reject bad data',()=>{for(const s of [h,h+'A,B',h+'A,,C',h+'A,B,"C','A,B,C\nA,B,C',h+'a,b,c,d',h+'A,B,C\uFFFD'])a.throws(()=>parse(s))});
test('spreadsheet text safety',()=>a.equal(csv([['=3','+2','@food',-1]]),'\uFEFF"\'=3","\'+2","\'@food","-1"'));
test('capacity and event conservation',()=>{
 const list=(n,k)=>h+Array.from({length:n},(_,i)=>'Name'+i+','+(i%k)+','+((i+k)%5)).join('\n');
 a.throws(()=>parse(list(2001,10)));
 const r=compare(list(2000,55),list(1750,41));
 for(const m of r.totals)a.equal(r.sections.flatMap(s=>s.items).filter(i=>i.meal===m.meal).reduce((n,i)=>n+i.delta,0),m.delta);
});
