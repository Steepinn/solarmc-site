import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
fs.mkdirSync('artifacts/motion',{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1050},reducedMotion:'no-preference'});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
await page.addInitScript(()=>{localStorage.setItem('solar-cookie-consent','accepted');window.revealCount=0;const original=Element.prototype.animate;Element.prototype.animate=function(...args){window.revealCount++;return original.apply(this,args)}});
try{
await page.goto('http://localhost:3003/',{waitUntil:'networkidle',timeout:90000});
await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(document.getAnimations().filter(a=>a.effect?.getComputedTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})))});
assert((await page.locator('.orbit-cover').evaluate(el=>getComputedStyle(el).maskImage)).includes('linear-gradient'));
await page.evaluate(()=>scrollTo(0,250));
await page.screenshot({path:'artifacts/motion/desktop-transition.png'});
await page.locator('.orbit-stories').scrollIntoViewIfNeeded();
assert((await page.evaluate(()=>window.revealCount))>0);
await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.effect?.getComputedTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})))});
await page.getByRole('button',{name:'Открыть меню'}).click();
await page.getByRole('dialog').waitFor();
await page.keyboard.press('Escape');
await page.getByRole('dialog').waitFor({state:'detached'});
await page.setViewportSize({width:390,height:844});
await page.evaluate(()=>scrollTo(0,350));
assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await page.screenshot({path:'artifacts/motion/mobile-transition.png'});
await page.emulateMedia({reducedMotion:'reduce'});
await page.goto('http://localhost:3003/applications',{waitUntil:'networkidle'});
assert.equal(await page.locator('.solar-flow-background>div').first().evaluate(el=>getComputedStyle(el).animationName),'none');
assert.equal(await page.locator('.solar-page-heading').evaluate(el=>el.getAnimations().length),0);
assert.equal(await page.locator('.solar-page-heading').evaluate(el=>getComputedStyle(el).opacity),'1');
assert.deepEqual(errors,[]);
console.log('PASS: seamless image mask, scroll reveals, menu, mobile width, reduced motion, no runtime errors.');
}finally{await browser.close()}

