import { debouncedFilter, type FilterCriteria } from './filterRules'

class FilterState {
  private searchTerm = ''
  private categories: string[] = []
  private statuses: string[] = []

  setSearchTerm(term: string): void {
    this.searchTerm = term
    this.applyFilter()
  }

  setCategories(categories: string[]): void {
    this.categories = categories
    this.applyFilter()
  }

  setStatuses(statuses: string[]): void {
    this.statuses = statuses
    this.applyFilter()
  }

  getCriteria(): FilterCriteria {
    return {
      searchTerm: this.searchTerm,
      categories: this.categories,
      statuses: this.statuses,
    }
  }

  clear(): void {
    this.searchTerm = ''
    this.categories = []
    this.statuses = []
    this.applyFilter()
  }

  // カテゴリとステータスのみクリア（検索キーワードは保持）
  clearCategoriesAndStatuses(): void {
    this.categories = []
    this.statuses = []
    this.applyFilter()
  }

  // フィルタを適用（debounce付き）
  private applyFilter(): void {
    debouncedFilter(this.getCriteria())
  }
}

export const filterState = new FilterState()
