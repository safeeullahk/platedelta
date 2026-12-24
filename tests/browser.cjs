const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch();
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const el=s=>p.locator('#'+s), click=s=>el(s).click(),shot=async(s,f)=>el(s).screenshot({path:'views/'+f+'.png'});
 const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.goto(require('node:url').pathToFileURL(path.resolve('docs/index.html')).href);
 await fits();await shot('entry','before');
 await click('check');await fits();
 assert.match(await el('summary').innerText(),/2 tables to check/);
 await shot('proof','after');await shot('summary','summary');
 await p.locator('article').first().screenshot({path:'views/table.png'});
 const [dl]=await Promise.all([p.waitForEvent('download'),click('export')]);
 assert.match(require('fs').readFileSync(await dl.path(),'utf8'),/"Fish","1","0","-1"/);
 await el('b').fill(await el('a').inputValue());assert(await el('report').isHidden());
 await click('check');assert.match(await el('summary').innerText(),/No changes/);await shot('summary','control');
 await click('clear');await click('check');assert(await el('status').innerText());
 await click('demo');await el('fb').setInputFiles({name:'bad.csv',mimeType:'text/csv',buffer:Buffer.from('Guest,Table,Meal\nA,2,R\nA,2,R')});
 await click('check');assert.match(await el('status').innerText(),/unique ID/);
 await el('b').fill('Guest,Table,Meal\n<img src=x>,1,Fish');await click('check');assert.equal(await p.locator('img').count(),0);
 await p.setViewportSize({width:320,height:710});await fits();
 await p.setViewportSize({width:1100,height:900});await click('demo');await click('check');await fits();await p.evaluate(()=>window.scrollTo(0,0));
 await p.screenshot({path:'views/wide.jpg',quality:90,scale:'css'});await p.emulateMedia({media:'print'});
 assert(await el('entry').isHidden());assert(await el('report').isVisible());assert.deepEqual(errors,[]);
 console.log('Mobile and desktop workflow, control, print, CSV and error checks passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
