const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+path.resolve(__dirname,'../app/src/main/assets/game/index.html'));
 await page.locator('#titleScreen').tap();
 await page.locator('[data-select-character="phantom"]').tap();
 await page.locator('#nextIntro').tap();
 assert.match(await page.locator('#introProgress').innerText(),/02/);
 await page.locator('#skipIntro').tap();
 await page.locator('#skipCharacterStory').tap();
 assert.equal(await page.locator('#exploreCanvas').getAttribute('width'),'960');
 const canvas=page.locator('#exploreCanvas');
 const bounds=await canvas.boundingBox();
 const point={x:480+(890/50-10.1)*960/23.4,y:270+(440/50-9.25)*.67*540/(23.4*540/960)-40};
 const at=(x,y)=>({x:bounds.x+bounds.width*x/960,y:bounds.y+bounds.height*y/540});
 await page.mouse.click(...Object.values(at(point.x,point.y)));
 assert.equal(await page.locator('#dummyEditorOverlay').isVisible(),true);
 await page.locator('#dummyStatSpeed').fill('2');await page.locator('#dummyStatSpeed').press('Tab');
 await page.locator('#dummyStatDefense').fill('22');await page.locator('#dummyStatDefense').press('Tab');
 assert.equal(await page.locator('#dummyStatDefense').inputValue(),'20');
 await page.locator('#dummyStatDefense').fill('10');await page.locator('#dummyStatDefense').press('Tab');
 await page.locator('#dummyEditorClose').tap();
 if(process.env.SCREENSHOTS) await page.screenshot({path:'/tmp/neon-world.png'});
 // Touch D-pad is present. Keyboard drives exact reproducible path.
 const joystick=page.locator('#mobileJoystick');assert(await joystick.isVisible());
 await page.keyboard.down('d');await page.waitForTimeout(1260);await page.keyboard.up('d');
 await page.keyboard.down('w');await page.waitForTimeout(750);await page.keyboard.up('w');
 await page.locator('#mobileInteract').tap();
 await page.waitForTimeout(150);
 assert.match(await page.locator('#worldParty').innerText(),/2/);
 // Walk right then down into dummy's encounter range.
 await page.keyboard.down('s');await page.waitForTimeout(310);await page.keyboard.up('s');
 await page.keyboard.down('d');await page.waitForTimeout(2100);await page.keyboard.up('d');
 await page.locator('#battleScreen').waitFor({state:'visible',timeout:5000});
 assert.equal(await page.locator('#heroHpText').innerText(),'950 / 950');
 assert.equal(await page.locator('#jennaHpText').innerText(),'850 / 850');
 assert.equal(await page.locator('#battlePower').isDisabled(),true);
 if(process.env.SCREENSHOTS) await page.screenshot({path:'/tmp/neon-battle.png'});
 await page.locator('#battleBlock').tap();
 await page.locator('#battleAttack').tap();
 await page.waitForTimeout(2200);
 assert(Number(await page.locator('#historyCount').innerText())>2);
 assert.deepEqual(errors,[]);
 console.log('PASS: title, cinematic, landscape map, edit clamp, Jenna join, encounter, full HP, disabled command, block + attack, history, no JS exceptions');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
