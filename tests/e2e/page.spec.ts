import { test, expect } from '@playwright/test'

test.describe('RuffMate Page', () => {
  test('ページの読み込みでスクリプトのエラーが出ない', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))

    await page.goto('./')
    await expect(page.locator('astro-island[client="load"][ssr]')).toHaveCount(
      0
    )

    expect(errors).toEqual([])
  })

  test('使用例のポップアップにコードが表示される', async ({ page }) => {
    await page.goto('./')
    await expect(page.locator('astro-island[client="load"][ssr]')).toHaveCount(
      0
    )

    // 先頭のルールの使用例を開く
    await page
      .getByRole('button', { name: /の使用例を表示$/ })
      .first()
      .click()

    // シンタックスハイライトされたコードが表示されることを確認
    await expect(page.locator('pre code').first()).toBeVisible()
  })
})
