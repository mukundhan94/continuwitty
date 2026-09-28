import type { Page } from '@playwright/test'
import { Then, expect } from '../support/fixtures'
const paths = ['/', '/product', '/how-it-works', '/for-enterprise', '/for-developers', '/pricing']
async function readable(page: Page) {
  const failures = await page.evaluate(() => {
    function luminance(color: string) {
      const channels = (color.match(/[\d.]+/g) || []).slice(0, 3).map(Number).map(v => {
        const value = v / 255
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
      })
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
    }
    function background(element: Element): string {
      const color = getComputedStyle(element).backgroundColor
      if (color !== 'rgba(0, 0, 0, 0)') return color
      return element.parentElement ? background(element.parentElement) : 'rgb(255, 255, 255)'
    }
    return Array.from(document.querySelectorAll('h1,h2,h3,p,a,button,figcaption')).filter(element => {
      const rect = element.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0 && rect.bottom > 0
    }).flatMap(element => {
      const front = luminance(getComputedStyle(element).color), back = luminance(background(element))
      const ratio = (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05)
      return ratio >= 4.5 ? [] : [`${element.textContent?.slice(0, 50)}: ${ratio.toFixed(2)}`]
    })
  })
  expect(failures, 'Text and controls must have at least 4.5:1 contrast').toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}
async function verifyLinks(page: Page) {
  const links = await page.locator('a').evaluateAll(elements => elements.map(element => (element as HTMLAnchorElement).href))
  const origin = new URL(page.url()).origin
  for (const href of links) expect(new URL(href).origin).toBe(origin)
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
}
async function verifyNavigation(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/')
  const menu = page.getByRole('button', { name: 'Menu', exact: true })
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await menu.click(); await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Agent setup' }).click()
  await expect(page).toHaveURL(/\/for-developers$/)
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await page.getByRole('link', { name: 'Open access tokens', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Sign in to your workspace' })).toBeVisible()
  await page.getByRole('link', { name: 'Back to home' }).click()
  await expect(page).toHaveURL(/\/$/)
}
Then('the public pages have readable themes and working navigation', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear()); await page.reload()
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 })
    for (const mode of ['light', 'dark']) {
      await page.goto('/')
      const toggle = page.getByRole('button', { name: mode === 'dark' ? 'Switch to dark theme' : 'Switch to light theme' })
      if (await toggle.count()) await toggle.click()
      for (const path of paths) { await page.goto(path); await readable(page); await verifyLinks(page) }
      await page.goto('/how-it-works')
      await expect(page.getByRole('figure', { name: 'The memory loop', exact: true })).toBeVisible()
      await expect(page.getByRole('figure', { name: 'How people and agents access shared memory', exact: true })).toBeVisible()
      await page.screenshot({ path: `artifacts/diagrams-${mode}-${width}.png`, fullPage: true })
      await page.goto('/'); await page.screenshot({ path: `artifacts/public-${mode}-${width}.png`, fullPage: true })
    }
  }
  await verifyNavigation(page)
  await page.goto('/'); await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
})
