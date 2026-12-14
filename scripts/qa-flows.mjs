import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright'

const base = 'http://127.0.0.1:4173'
const out = 'qa-output'
fs.mkdirSync(out, { recursive: true })
const problems = []

function watch(page, label) {
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`${label} console: ${message.text()}`)
  })
  page.on('pageerror', (error) => problems.push(`${label} pageerror: ${error.message}`))
}

async function alertTexts(page) {
  return page.locator('.alert__content > p:last-child').allTextContents()
}

async function goHome(page, mobile = false) {
  if (mobile) {
    await page.locator('.mobile-nav button').filter({ hasText: 'Home' }).click()
  } else {
    await page.locator('.nav-tab').filter({ hasText: 'This week' }).click()
  }
  await page.waitForSelector('.trail-panel')
}

async function goRecords(page, mobile = false) {
  if (mobile) {
    await page.locator('.mobile-nav button').filter({ hasText: 'Log' }).click()
  } else {
    await page.locator('.nav-tab').filter({ hasText: 'Study log' }).click()
  }
  await page.waitForSelector('.records-panel, .records-empty')
}

async function goCoach(page, mobile = false) {
  if (mobile) {
    await page.locator('.mobile-nav button').filter({ hasText: 'Coach' }).click()
  } else {
    await page.locator('.nav-tab').filter({ hasText: 'Coach' }).click()
  }
  await page.waitForSelector('.coach-chat')
}

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
})
const desktop = await browser.newContext({
  viewport: { width: 1440, height: 1050 },
  colorScheme: 'light',
})
const page = await desktop.newPage()
watch(page, 'desktop')

