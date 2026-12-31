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
    // 全ルールが表示されていることを確認
    expect(totalCount).toBeGreaterThan(900)

    // 結果カウントが表示されることを確認
    await expect(page.getByRole('status')).toContainText(
      `${totalCount} / ${totalCount}`
    )
  })

  test('検索キーワードでルールが絞り込まれる', async ({ page }) => {
    const searchInput = page.getByRole('textbox', { name: 'ルールを検索' })

    // "import"で検索
    await searchInput.fill('import')

    // 全ルール数より少なく、0件ではない（絞り込まれている）ことを確認
    await visibleCount(page).toBeLessThan(totalCount)
    await visibleCount(page).toBeGreaterThan(0)
    await expect(page.getByRole('status')).toHaveText(/\d+ \/ \d+ 件/)
  })

  test('×ボタンで検索キーワードがクリアされる', async ({ page }) => {
    const searchInput = page.getByRole('textbox', { name: 'ルールを検索' })

    // 検索キーワードを入力
    await searchInput.fill('import')
    await visibleCount(page).toBeLessThan(totalCount)

    // ×ボタンが表示されることを確認
    const clearButton = page.getByRole('button', { name: '検索をクリア' })
    await expect(clearButton).toBeVisible()

    // ×ボタンをクリック
    await clearButton.click()

    // 検索ボックスが空になることを確認
    await expect(searchInput).toHaveValue('')

    // 全ルールが再表示されることを確認
    await visibleCount(page).toBe(totalCount)
  })

  test('カテゴリフィルタでルールが絞り込まれる', async ({ page }) => {
    // カテゴリボタンをクリック
    const categoryButton = page.getByRole('button', { name: 'カテゴリ' })
    await categoryButton.click()

    // ドロップダウンが表示されることを確認
    await expect(page.locator('label').filter({ hasText: /^E$/ })).toBeVisible()

    // カテゴリ "E" を選択
    await page.locator('label').filter({ hasText: /^E$/ }).click()

    // 結果カウントが更新され、絞り込まれていることを確認
    await visibleCount(page).toBeLessThan(totalCount)
    await visibleCount(page).toBeGreaterThan(0)

    // カテゴリボタンにバッジが表示されることを確認
    await expect(categoryButton).toContainText('1')
  })

  test('ステータスフィルタでルールが絞り込まれる', async ({ page }) => {
    // ステータスボタンをクリック
    const statusButton = page.getByRole('button', { name: 'ステータス' })
    await statusButton.click()

    // ドロップダウンが表示されることを確認
    await expect(
      page.locator('label').filter({ hasText: 'Preview' })
    ).toBeVisible()

    // ステータス "Preview" を選択
    await page.locator('label').filter({ hasText: 'Preview' }).click()

    // 結果カウントが更新され、絞り込まれていることを確認
    await visibleCount(page).toBeLessThan(totalCount)
    await visibleCount(page).toBeGreaterThan(0)

    // ステータスボタンにバッジが表示されることを確認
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

    // 検索キーワードを追加
    await searchInput.fill('import')

    // 結果がさらに絞り込まれることを確認
    await visibleCount(page).toBeLessThan(categoryOnlyCount)
  })

  test('クリアボタンでカテゴリとステータスがクリアされる（検索キーワードは保持）', async ({
    page,
  }) => {
    const searchInput = page.getByRole('textbox', { name: 'ルールを検索' })

    // 検索キーワードを入力
    await searchInput.fill('import')
    await visibleCount(page).toBeLessThan(totalCount)
    const searchOnlyCount = (await readCounts(page))?.visible ?? 0

    // カテゴリフィルタを設定
    const categoryButton = page.getByRole('button', { name: 'カテゴリ' })
    await categoryButton.click()
    await page.locator('label').filter({ hasText: /^E$/ }).click()

    // クリアボタンが表示されることを確認
    const clearButton = page.getByRole('button', { name: 'フィルタをクリア' })
    await expect(clearButton).toBeVisible()

    // クリアボタンをクリック
    await clearButton.click()

    // 検索キーワードは保持されていることを確認
    await expect(searchInput).toHaveValue('import')

    // カテゴリフィルタがクリアされ、検索キーワードだけの結果に戻ることを確認
    await expect(categoryButton).not.toContainText('1')
    await visibleCount(page).toBe(searchOnlyCount)

    // クリアボタンが非表示になることを確認
    await expect(clearButton).not.toBeVisible()
  })

  test('ドロップダウンメニューが外側クリックで閉じる', async ({ page }) => {
    const categoryButton = page.getByRole('button', { name: 'カテゴリ' })

    // カテゴリボタンをクリックしてドロップダウンを開く
    await categoryButton.click()

    // ドロップダウンが表示されることを確認
    const dropdown = page.locator('label').filter({ hasText: /^E$/ })
    await expect(dropdown).toBeVisible()

    // ドロップダウンの外側をクリック
    await page.locator('header').click()

    // ドロップダウンが非表示になることを確認
    await expect(dropdown).not.toBeVisible()
  })

  test('検索結果のカウント表示が正確', async ({ page }) => {
    const searchInput = page.getByRole('textbox', { name: 'ルールを検索' })

    // 検索して結果を確認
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

    // 存在しないキーワードで検索
    await searchInput.fill('xyzabc123nonexistent')

    // 0件であることを確認
    await expect(page.getByRole('status')).toHaveText(/^0 \/ \d+ 件/)
  })
})
