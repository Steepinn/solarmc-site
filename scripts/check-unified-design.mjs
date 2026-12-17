import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const fixture = 'src/app/design-check/page.tsx';
fs.mkdirSync('src/app/design-check',{recursive:true});
fs.writeFileSync(fixture, 'import { ApplicationForm } from "@/components/application-form"; export default function Page(){return <main style={{maxWidth:800,margin:"40px auto",padding:24}}><ApplicationForm /></main>}');
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
await page.addInitScript(()=>{sessionStorage.setItem('solar-splash-seen','1');localStorage.setItem('solar-cookie-consent','accepted')});
page.setDefaultTimeout(15000); let payload;
await page.route('**/api/auth/me',route=>route.fulfill({json:{user:{mcNick:'SolarTester'}}}));
await page.route('**/api/applications',async route=>{payload=route.request().postDataJSON();await route.fulfill({status:503,json:{error:'test_failure'}})});
try {
 await page.goto('http://localhost:3001/design-check',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('input')?.value==='SolarTester'); await page.getByLabel('Ник в Minecraft',{exact:true}).fill('SolarTester');
 await page.getByRole('button',{name:'Продолжить'}).click();
 assert.equal(await page.getByText('Шаг 1 из 3',{exact:false}).count(),1);
 await page.getByLabel('Имя',{exact:true}).fill('Тест');
 await page.getByLabel('Возраст',{exact:true}).fill('20');
 await page.getByLabel('Откуда узнал о Solar?').fill('Друг');
 await page.getByRole('button',{name:'Продолжить'}).click();
 for(const name of ['Хобби / спорт','О себе','Опыт в Minecraft','Планы на сервере']) await page.getByLabel(name,{exact:true}).fill('Тестовый ответ');
 await page.getByRole('button',{name:'Назад'}).click();
 assert.equal(await page.getByLabel('Имя',{exact:true}).inputValue(),'Тест');
 await page.getByRole('button',{name:'Продолжить'}).click();
 assert.equal(await page.getByPlaceholder('Строительство, футбол...').inputValue(),'Тестовый ответ');
 await page.getByRole('button',{name:'Продолжить'}).click();
 await page.getByLabel('Я согласен с',{exact:false}).check();
 await page.getByLabel('Подтверждаю, что мне исполнилось 14 лет.').check();
 await page.getByRole('button',{name:'Отправить заявку'}).click();
 await page.getByRole('alert').getByText('Не удалось отправить заявку',{exact:true}).waitFor();
 assert.deepEqual(Object.keys(payload).sort(),['mcNick','realName','age','hobby','source','aboutSelf','experience','plans','rulesRead','weekdayHours','weekendHours','ideaKnown','rulesAgreed','ageConfirmed'].sort());
 assert.equal(payload.hobby,'Тестовый ответ');assert.equal(payload.rulesAgreed,true);
 assert.equal(await page.getByRole('button',{name:'Отправить заявку'}).isEnabled(),true);
 console.log('PASS: step validation, back navigation, answer retention, unchanged payload, retry after server error');
 await page.unroute('**/api/auth/me');
 await page.unroute('**/api/applications');
 for(const [name,path] of [['wiki','/docs/informaciya/home'],['applications','/applications']]){
 await page.goto('http://localhost:3001'+path,{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{await document.fonts.ready;document.querySelectorAll('img').forEach(i=>i.loading='eager');await Promise.all(Array.from(document.images).map(i=>i.decode().catch(()=>{})))});
 await page.screenshot({path:`artifacts/new-site/${name}-updated.png`,fullPage:true});
 await page.setViewportSize({width:390,height:844});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${name} mobile overflow`);
 await page.screenshot({path:`artifacts/new-site/${name}-mobile-updated.png`,fullPage:true});
 await page.setViewportSize({width:1440,height:1000});
 }
 console.log('PASS: wiki and applications desktop/mobile');
} finally {await browser.close();fs.unlinkSync(fixture);fs.rmdirSync('src/app/design-check')}





