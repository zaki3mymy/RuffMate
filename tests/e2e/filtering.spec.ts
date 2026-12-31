import { test, expect, type Page } from '@playwright/test'

// 検索バーの横の「表示中 / 全体 件」を読み取る
async function readCounts(
  page: Page
): Promise<{ visible: number; total: number } | null> {
  const text = await page.getByRole('status').textContent()
  const match = text?.match(/(\d+) \/ (\d+)/)
  return match
    ? { visible: parseInt(match[1]), total: parseInt(match[2]) }
    : null
}

// 表示中の件数（フィルタは debounce されるので、変わるまで待つ）
function visibleCount(page: Page) {
  return expect.poll(async () => (await readCounts(page))?.visible)
}

test.describe('RuffMate Filtering Functionality', () => {
  let totalCount: number

  test.beforeEach(async ({ page }) => {
    await page.goto('./')
    // client:load の React の Island がハイドレートされてから操作する
    // （ハイドレート前の入力やクリックは反映されない）
    await expect(page.locator('astro-island[client="load"][ssr]')).toHaveCount(
      0
    )
    totalCount = await page.locator('.rule-item').count()
  })

  test('ページロード時に全てのルールが表示される', async ({ page }) => {
    expect(totalCount).toBeGreaterThan(900)

    await expect(page.getByRole('status')).toContainText(
      `${totalCount} / ${totalCount}`
    )
  })

  test('検索キーワードでルールが絞り込まれる', async ({ page }) => {
    const searchInput = page.getByRole('textbox', { name: 'ルールを検索' })

    await searchInput.fill('import')

    // 全ルール数より少なく、0件ではない（絞り込まれている）ことを確認
    await visibleCount(page).toBeLessThan(totalCount)
    await visibleCount(page).toBeGreaterThan(0)
    await expect(page.getByRole('status')).toHaveText(/\d+ \/ \d+ 件/)
  })

  test('×ボタンで検索キーワードがクリアされる', async ({ page }) => {
    const searchInput = page.getByRole('textbox', { name: 'ルールを検索' })

    await searchInput.fill('import')
    await visibleCount(page).toBeLessThan(totalCount)

    const clearButton = page.getByRole('button', { name: '検索をクリア' })
    await expect(clearButton).toBeVisible()

    await clearButton.click()

    await expect(searchInput).toHaveValue('')

    await visibleCount(page).toBe(totalCount)
  })

  test('カテゴリフィルタでルールが絞り込まれる', async ({ page }) => {
    const categoryButton = page.getByRole('button', { name: 'カテゴリ' })
    await categoryButton.click()

    await expect(page.locator('label').filter({ hasText: /^E$/ })).toBeVisible()

    await page.locator('label').filter({ hasText: /^E$/ }).click()

    await visibleCount(page).toBeLessThan(totalCount)
    await visibleCount(page).toBeGreaterThan(0)

    await expect(categoryButton).toContainText('1')
  })

  test('ステータスフィルタでルールが絞り込まれる', async ({ page }) => {
    const statusButton = page.getByRole('button', { name: 'ステータス' })
    await statusButton.click()

    await expect(
      page.locator('label').filter({ hasText: 'Preview' })
    ).toBeVisible()

    await page.locator('label').filter({ hasText: 'Preview' }).click()

    await visibleCount(page).toBeLessThan(totalCount)
    await visibleCount(page).toBeGreaterThan(0)

    await expect(statusButton).toContainText('1')
  })

  test('複数の条件を組み合わせて絞り込める', async ({ page }) => {
    const searchInput = page.getByRole('textbox', { name: 'ルールを検索' })

    // カテゴリフィルタを設定
    const categoryButton = page.getByRole('button', { name: 'カテゴリ' })
    await categoryButton.click()
    await page.locator('label').filter({ hasText: /^F$/ }).click()
    await visibleCount(page).toBeLessThan(totalCount)

    // カテゴリFのみの結果カウントを取得
    const categoryOnlyCount = (await readCounts(page))?.visible ?? 0

    await searchInput.fill('import')

    await visibleCount(page).toBeLessThan(categoryOnlyCount)
  })

  test('クリアボタンでカテゴリとステータスがクリアされる（検索キーワードは保持）', async ({
    page,
  }) => {
    const searchInput = page.getByRole('textbox', { name: 'ルールを検索' })

    await searchInput.fill('import')
    await visibleCount(page).toBeLessThan(totalCount)
    const searchOnlyCount = (await readCounts(page))?.visible ?? 0

    // カテゴリフィルタを設定
    const categoryButton = page.getByRole('button', { name: 'カテゴリ' })
    await categoryButton.click()
    await page.locator('label').filter({ hasText: /^E$/ }).click()

    const clearButton = page.getByRole('button', { name: 'フィルタをクリア' })
    await expect(clearButton).toBeVisible()

    await clearButton.click()

    // 検索キーワードは保持されていることを確認
    await expect(searchInput).toHaveValue('import')

    // カテゴリフィルタがクリアされ、検索キーワードだけの結果に戻ることを確認
    await expect(categoryButton).not.toContainText('1')
    await visibleCount(page).toBe(searchOnlyCount)

    await expect(clearButton).not.toBeVisible()
  })

  test('ドロップダウンメニューが外側クリックで閉じる', async ({ page }) => {
    const categoryButton = page.getByRole('button', { name: 'カテゴリ' })

    // カテゴリボタンをクリックしてドロップダウンを開く
    await categoryButton.click()

    const dropdown = page.locator('label').filter({ hasText: /^E$/ })
    await expect(dropdown).toBeVisible()

    // ドロップダウンの外側をクリック
    await page.locator('header').click()

    await expect(dropdown).not.toBeVisible()
  })

  test('検索結果のカウント表示が正確', async ({ page }) => {
    const searchInput = page.getByRole('textbox', { name: 'ルールを検索' })

    await searchInput.fill('unused')
    await visibleCount(page).toBeLessThan(totalCount)
    await expect(page.getByRole('status')).toHaveText(/\d+ \/ \d+ 件/)

    // 結果カウントの合計が変わっていないことを確認
    expect((await readCounts(page))?.total).toBe(totalCount)

    // 表示中の件数が、実際に表示されているルール数と一致することを確認
    await expect(page.locator('.rule-item:visible')).toHaveCount(
      (await readCounts(page))?.visible ?? -1
    )
  })

  test('存在しないキーワードで検索すると0件になる', async ({ page }) => {
    const searchInput = page.getByRole('textbox', { name: 'ルールを検索' })

    await searchInput.fill('xyzabc123nonexistent')

    await expect(page.getByRole('status')).toHaveText(/^0 \/ \d+ 件/)
  })
})