// Entrance animation, skip path and once-per-browser-session guard.
await page.goto(base, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('.intro-curtain')
await page.waitForTimeout(1000)
assert.equal(await page.locator('.intro-curtain').isVisible(), true)
assert.equal(await page.locator('.intro-word').textContent(), 'helios.')
await page.mouse.click(14, 14)
await page.waitForSelector('.intro-curtain', { state: 'detached' })
assert.equal(
  await page.evaluate(() => sessionStorage.getItem('helios:intro:v1')),
  '1',
)
await page.evaluate(() => localStorage.clear())
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('.trail-panel')
assert.equal(await page.locator('.intro-curtain').count(), 0)
console.log('PASS entrance animation, skip and once-per-session guard')

// A fresh session also dismisses the entrance automatically.
const autoContext = await browser.newContext({
  viewport: { width: 1024, height: 900 },
  colorScheme: 'light',
})
const autoPage = await autoContext.newPage()
await autoPage.goto(base, { waitUntil: 'domcontentloaded' })
await autoPage.waitForSelector('.intro-curtain')
await autoPage.waitForSelector('.intro-curtain', {
  state: 'detached',
  timeout: 8000,
})
assert.equal(
  await autoPage.evaluate(() => sessionStorage.getItem('helios:intro:v1')),
  '1',
)
await autoContext.close()
console.log('PASS entrance auto-dismiss')

// Brand, theme bootstrapping and persistence.
assert.match(await page.title(), /^HELIOS/)
assert.equal((await page.locator('.brand-word').innerText()).trim(), 'helios.')
assert.equal(await page.evaluate(() => localStorage.getItem('helios:theme')), 'light')
assert.equal(
  await page.evaluate(() => Boolean(localStorage.getItem('helios:state:v1'))),
  true,
)
await page.locator('.topbar__theme').click()
await page.waitForFunction(
  () => document.documentElement.dataset.theme === 'dark',
)
assert.equal(await page.evaluate(() => localStorage.getItem('helios:theme')), 'dark')
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('.trail-panel')
assert.equal(
  await page.evaluate(() => document.documentElement.dataset.theme),
  'dark',
)
await page.locator('.topbar__theme').click()
await page.waitForFunction(
  () => document.documentElement.dataset.theme === 'light',
)
console.log('PASS HELIOS branding, theme toggle, theme persistence and storage key')

// Demo math and required alert copy.
let alerts = await alertTexts(page)
assert(alerts.includes("You haven't studied Science for 3 days. Time to revise it!"))
assert(alerts.includes("You're 7 hours short of this week's target."))
const initialGoal = await page.locator('.goal-card').innerText()
assert.match(initialGoal, /30%[\s\S]*3h[\s\S]*10h/)
assert.equal(await page.locator('.subject-row').count(), 4)
console.log('PASS demo seed, required alerts and goal math')

// Records screen and CSS filter behavior.
await goRecords(page)
await page.screenshot({ path: `${out}/desktop-records.png`, fullPage: true })
await page.locator('#record-search').fill('Cold War')
assert.match(await page.locator('.filter-foot').innerText(), /Showing 1 of 7 records/)
await page.locator('.filter-clear-input').click()
await page.locator('.filter-grid select').selectOption({ label: 'Science' })
assert.equal(await page.locator('.record-row').count(), 2)
await page.locator('.range-presets button', { hasText: 'Last 7 days' }).click()
assert.equal(await page.locator('.record-row').count(), 2)
await page.getByRole('button', { name: /Reset filters/i }).click()
assert.equal(await page.locator('.record-row').count(), 7)
console.log('PASS search, subject filter, date filter and reset filters')

// Validation and add.
await page.locator('.topbar__add').click()
await page.waitForSelector('.modal-panel--form')
await page.locator('.modal-panel').getByRole('button', { name: 'Log session' }).click()
assert.equal(await page.locator('.field__error').count(), 3)
assert.match(await page.locator('.form-error').innerText(), /highlighted fields/i)
console.log('PASS required-field validation on add')

await page.locator('#session-subject').fill('Science')
await page.locator('#session-minutes').fill('30')
await page.locator('.confidence-choice').nth(3).click()
await page.locator('#session-topic').fill('Revision: cell division')
await page.screenshot({ path: `${out}/desktop-add-dialog.png`, fullPage: true })
await page.locator('.modal-panel').getByRole('button', { name: 'Log session' }).click()
await page.waitForSelector('.modal-panel--form', { state: 'detached' })
assert.match(await page.locator('.toast').innerText(), /Session saved/)
await goHome(page)
assert.equal(await page.locator('.recent-row').count(), 4)
assert.equal((await alertTexts(page)).some((text) => text.includes('studied Science for')), false)
assert((await alertTexts(page)).some((text) => text.includes("You're 6.5 hours short")))
console.log('PASS add session updates chart, alerts and history')

// Persistence after refresh.
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('.trail-panel')
assert.equal(await page.locator('.recent-row').count(), 4)
await goRecords(page)
assert.equal(await page.locator('.record-row').count(), 8)
console.log('PASS add persisted through refresh in localStorage')

// Edit the newest record.
await page.locator('.record-row').first().getByRole('button', { name: /Edit/ }).click()
await page.waitForSelector('.modal-panel--form')
assert.equal(await page.locator('#session-subject').inputValue(), 'Science')
await page.locator('.quick-minutes button', { hasText: '45m' }).click()
await page.locator('.modal-panel').getByRole('button', { name: 'Save changes' }).click()
await page.waitForSelector('.modal-panel--form', { state: 'detached' })
assert.match(await page.locator('.toast').innerText(), /Session updated/)
assert.match(await page.locator('.record-row').first().innerText(), /45m/)
console.log('PASS edit recalculates the saved record')

// Delete and undo.
await page.locator('.record-row').first().getByRole('button', { name: /Delete/ }).click()
await page.waitForSelector('.modal-panel--confirm')
await page.screenshot({ path: `${out}/desktop-delete-confirm.png`, fullPage: true })
await page.locator('.modal-panel--confirm').getByRole('button', { name: 'Delete session' }).click()
await page.waitForSelector('.modal-panel--confirm', { state: 'detached' })
assert.equal(await page.locator('.record-row').count(), 7)
assert.match(await page.locator('.toast').innerText(), /Session deleted/)
await page.locator('.toast__undo').click()
assert.equal(await page.locator('.record-row').count(), 8)
console.log('PASS delete confirmation and undo')

// Goal change and resulting progress/alert updates.
await goHome(page)
await page.locator('.goal-edit').click()
await page.waitForSelector('.modal-panel--settings')
assert.match(
  await page.locator('.theme-switch button[aria-pressed="true"]').innerText(),
  /Light/,
)
await page.locator('.theme-switch button').filter({ hasText: 'Dark' }).click()
await page.waitForFunction(
  () => document.documentElement.dataset.theme === 'dark',
)
await page.locator('.theme-switch button').filter({ hasText: 'Light' }).click()
await page.waitForFunction(
  () => document.documentElement.dataset.theme === 'light',
)
await page.locator('#weekly-goal').fill('8')
await page.locator('.modal-panel').getByRole('button', { name: 'Save settings' }).click()
await page.waitForSelector('.modal-panel--settings', { state: 'detached' })
await goHome(page)
assert.match(await page.locator('.goal-card').innerText(), /8h[\s\S]*target/)
assert((await alertTexts(page)).some((text) => text.includes("You're 4.3 hours short")))
console.log('PASS weekly goal edit updates progress and smart alert')

// JSON download contains the current local state.
await goHome(page)
const downloadPromise = page.waitForEvent('download')
await page
  .locator('.site-footer')
  .getByRole('button', { name: 'Download data' })
  .click()
const download = await downloadPromise
assert.match(download.suggestedFilename(), /^helios-\d{4}-\d{2}-\d{2}\.json$/)
const downloadPath = await download.path()
const exported = JSON.parse(fs.readFileSync(downloadPath, 'utf8'))
assert.equal(exported.app, 'HELIOS')
assert.equal(exported.theme, 'light')
assert.equal(exported.sessions.length, 8)
assert.equal(exported.settings.weeklyGoalHours, 8)
console.log('PASS download data produces a valid HELIOS JSON backup')

// Coach screen and prompt.
await goCoach(page)
await page.screenshot({ path: `${out}/desktop-coach.png`, fullPage: true })
const messagesBefore = await page.locator('.chat-message').count()
await page.locator('.prompt-cloud button', { hasText: 'What should I study today?' }).click()
assert((await page.locator('.chat-message').count()) > messagesBefore)
assert.match(await page.locator('.coach-stat').first().innerText(), /4\.3h/)
assert.equal(await page.locator('.coach-ask__send').isDisabled(), true)

const typedBefore = await page.locator('.chat-message').count()
await page.locator('#coach-question').fill('How is History going?')
await page.locator('#coach-question').press('Enter')
await page.waitForFunction(
  (count) => document.querySelectorAll('.chat-message').length >= count + 2,
  typedBefore,
)
assert.match(
  await page.locator('.chat-message--coach p').last().innerText(),
  /^History:/,
)
assert.equal(await page.locator('#coach-question').inputValue(), '')

await page.locator('#coach-question').fill('How is my confidence?')
await page.locator('#coach-question').press('Enter')
await page.waitForFunction(
  (count) => document.querySelectorAll('.chat-message').length >= count + 4,
  typedBefore,
)
assert.match(
  await page.locator('.chat-message--coach p').last().innerText(),
  /lowest confidence/,
)
console.log('PASS local coach prompt, typed subject answer and typed confidence answer')

// Revision map selection opens a prefilled session for that subject.
assert((await page.locator('.map-node').count()) >= 3)
const scienceNode = page.getByRole('button', { name: /^Science:/ })
await scienceNode.click()
assert.equal(await scienceNode.getAttribute('aria-pressed'), 'true')
assert.match(await page.locator('.map-detail h3').innerText(), /^Science$/)
await page.getByRole('button', { name: 'Log Science' }).click()
await page.waitForSelector('.session-form')
assert.equal(await page.locator('#session-subject').inputValue(), 'Science')
await page.locator('.modal-head .icon-button').click()
console.log('PASS revision map selects a stop and prefills the session')

// Start fresh from demo banner.
await goHome(page)
await page.locator('.demo-banner__action').click()
await page.waitForSelector('.modal-panel--confirm')
await page.locator('.modal-panel--confirm').getByRole('button', { name: 'Start fresh' }).click()
await page.waitForSelector('.demo-banner', { state: 'detached' })
assert.equal(await page.locator('.recent-row').count(), 0)
assert.match(await page.locator('.goal-card').innerText(), /8h[\s\S]*target/)
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('.trail-panel')
assert.equal(await page.locator('.recent-row').count(), 0)
assert.equal(await page.locator('.demo-banner').count(), 0)
console.log('PASS start fresh clears demo, keeps goal, persists empty state')

// Restore demo through empty-state CTA and persistence.
await page.locator('.empty-banner').getByRole('button', { name: 'Load sample week' }).click()
await page.waitForSelector('.demo-banner')
assert.equal(await page.locator('.recent-row').count(), 4)
assert.match(await page.locator('.goal-card').innerText(), /10h[\s\S]*target/)
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('.trail-panel')
assert.equal(await page.locator('.demo-banner').count(), 1)
console.log('PASS load demo from empty state and persist demo mode')

// Future-date validation.
await page.locator('.topbar__add').click()
await page.waitForSelector('.modal-panel--form')
await page.locator('#session-date').fill('2030-01-01')
await page.locator('#session-subject').fill('Science')
await page.locator('#session-minutes').fill('25')
await page.locator('.confidence-choice').nth(2).click()
await page.locator('.modal-panel').getByRole('button', { name: 'Log session' }).click()
assert.match(await page.locator('#date-error').innerText(), /future/i)
await page.locator('.modal-head .icon-button').click()
console.log('PASS impossible/future date validation')

// Existing StudySprint data is read once, then rewritten under the HELIOS key.
const savedState = await page.evaluate(() => localStorage.getItem('helios:state:v1'))
assert(savedState)
await page.evaluate((raw) => {
  localStorage.removeItem('helios:state:v1')
  localStorage.setItem('studysprint:state:v1', raw)
}, savedState)
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('.trail-panel')
await page.waitForFunction(
  () =>
    Boolean(localStorage.getItem('helios:state:v1')) &&
    !localStorage.getItem('studysprint:state:v1'),
)
assert.equal(await page.locator('.demo-banner').count(), 1)
console.log('PASS legacy StudySprint storage migrates to the HELIOS key')

// Mobile flows and layout.
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
})
await mobile.addInitScript(() => {
  sessionStorage.setItem('helios:intro:v1', '1')
})
const mobilePage = await mobile.newPage()
watch(mobilePage, 'mobile')
await mobilePage.goto(base, { waitUntil: 'networkidle' })
await mobilePage.waitForSelector('.trail-panel')
await mobilePage.waitForTimeout(800)
assert.equal(
  await mobilePage.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  ),
  true,
)
await goRecords(mobilePage, true)
assert.equal(
  await mobilePage.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  ),
  true,
)
await mobilePage.screenshot({ path: `${out}/mobile-records.png`, fullPage: true })
await mobilePage.locator('.topbar__add').click()
await mobilePage.waitForSelector('.modal-panel--form')
assert.equal(
  await mobilePage.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  ),
  true,
)
await mobilePage.screenshot({ path: `${out}/mobile-add-dialog.png`, fullPage: true })
await mobilePage.locator('.modal-head .icon-button').click()
await goCoach(mobilePage, true)
await mobilePage.waitForTimeout(500)
await mobilePage.screenshot({ path: `${out}/mobile-coach.png`, fullPage: true })
assert.equal(
  await mobilePage.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  ),
  true,
)
console.log('PASS mobile navigation, records, add dialog, coach and no horizontal overflow')

console.log('PROBLEMS:', JSON.stringify(problems, null, 2))
assert.deepEqual(problems, [])
await browser.close()
