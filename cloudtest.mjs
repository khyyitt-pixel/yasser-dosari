import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] })
const p = await b.newPage()
const errs = [], reqs = []
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message))
p.on('console', m => { if (m.type()==='error') errs.push(m.text().slice(0,120)) })
p.on('request', r => { if (r.url().includes('supabase.co')) reqs.push(r.url().split('/').slice(-1)[0]) })
await p.goto('http://localhost:4181/#/library', { waitUntil: 'networkidle2', timeout: 60000 })
await new Promise(r => setTimeout(r, 6000))
const info = await p.evaluate(() => ({ text: document.body.innerText.slice(0,200), ls: Object.keys(localStorage) }))
console.log(JSON.stringify({ errs: errs.slice(0,4), reqs: reqs.slice(0,6), info }))
await b.close()
