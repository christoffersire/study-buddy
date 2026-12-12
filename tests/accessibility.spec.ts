import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
test('core pages meet automated WCAG A and AA checks in light and dark mode', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Run automated contrast checks in Chrome')
  await page.goto('/')
  await page.getByRole('heading', { name: 'Hi, Hudson!' }).waitFor()
  const check = async (name: string) => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag21a'])
      .analyze()
    expect
      .soft(
        violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]),
        name,
      )
      .toEqual([])
  }
  const click = async (name: string | RegExp) =>
    page.getByRole('button', { name, exact: typeof name === 'string' }).click()
  await check('Home')
  await click('Switch to dark mode')
  await check('Dark mode')
  await click('Progress')
  await check('Progress')
  await click('Settings')
  await check('Settings')
  await click('Close')
  await click('Home')
  await click('Switch to light mode')
  await click(/Practice exam Try/)
  await check('Exam setup')
  await click('Close')
  await click('Start quick quiz')
  await page.locator('.choice').first().click()
  await check('Feedback')
})
