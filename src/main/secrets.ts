import { safeStorage } from 'electron'
import type { Db } from './db'
import { getSecret, setSecret } from './repo/core'

const KEY = 'anthropicKey'

/** True only when the OS keychain protects the key. Linux without a keyring falls back to plain text: refuse that. */
export function encryptionAvailable(): boolean {
  if (!safeStorage.isEncryptionAvailable()) return false
  if (process.platform === 'linux') {
    const backend = safeStorage.getSelectedStorageBackend?.()
    if (!backend || backend === 'basic_text' || backend === 'unknown') return false
  }
  return true
}

export function saveApiKey(db: Db, key: string): void {
  if (!encryptionAvailable()) throw new Error('settings.ai.noEncryption')
  setSecret(db, KEY, safeStorage.encryptString(key.trim()).toString('base64'))
}

export function readApiKey(db: Db): string | null {
  const v = getSecret(db, KEY)
  if (!v || !encryptionAvailable()) return null
  try {
    return safeStorage.decryptString(Buffer.from(v, 'base64'))
  } catch {
    return null
  }
}

export function hasApiKey(db: Db): boolean {
  return !!getSecret(db, KEY)
}

export function clearApiKey(db: Db): void {
  setSecret(db, KEY, null)
}
