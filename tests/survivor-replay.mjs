import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch(process.env.CASEPROOF_BROWSER?{channel:process.env.CASEPROOF_BROWSER}:{});
try{
 const context=await browser.newContext(), page=await context.newPage();
 await page.goto((process.env.CASEPROOF_TEST_URL||'http://localhost:4188')+'/workbench');
 await page.getByRole('button',{name:'Show test coverage'}).click();
 await page.getByText('0 of 2 caught',{exact:true}).waitFor();
 await page.getByRole('button',{name:/Strict threshold.*Survives/}).click();
 const add=page.getByRole('button',{name:'Add failing input to suite'});
 await add.waitFor();
 const witness=await add.locator('..').locator('p code').innerText();
 await add.click();
 await page.getByText(/previously 0/).waitFor();
 assert.match(await page.getByText(/previously 0/).innerText(),/[12] of 2 caught/);
 await page.getByText(/Offline replay ready/).waitFor();
 await context.setOffline(true);
 await page.reload();
 await page.getByRole('button',{name:'Replay saved survivor audit'}).click();
 await add.waitFor();
 await page.getByText('0 of 2 caught',{exact:true}).waitFor();
 assert.equal(await add.locator('..').locator('p code').innerText(),witness);
 console.log('Verified detection change and offline reload/re-execution with identical witness '+witness);
}finally{await browser.close()}
