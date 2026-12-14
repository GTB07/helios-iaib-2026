import { chromium } from 'playwright'
import fs from 'node:fs'

const base = 'http://127.0.0.1:4173'
const out = 'qa-output'
fs.mkdirSync(out, { recursive: true })

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
})
const context = await browser.newContext({
  viewport: { width: 1440, height: 1050 },
  deviceScaleFactor: 1,
})
await context.addInitScript(() => {
  sessionStorage.setItem('helios:intro:v1', '1')
})
const page = await context.newPage()
const problems = []
page.on('console', (message) => {
  if (message.type() === 'error') problems.push(`console: ${message.text()}`)
})
page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`))

await page.goto(base, { waitUntil: 'networkidle' })
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('.trail-panel')
await page.waitForTimeout(1200)

const alerts = await page.locator('.alert__content > p:last-child').allTextContents()
const goalText = await page.locator('.goal-card').innerText()
const chartText = await page.locator('.subject-chart').innerText()

console.log('ALERTS:', JSON.stringify(alerts, null, 2))
console.log('GOAL:', JSON.stringify(goalText))
console.log('CHART:', JSON.stringify(chartText))
console.log('H1:', await page.locator('h1').first().innerText())

await page.screenshot({ path: `${out}/desktop-home.png`, fullPage: true })

const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
})
await mobile.addInitScript(() => {
  sessionStorage.setItem('helios:intro:v1', '1')
})
const mobilePage = await mobile.newPage()
mobilePage.on('console', (message) => {
  if (message.type() === 'error') problems.push(`mobile console: ${message.text()}`)
})
mobilePage.on('pageerror', (error) => problems.push(`mobile pageerror: ${error.message}`))
await mobilePage.goto(base, { waitUntil: 'networkidle' })
await mobilePage.waitForSelector('.trail-panel')
await mobilePage.waitForTimeout(1000)
await mobilePage.screenshot({ path: `${out}/mobile-home.png`, fullPage: true })
console.log(
  'MOBILE OVERFLOW:',
  await mobilePage.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  })),
)

console.log('PROBLEMS:', JSON.stringify(problems, null, 2))
await browser.close()
