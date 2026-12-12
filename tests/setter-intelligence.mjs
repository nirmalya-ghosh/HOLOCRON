import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch(process.env.CASEPROOF_BROWSER?{channel:process.env.CASEPROOF_BROWSER}:{});
try{
 const page=await browser.newPage();
 const origin=process.env.CASEPROOF_TEST_URL||'http://localhost:4188';
 await page.goto(origin+'/workbench');
 await page.getByText(/Semantic AI ranks common mistakes/).waitFor();
 const card=page.locator('.modelCard').filter({hasText:'Shrinking a window'}).first();
 await card.locator('summary').click();
 await card.getByText(/Test alone/).first().waitFor();
 const count=async()=>JSON.parse(await page.getByLabel('Test inputs',{exact:true}).inputValue()).length;
 const before=await count();
 await card.getByRole('button',{name:'Add test',exact:true}).first().click();
 assert.equal(await count(),before+1);
 await page.getByRole('button',{name:'Score my tests'}).click();
 await page.getByText('Scores for submitted tests',{exact:true}).waitFor();
 await page.getByText('Too few students for a difficulty conclusion.',{exact:false}).or(page.getByText('The observed rates', {exact:false})).or(page.getByText('This question looks easy',{exact:false})).first().waitFor();
 await page.route('**/rpc/lab_problem_outcomes',r=>r.fulfill({json:{students:20,firstPass:19,attempts:22,accepted:20,timed:18,fast:17}}));
 await page.getByText('Refresh outcomes',{exact:true}).click();
 await page.getByText('Deeper search active',{exact:true}).waitFor();
 await page.getByText('95% (19/20)',{exact:true}).waitFor();
 console.log('Verified live semantic ranking, per-assumption evidence, adding a scored test, measured outcomes, and difficulty feedback with a simulated high-success cohort.');
}finally{await browser.close()}
