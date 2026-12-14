import fs from 'node:fs'
import { chromium } from 'playwright'

fs.mkdirSync('docs/screenshots', { recursive: true })

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
})

// Capture the entrance before the once-per-session guard is set.
const introContext = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  colorScheme: 'light',
})
const introPage = await introContext.newPage()
await introPage.addInitScript(() => {
  localStorage.setItem('helios:theme', 'light')
  const originalSetTimeout = window.setTimeout
  window.setTimeout = (callback, delay, ...args) => {
    if (delay >= 3200 && delay <= 3500) return 0
    return originalSetTimeout(callback, delay, ...args)
  }
  const style = document.createElement('style')
  style.textContent = [
    '.intro-sun__rays,.intro-day__pulse,.intro-skip__dot,.intro-mote{animation:none!important}',
    '.intro-sun__rays{opacity:.4!important}',
    '.intro-curtain,.intro-world,.intro-flare{animation:none!important}',
  ].join('')
  if (document.head) document.head.append(style)
  else
    document.addEventListener('DOMContentLoaded', () => document.head.append(style), {
      once: true,
    })
})
await introPage.goto('http://127.0.0.1:4173', { waitUntil: 'domcontentloaded' })
await introPage.waitForSelector('.intro-curtain')
await introPage.waitForTimeout(3200)
await introPage.screenshot({
  path: 'docs/screenshots/intro-desktop.jpg',
  type: 'jpeg',
  quality: 84,
})
await introContext.close()

async function setPageTheme(page, theme) {
  await page.evaluate((nextTheme) => {
    localStorage.setItem('helios:theme', nextTheme)
  }, theme)
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForSelector('.trail-panel')
  await page.waitForTimeout(1300)
}

const desktop = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
})
await desktop.addInitScript(() => {
  sessionStorage.setItem('helios:intro:v1', '1')
})
const page = await desktop.newPage()
await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' })
await page.evaluate(() => localStorage.clear())
await setPageTheme(page, 'light')

await page.screenshot({
  path: 'docs/screenshots/overview-desktop.jpg',
  type: 'jpeg',
  quality: 84,
  fullPage: true,
})

await page.locator('.nav-tab').filter({ hasText: 'Coach' }).click()
await page.waitForSelector('.learning-map')
await page.waitForTimeout(900)
await page.screenshot({
  path: 'docs/screenshots/coach-desktop.jpg',
  type: 'jpeg',
  quality: 84,
  fullPage: true,
})
await page.addStyleTag({
  content: '.site-header { position: absolute !important; }',
})
await page.locator('.learning-map').screenshot({
  path: 'docs/screenshots/learning-map-desktop.jpg',
  type: 'jpeg',
  quality: 88,
})

await page.locator('.nav-tab').filter({ hasText: 'This week' }).click()
await page.waitForSelector('.trail-panel')
await setPageTheme(page, 'dark')
await page.screenshot({
  path: 'docs/screenshots/overview-dark.jpg',
  type: 'jpeg',
  quality: 84,
  fullPage: true,
})
await page.locator('.nav-tab').filter({ hasText: 'Coach' }).click()
await page.waitForSelector('.learning-map')
await page.waitForTimeout(900)
await page.screenshot({
  path: 'docs/screenshots/coach-dark.jpg',
  type: 'jpeg',
  quality: 84,
  fullPage: true,
})
await page.addStyleTag({
  content: '.site-header { position: absolute !important; }',
})
await page.locator('.learning-map').screenshot({
  path: 'docs/screenshots/learning-map-dark.jpg',
  type: 'jpeg',
  quality: 88,
})

const mobile = await browser.newContext({
  viewport: { width: 390, height: 1200 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
})
await mobile.addInitScript(() => {
  sessionStorage.setItem('helios:intro:v1', '1')
})
const mobilePage = await mobile.newPage()
await mobilePage.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' })
await mobilePage.evaluate(() => localStorage.clear())
await setPageTheme(mobilePage, 'light')
await mobilePage.screenshot({
  path: 'docs/screenshots/overview-mobile.jpg',
  type: 'jpeg',
  quality: 84,
})
await setPageTheme(mobilePage, 'dark')
await mobilePage.screenshot({
  path: 'docs/screenshots/overview-mobile-dark.jpg',
  type: 'jpeg',
  quality: 84,
})

// A viewport-sized modal capture avoids fixed-layer artifacts in full-page images.
await mobilePage.setViewportSize({ width: 390, height: 844 })
await mobilePage.locator('.topbar__add').click()
await mobilePage.waitForSelector('.modal-panel--form')
await mobilePage.waitForTimeout(400)
await mobilePage.screenshot({
  path: 'qa-output/mobile-form-viewport.jpg',
  type: 'jpeg',
  quality: 84,
})

await browser.close()
