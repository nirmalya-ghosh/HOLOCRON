import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const origin=process.env.CASEPROOF_TEST_URL||'http://localhost:4197';
const browser=await chromium.launch(process.env.CASEPROOF_BROWSER?{channel:process.env.CASEPROOF_BROWSER}:{});
try {
 const page=await browser.newPage({viewport:{width:1280,height:860}});
 let requests=0;
 await page.route('**/auth/v1/otp**',route=>{requests++;return route.fulfill({status:200,contentType:'application/json',body:'{}'})});
 await page.goto(origin+'/workbench');
 assert.equal(await page.getByLabel('Email address',{exact:true}).isVisible(),false);
 await page.getByText('Saved runs and publishing',{exact:true}).click();
 await page.getByRole('button',{name:'Email sign-in link'}).click();
 await page.getByText('Enter your email address to receive a sign-in link.').waitFor();
 const email=page.getByLabel('Email address',{exact:true});
 await email.fill('invalid');await email.press('Enter');
 await page.getByText('Enter a complete email address.').waitFor();
 assert.equal(requests,0);
 await email.fill('tester@example.com');await email.press('Enter');
 await page.getByText('Check your inbox for the sign-in link.').waitFor();
 assert.equal(requests,1);
 await page.getByText('Edit solutions',{exact:true}).click();
 const box=page.locator('.programPair .sourceBox').first();
 await box.locator('.token.keyword').first().waitFor();
 const colors=await box.evaluate(el=>['keyword','number','function'].map(k=>getComputedStyle(el.querySelector('.token.'+k)).color));
 assert.equal(new Set(colors).size,3);
 await page.getByRole('button',{name:'Run tests'}).click();
 await page.getByText('Largest end-of-case VM heap').waitFor();
 assert.match(await page.locator('.insightGrid').innerText(),/\d+ KiB/);
 for(const width of [390,1280]){
   await page.setViewportSize({width,height:844});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 }
 console.log('Validated inline email feedback, mocked sign-in, syntax colors, VM measurements and panel widths.');
} finally {await browser.close()}
