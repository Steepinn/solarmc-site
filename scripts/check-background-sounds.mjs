import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{localStorage.setItem('theme','light');localStorage.setItem('solar-cookie-consent','accepted');window.audioFrequencies=[];const create=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){const osc=create.call(this);const set=osc.frequency.setValueAtTime.bind(osc.frequency);osc.frequency.setValueAtTime=function(v,t){window.audioFrequencies.push(v);return set(v,t)};return osc;};});
try{
for(const route of ['/','/applications','/docs/informaciya/home']){
await page.goto('http://localhost:3002'+route,{waitUntil:'networkidle',timeout:90000});
assert.equal(await page.locator('.site-splash,#splash-bootstrap').count(),0);
assert.equal(await page.getByRole('button',{name:/светлую тему|тёмную тему/}).count(),0);
assert(await page.locator('html').evaluate(el=>el.classList.contains('dark')));
assert.equal(await page.locator('.solar-flow-background').count(),1);
const layer=page.locator('.solar-flow-background>div').first();
assert.equal(await layer.evaluate(el=>getComputedStyle(el).animationName),'solar-color-flow');
if(route==='/applications'){
 await page.getByRole('button',{name:'Открыть меню'}).click();
 await page.getByRole('button',{name:'Закрыть меню',exact:true}).first().waitFor();
 await page.waitForFunction(()=>window.audioFrequencies.length>0);
 assert((await page.evaluate(()=>window.audioFrequencies)).every(f=>f<=320));
 await page.keyboard.press('Escape');
 await page.screenshot({path:'artifacts/new-site/animated-background.png',fullPage:true});
}
}
await page.emulateMedia({reducedMotion:'reduce'});
assert.equal(await page.locator('.solar-flow-background>div').first().evaluate(el=>getComputedStyle(el).animationName),'none');
assert.deepEqual(errors,[]);
console.log('PASS: no splash, forced dark theme, animated background on all routes, reduced motion, low pop frequencies, no runtime errors');
}finally{await browser.close()}
