export interface FilterCriteria {
  searchTerm: string
  categories: string[]
  statuses: string[]
}

export interface FilterResult {
  visibleCount: number
  totalCount: number
}

function matchesCriteria(item: HTMLElement, criteria: FilterCriteria): boolean {
  const { searchTerm, categories, statuses } = criteria

  if (searchTerm) {
    const name = item.dataset.ruleName || ''
    const summary = item.dataset.ruleSummary || ''
    const code = item.dataset.ruleCode || ''
    const term = searchTerm.toLowerCase()

    if (
      !name.includes(term) &&
      !summary.includes(term) &&
      !code.toLowerCase().includes(term)
    ) {
      return false
    }
  }

  if (categories.length > 0) {
    const category = item.dataset.ruleCategory || ''
    if (!categories.includes(category)) {
      return false
    }
  }

  if (statuses.length > 0) {
    const status = item.dataset.ruleStatus || ''
    if (!statuses.includes(status)) {
      return false
    }
  }

  return true
}

export function filterRules(criteria: FilterCriteria): void {
  const items = document.querySelectorAll<HTMLElement>('.rule-item')
  let visibleCount = 0

  items.forEach((item) => {
    const matches = matchesCriteria(item, criteria)
    item.style.display = matches ? '' : 'none'
    if (matches) visibleCount++
  })

  const result: FilterResult = {
    visibleCount,
    totalCount: items.length,
  }

  window.dispatchEvent(
    new CustomEvent('filter-complete', {
      detail: result,
    })
  )
}

export function debounce<F extends (arg: FilterCriteria) => void>(
  func: F,
  wait: number
): (arg: FilterCriteria) => void {
  let timeout: NodeJS.Timeout | null = null

  return (arg: FilterCriteria) => {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(() => func(arg), wait)
  }
}

export const debouncedFilter = debounce(filterRules, 300)
