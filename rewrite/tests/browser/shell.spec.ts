import {test,expect} from '@playwright/test'
test('self-contained preview identifies the build',async({page})=>{
 const external:string[]=[]
 page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4193/')) external.push(r.url())})
 await page.goto('/')
 await expect(page.locator('#revision')).toHaveText(/LOCAL|[a-f0-9]{8}/)
 await expect(page.locator('h1')).toContainText('KARTBLITZ')
 expect(external).toEqual([])
})
