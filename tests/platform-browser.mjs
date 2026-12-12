import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const origin=process.env.CASEPROOF_TEST_URL||'http://localhost:4197';
const browser=await chromium.launch(process.env.CASEPROOF_BROWSER?{channel:process.env.CASEPROOF_BROWSER}:{});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto(origin+'/practice');
 await page.getByRole('textbox',{name:'Search problems'}).fill('balance');
 await page.getByLabel('Bookmark Balance Point').click();
 await page.getByRole('link',{name:'Balance Point',exact:true}).click();
 await page.getByRole('button',{name:'Hints',exact:true}).click();
 await page.getByText('Hint 1',{exact:true}).click();
 await page.getByRole('textbox',{name:'Solution',exact:true}).fill('function solve(a){return a.findIndex((_,i)=>a.slice(0,i).reduce((x,y)=>x+y,0)===a.slice(i+1).reduce((x,y)=>x+y,0))}');
 await page.getByRole('button',{name:'Submit for practice'}).click();
 await page.getByRole('status').filter({hasText:'Accepted'}).first().waitFor();
 await page.getByRole('button',{name:'History',exact:true}).click();
 await page.locator('summary').filter({hasText:'Accepted'}).first().waitFor();
 await page.reload();
 assert.match(await page.getByLabel('Solution',{exact:true}).inputValue(),/findIndex/);
 await page.goto(origin+'/practice?id=segment-v1');
 await page.getByRole('button',{name:'Run input',exact:true}).click();
 await page.getByRole('status').filter({hasText:'Accepted'}).first().waitFor();
 await page.getByText('Audit this solution in Setter Studio').click();
 await page.getByRole('button',{name:'Find a failing input',exact:true}).click();
 await page.getByRole('heading',{name:'Window trace'}).waitFor();
 await page.getByRole('button',{name:'Add input and run tests',exact:true}).click();
 await page.locator('.caseDetail.issue summary').filter({hasText:'Wrong answer'}).first().waitFor();
 await page.getByText('More testing options',{exact:true}).click();
 await page.getByRole('button',{name:'Compare candidate coverage'}).click();
 await page.getByText('Compare coverage with tests removed').click();
 await page.getByRole('checkbox').last().uncheck();
 await page.getByText(/now survives the retained tests/).waitFor();
 await page.goto(origin+'/practice');
 await page.getByLabel('All statuses').selectOption('Solved');
 await page.locator('tbody').getByRole('link',{name:'Balance Point',exact:true}).waitFor();
 assert.equal(await page.locator('.platform tbody tr').count(),1);
 console.log('Passed search, bookmark, editor, grading, history, reload, draft handoff, audit trace, regression and solved filter.');
}finally{await browser.close()}

