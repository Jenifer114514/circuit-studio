// Run on macOS with Safari's Remote Automation enabled and the server on port 8000.
const {Builder,By,until}=require('selenium-webdriver');const assert=require('node:assert/strict');const {Select}=require('selenium-webdriver/lib/select');
(async()=>{let driver;try{
 console.log('::notice::Starting SafariDriver');driver=await new Builder().forBrowser('safari').build();await driver.manage().setTimeouts({implicit:3000,script:30000});
 await driver.get(process.env.BASE_URL||'http://127.0.0.1:8000/');await driver.wait(until.elementLocated(By.css('#lib button')),10000);
 console.log('::notice::Browser '+await driver.executeScript('return navigator.userAgent'));
 await driver.findElement(By.id('learn-open')).click();await new Select(driver.findElement(By.id('lesson-select'))).selectByValue('rc');await driver.findElement(By.id('lesson-create')).click();
 await driver.wait(async()=>await driver.findElement(By.id('name')).getAttribute('value')==='学習: RC充電',10000);
 await driver.findElement(By.id('sim-open')).click();await new Select(driver.findElement(By.id('sim-mode'))).selectByValue('transient');await driver.findElement(By.id('sim-run')).click();assert.match(await driver.findElement(By.id('sim-result')).getText(),/ノード電圧の推移/);
 console.log('::notice::Basic transient passed');await driver.findElement(By.id('spice-run')).click();await driver.wait(async()=>await driver.findElement(By.id('spice-run')).isEnabled(),30000);const output=await driver.findElement(By.id('sim-result')).getText();assert.match(output,/No\. of Data Rows\s*:\s*[1-9]/);assert.ok(await driver.findElement(By.css('[aria-label="ngspice過渡電圧波形"]')).isDisplayed());
 console.log('::notice::ngspice passed');await driver.findElement(By.id('sim-close')).click();await driver.findElement(By.id('pcb-open')).click();assert.equal((await driver.findElements(By.css('#pcb-svg [data-pcb-pin]'))).length,6);await driver.findElement(By.id('pcb-close')).click();
 console.log('::notice::PCB passed');await driver.findElement(By.id('view3d-open')).click();await driver.wait(async()=>!(await driver.findElement(By.id('view3d-status')).getText()).includes('読み込み中'),30000);assert.match(await driver.findElement(By.id('view3d-status')).getText(),/概略表示です/);assert.equal((await driver.findElements(By.css('#view3d-host canvas'))).length,1);await driver.findElement(By.id('view3d-close')).click();
 await driver.wait(async()=>(await driver.findElement(By.id('st')).getText()).includes('保存済み'),10000);await driver.navigate().refresh();await driver.wait(async()=>await driver.findElement(By.id('name')).getAttribute('value')==='学習: RC充電',10000);
 console.log('Safari: learn, save/reload, DC/RC transient, ngspice WASM, PCB, WebGL 3D passed');
 }finally{if(driver)await driver.quit()}
})().catch(e=>{console.error(e);console.log('::error::'+String(e.stack||e).replace(/%/g,'%25').replace(/\r/g,'%0D').replace(/\n/g,'%0A'));process.exitCode=1});
