import { beforeEach, afterEach, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { ruleSettingsStore } from '../src/utils/ruleSettings'

// localStorageのモックを各テストの前に設定
beforeEach(() => {
  const localStorageMock = (() => {
    let store: Record<string, string> = {}

    return {
      getItem: (key: string) => store[key] || null,
      setItem: (key: string, value: string) => {
        store[key] = value
      },
      removeItem: (key: string) => {
        delete store[key]
      },
      clear: () => {
        store = {}
      },
      get length() {
        return Object.keys(store).length
      },
      key: (index: number) => Object.keys(store)[index] || null,
    }
  })()

  // Vitest 5 では localStorage が getter のみになり直接代入できないので、stubGlobal で差し替える
  vi.stubGlobal('localStorage', localStorageMock)

  // ruleSettingsStoreのキャッシュをクリア
  ruleSettingsStore.clearAll()
})

afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
  ruleSettingsStore.clearAll()
  vi.clearAllMocks()
})
