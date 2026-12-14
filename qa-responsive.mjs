import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
})
const problems = []
const widths = [320, 360, 390, 768, 1024, 1440]

async function visit(page, width, label, theme) {
  await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' })
  await page.evaluate((nextTheme) => {
    localStorage.clear()
    localStorage.setItem('helios:theme', nextTheme)
  }, theme)
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForSelector('.trail-panel')
  await page.waitForTimeout(300)
  assert.equal(
    await page.evaluate(() => document.documentElement.dataset.theme),
    theme,
    `${label} did not apply the ${theme} theme`,
  )

  const checkOverflow = async (screen) => {
    const result = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }))
    assert(
      result.scrollWidth <= result.innerWidth + 1,
      `${label} ${screen} overflows: ${JSON.stringify(result)}`,
    )
  }

  await checkOverflow('overview')

  const mobileNavVisible = await page.locator('.mobile-nav').isVisible()
  if (mobileNavVisible) {
    await page.locator('.mobile-nav button').filter({ hasText: 'Log' }).click()
  } else {
    await page.locator('.nav-tab').filter({ hasText: 'Study log' }).click()
  }
  await page.waitForSelector('.records-panel')
  await checkOverflow('records')

  if (mobileNavVisible) {
    await page.locator('.mobile-nav button').filter({ hasText: 'Coach' }).click()
  } else {
    await page.locator('.nav-tab').filter({ hasText: 'Coach' }).click()
  }
  await page.waitForSelector('.coach-chat')
  await checkOverflow('coach')

  await page.locator('.topbar__add').click()
  await page.waitForSelector('.modal-panel--form')
  await page.waitForTimeout(250)
  await checkOverflow('session dialog')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.modal-panel--form', { state: 'detached' })
  await checkOverflow('after dialog close')

  await page
    .locator('.site-footer')
    .getByRole('button', { name: 'Settings' })
    .click()
  await page.waitForSelector('.modal-panel--settings')
  await page.waitForTimeout(250)
  await checkOverflow('settings dialog')
  assert.equal(
    await page.locator('.theme-switch button[aria-pressed="true"]').count(),
    1,
  )
  await page.keyboard.press('Escape')
  await page.waitForSelector('.modal-panel--settings', { state: 'detached' })
  await checkOverflow('after settings close')

  if (width === 320 && theme === 'light') {
    await page.locator('.topbar__add').click()
    await page.waitForSelector('.modal-panel--form')
    await page.waitForTimeout(350)
    await page.screenshot({
      path: 'qa-output/mobile-320-form.jpg',
      type: 'jpeg',
      quality: 84,
    })
  }

  console.log(`PASS ${label} overview, records, coach, dialog, Escape and no overflow`)
}

for (const theme of ['light', 'dark']) {
  for (const width of widths) {
    const context = await browser.newContext({
      viewport: { width, height: width <= 760 ? 844 : 1000 },
      colorScheme: 'light',
      isMobile: width <= 760,
      hasTouch: width <= 760,
    })
    await context.addInitScript(() => {
      sessionStorage.setItem('helios:intro:v1', '1')
    })
    const page = await context.newPage()
    page.on('console', (message) => {
      if (message.type() === 'error') {
        problems.push(`${width}px ${theme} console: ${message.text()}`)
      }
    })
    page.on('pageerror', (error) => {
      problems.push(`${width}px ${theme} pageerror: ${error.message}`)
    })
    await visit(page, width, `${width}px ${theme}`, theme)
    await context.close()
  }
}

// Reduced-motion mode should render the whole dashboard and keep dialogs usable.
const reduced = await browser.newContext({
  viewport: { width: 1024, height: 900 },
  colorScheme: 'light',
  reducedMotion: 'reduce',
})
const reducedPage = await reduced.newPage()
reducedPage.on('pageerror', (error) => problems.push(`reduced pageerror: ${error.message}`))
await reducedPage.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' })
await reducedPage.waitForSelector('.trail-panel')
assert.equal(await reducedPage.locator('.intro-curtain').count(), 0)
assert.equal(await reducedPage.locator('.recent-row').count(), 4)
await reducedPage.locator('.topbar__settings').click()
await reducedPage.waitForSelector('.modal-panel--settings')
await reducedPage.keyboard.press('Escape')
await reducedPage.waitForSelector('.modal-panel--settings', { state: 'detached' })
console.log('PASS reduced motion render and dialog Escape path')

assert.deepEqual(problems, [])
console.log('PROBLEMS: []')
await browser.close()
