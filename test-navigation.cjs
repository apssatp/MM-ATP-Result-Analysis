const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const pub of [true,false]){
  const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:375,height:812}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6500);
  await p.goto(pub?require('url').pathToFileURL(process.cwd()+'/index.html').href:'http://127.0.0.1:8727/');
  await p.waitForSelector('.card');
  for(const [width,height] of [[375,812],[320,568],[844,390],[768,1024]]){
   await p.setViewportSize({width,height});
   await p.locator('#navOpen').tap();
   await p.waitForSelector('#navClose');
   const sizes=await p.evaluate(()=>{const nav=document.querySelector('#nav');return [document.querySelector('main').inert,nav.scrollWidth<=nav.clientWidth,[...nav.querySelectorAll('button')].every(x=>x.offsetHeight>=44)]});
   assert.deepEqual(sizes,[true,true,true]);
   if(width===375)await p.screenshot({path:'.local/menu-'+pub+'.png'});
   const last=p.locator('#nav button').last();
   await last.scrollIntoViewIfNeeded();
   assert.ok((await p.locator('#navClose').boundingBox()).y<50);
   const title=await last.innerText();
   await last.tap();
   assert.equal(await p.locator('#title').innerText(),title);
   assert.ok(await p.locator('#navigation').isHidden());
   await p.locator('#navOpen').tap();await p.locator('#navClose').tap();
   assert.ok(await p.locator('#navigation').isHidden());
   await p.locator('#navOpen').tap();await p.touchscreen.tap(width-5,150);
   assert.ok(await p.locator('#navigation').isHidden());
   await p.locator('#navOpen').tap();await p.keyboard.press('Escape');
   assert.equal(await p.locator('#navOpen').getAttribute('aria-expanded'),'false');
   await p.locator('#navOpen').tap();await p.locator('#nav button').first().tap();
   assert.equal(await p.locator('#title').innerText(),'District Overview');
   console.log(pub?'Public':'Private',width,height,'navigation passed');
  }
  await p.locator('#navOpen').tap();await p.setViewportSize({width:1280,height:800});
  await p.waitForFunction(()=>!document.querySelector('main').inert);
  assert.ok(await p.locator('#navigation').isVisible());
  assert.deepEqual(errors,[]);
  await p.close();
 }
 }finally{await browser.close()}
})();