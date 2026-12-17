import { chromium } from '@playwright/test';
import fs from 'node:fs';
fs.mkdirSync('artifacts/new-site', {recursive:true});
const browser = await chromium.launch({channel:'msedge',headless:true});
const page = await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
await page.addInitScript(()=>{localStorage.setItem('solar-cookie-consent','accepted');sessionStorage.setItem('solar-splash-seen','1');});
await page.goto('http://localhost:3001',{waitUntil:'domcontentloaded'});
await page.evaluate(async()=>{await document.fonts.ready;document.querySelectorAll('img').forEach(i=>i.loading='eager');await Promise.all(Array.from(document.images).map(i=>i.decode().catch(()=>{})));});
await page.screenshot({path:'artifacts/new-site/solar-yellow-desktop.png',fullPage:true});
await page.setViewportSize({width:390,height:844});
await page.screenshot({path:'artifacts/new-site/solar-yellow-mobile.png',fullPage:true});
console.log('Screenshots saved');
await browser.close();


