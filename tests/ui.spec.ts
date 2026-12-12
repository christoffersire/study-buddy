import { expect, test, type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { quizById, storageKey, type Progress } from '../src/study'

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' })
const read = (page: Page): Promise<Progress> =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), storageKey)
const start = async (page: Page) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Hi, Hudson!' })).toBeVisible()
}
async function pick(page: Page, right: boolean) {
  const r = (await read(page)).round!
  const q = quizById[r.ids[r.index]]
  const opt = q.options[right ? q.answer : (q.answer + 1) % 4]
  await page.locator('.choice').getByText(opt, { exact: true }).click()
}
test('six questions, retry missed answer, progress and reset', async ({ page }) => {
  await start(page)
  await button(page, 'Start quick quiz').click()
  for (let i = 0; i < 6; i++) {
    await expect(page.getByText('Question ' + (i + 1) + ' of 6')).toBeVisible()
    await pick(page, i > 0)
    await expect(page.getByRole('status')).toContainText(i ? 'That’s right!' : 'A detail to remember')
    if (i === 0) {
      const heading = await page.locator('h1').innerText()
      await page.reload()
      await button(page, 'Resume session').click()
      await expect(page.locator('h1')).toHaveText(heading)
      await expect(page.getByRole('status')).toBeVisible()
    }
    await button(page, i === 5 ? 'See results' : 'Next question').click()
  }
  await expect(page.getByText('5 of 6 correct')).toBeVisible()
  await button(page, 'Review 1 question').click()
  await pick(page, true)
  await button(page, 'See results').click()
  await button(page, 'Done').click()
  await button(page, /^Review Revisit/).click()
  await expect(page.getByRole('dialog')).toContainText('will appear here')
  await button(page, 'Close').click()
  await button(page, 'Progress').click()
  await expect(page.getByText('86%')).toBeVisible()
  await button(page, 'Settings').click()
  await button(page, 'Clear study progress').click()
  await button(page, 'Clear progress').click()
  expect((await read(page)).sessions).toHaveLength(0)
})

test('flashcards, topic filters, ratings, dark mode and review', async ({ page }) => {
  await start(page)
  await button(page, 'Switch to dark mode').click()
  await button(page, 'Flashcards').click()
  await button(page, /Surgical phases/).click()
  await expect(page.getByText('Card 1 of 8')).toBeVisible()
  for (let i = 0; i < 8; i++) {
    await page.locator('.flashcard').click()
    await expect(page.locator('.cue')).toBeVisible()
    await button(page, i === 0 ? 'Study again' : 'Got it').click()
  }
  await expect(page.getByText('7 of 8 cards learned')).toBeVisible()
  await button(page, 'Done').click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await button(page, /Review 1 to revisit/).click()
  await button(page, 'Review cards (1)').click()
  await page.locator('.flashcard').click()
  await button(page, 'Got it').click()
  await expect(page.getByText('1 of 1 cards learned')).toBeVisible()
})

test('practice exam hides feedback and preserves the selected answer', async ({ page }) => {
  await start(page)
  await button(page, /Practice exam Try/).click()
  await button(page, 'Start practice exam').click()
  await pick(page, true)
  const choice = await page.locator('.picked').innerText()
  await button(page, 'Save & exit').click()
  await page.reload()
  await button(page, 'Resume session').click()
  expect(await page.locator('.picked').innerText()).toBe(choice)
  await button(page, 'Next question').click()
  expect((await read(page)).records).toEqual({})
  for (let i = 1; i < 12; i++) {
    await expect(page.getByText('Question ' + (i + 1) + ' of 12')).toBeVisible()
    await pick(page, true)
    await expect(page.locator('.note')).toHaveCount(0)
    await button(page, i === 11 ? 'Finish exam' : 'Next question').click()
  }
  await expect(page.getByText('12 of 12 correct')).toBeVisible()
  await page.locator('summary').first().click()
  await expect(page.locator('.detail .source').first()).toBeVisible()
  await button(page, 'Try again').click()
  await expect(page.getByText('Question 1 of 12')).toBeVisible()
})
test('timer continues when away, selected answer counts and remaining items go to review', async ({
  page,
}) => {
  await page.clock.install()
  await start(page)
  await button(page, /Practice exam Try/).click()
  await page.getByRole('checkbox').check()
  await button(page, 'Start practice exam').click()
  await pick(page, true)
  await button(page, 'Save & exit').click()
  await page.clock.fastForward(13 * 60 * 1000)
  await button(page, 'See results').click()
  await expect(page.getByText('1 of 12 correct')).toBeVisible()
  await expect(page.getByText(/11 unanswered/)).toBeVisible()
})
test('production shell, icons, fonts, and all study data load offline', async ({ page, context }) => {
  await start(page)
  await button(page, 'Settings').click()
  await expect(page.getByText('Ready offline')).toBeVisible({ timeout: 10000 })
  await button(page, 'Close').click()
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  await page.reload()
  await expect(button(page, 'Start quick quiz')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  expect(
    await page.evaluate(
      () => document.fonts.check('16px Fraunces') && document.fonts.check('16px "DM Sans"'),
    ),
  ).toBe(true)
  await button(page, 'Start quick quiz').click()
  await pick(page, true)
  await expect(page.locator('.note')).toBeVisible()
})
test('short screen dialog navigation and switching sessions', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 535 })
  await start(page)
  await button(page, /Quick quiz 6/).click()
  await page.getByRole('dialog').getByText('Mixed review').click()
  await pick(page, false)
  await button(page, 'Save & exit').click()
  await button(page, /Flashcards Learn/).click()
  await button(page, 'All 35 flashcards').click()
  await button(page, 'Start new session').click()
  await expect(page.getByText('Card 1 of 35')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
})

test('desktop review file works without a server or network', async ({ page, context }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (req) => {
    if (req.url().startsWith('http')) errors.push(req.url())
  })
  await context.setOffline(true)
  await page.goto(pathToFileURL('review/Study Buddy.html').href)
  await expect(page.getByRole('heading', { name: 'Hi, Hudson!' })).toBeVisible()
  await expect(page.locator('.brand img')).toHaveJSProperty('complete', true)
  await button(page, 'Start quick quiz').click()
  await page.locator('.choice').first().click()
  await expect(page.getByRole('status')).toBeVisible()
  expect(errors).toEqual([])
})

test('all four modes and topic lists fit small screens and tablets', async ({ page }) => {
  await start(page)
  for (const width of [320, 360, 390, 430, 525, 540, 690, 720, 870, 900, 1024, 1280]) {
    await page.setViewportSize({ width, height: 780 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBeTruthy()
    await expect(page.locator('.mode')).toHaveCount(4)
    const overlaps = await page.evaluate(() => {
      const rects = [...document.querySelectorAll('.mode')].map((el) => el.getBoundingClientRect())
      return rects.some((a, i) =>
        rects
          .slice(i + 1)
          .some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top),
      )
    })
    expect(overlaps).toBe(false)
  }
})
