import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser = await chromium.launch({channel:'msedge',headless:true});
const page = await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
await page.addInitScript(()=>{localStorage.setItem('solar-cookie-consent','accepted');sessionStorage.setItem('solar-splash-seen','1');localStorage.setItem('theme','dark')});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
fs.mkdirSync('artifacts/sunrise',{recursive:true});
await page.goto('http://127.0.0.1:3000',{waitUntil:'networkidle',timeout:120000});
await page.locator('#home-title').waitFor();
await page.locator('main img').evaluateAll(images => Promise.all(images.map(async image => { image.loading = 'eager'; await image.decode(); })));
await page.screenshot({path:'artifacts/sunrise/desktop.png',fullPage:true});
const links=await page.locator('main a[href^="/"]').evaluateAll(items=>[...new Set(items.map(a=>a.getAttribute('href')))]);
const routes=[];
for(const href of links){const r=await page.request.get('http://127.0.0.1:3000'+href,{timeout:90000});routes.push({href,status:r.status()});}
await page.locator('.sunrise-faq-list summary').first().click();
if(!await page.locator('.sunrise-faq-list details').first().getAttribute('open').then(v=>v!==null))throw Error('FAQ failed');
await page.getByRole('button',{name:'Открыть меню',exact:true}).click();
await page.getByRole('navigation',{name:'Навигация',exact:true}).waitFor();
await page.keyboard.press('Escape');
await page.getByRole('navigation',{name:'Навигация',exact:true}).waitFor({state:'hidden'});
await page.getByRole('button',{name:'Включить светлую тему'}).click();
await page.screenshot({path:'artifacts/sunrise/light.png',fullPage:true});
const widths=[];
for(const width of [320,390,768,1024]){await page.setViewportSize({width,height:844});await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:`artifacts/sunrise/home-${width}.png`,fullPage:true});widths.push({width,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)});}
await page.goto('http://127.0.0.1:3000/docs/informaciya/home',{waitUntil:'networkidle',timeout:90000});
await page.screenshot({path:'artifacts/sunrise/wiki.png',fullPage:true});
const result={routes,widths,errors};fs.writeFileSync('artifacts/sunrise/checks.json',JSON.stringify(result,null,2));
console.log(JSON.stringify(result));await browser.close();
if(routes.some(r=>r.status!==200)||widths.some(r=>r.overflow)||errors.length)process.exitCode=1;

