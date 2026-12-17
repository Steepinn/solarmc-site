import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const fixture='src/app/design-admin-check/page.tsx';
assert(!fs.existsSync(fixture),'Temporary fixture must not exist');
fs.mkdirSync('src/app/design-admin-check',{recursive:true});
fs.writeFileSync(fixture,'import { AdminDashboard } from "@/components/admin-dashboard"; export default function Page(){return <main style={{maxWidth:1400,margin:"30px auto",padding:20}}><AdminDashboard initialApps={[]} initialSupport={[]} /></main>}');
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.setDefaultTimeout(15000);
await page.addInitScript(()=>localStorage.setItem('solar-cookie-consent','accepted'));
try{
await page.goto('http://localhost:3002/',{waitUntil:'networkidle',timeout:90000});
await page.getByRole('button',{name:'Открыть меню'}).click();
await page.getByRole('dialog',{name:'Куда отправимся?'}).waitFor();
assert.equal(await page.getByRole('navigation',{name:'Навигация',exact:true}).getByRole('link').count(),12);
await page.screenshot({path:'artifacts/new-site/menu-new-desktop.png'});
await page.keyboard.press('Escape');
await page.getByRole('dialog').waitFor({state:'detached'});
assert(await page.getByRole('button',{name:'Открыть меню'}).evaluate(el=>el===document.activeElement));
await page.setViewportSize({width:390,height:844});
await page.getByRole('button',{name:'Открыть меню'}).click();
await page.getByRole('dialog').waitFor();
assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await page.screenshot({path:'artifacts/new-site/menu-new-mobile.png'});
await page.getByRole('button',{name:'Закрыть меню',exact:true}).click();
await page.getByRole('dialog').waitFor({state:'detached'});
await page.setViewportSize({width:1440,height:1000});
await page.route('**/api/admin/**',route=>route.fulfill({json:{error:"preview",users:[],total:0,players:[]}}));
await page.goto('http://localhost:3002/design-admin-check',{waitUntil:'networkidle'});
const nav=page.getByRole('navigation',{name:'Разделы админки'});
for(const name of ['Заявки','Тикеты','Сервер','Онлайн','Пользователи','Ачивки','Роли','Инструменты','Обзор']){
await nav.getByRole('button',{name,exact:true}).click();
assert.equal(await nav.getByRole('button',{name,exact:true}).getAttribute('aria-current'),'page');
}
await page.screenshot({path:'artifacts/new-site/admin-new-desktop.png',fullPage:true});
await page.setViewportSize({width:390,height:844});
assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await page.screenshot({path:'artifacts/new-site/admin-new-mobile.png',fullPage:true});
console.log('PASS: menu desktop/mobile, Escape, focus restoration, all nine admin sections, no horizontal overflow. Preview uses empty fixtures; no staff actions performed.');
}catch(error){console.log('URL',page.url());console.log((await page.locator('body').innerText()).slice(0,2000));throw error;}finally{await browser.close();fs.unlinkSync(fixture);fs.rmdirSync('src/app/design-admin-check')}


