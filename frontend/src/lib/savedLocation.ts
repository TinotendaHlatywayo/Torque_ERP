const STORAGE_PREFIX = 'tms-saved-delivery-location'

function storageKey(email?: string): string {
  return email ? `${STORAGE_PREFIX}:${email.toLowerCase()}` : STORAGE_PREFIX
}

export function readSavedLocation(email?: string): string {
  try {
    return window.localStorage.getItem(storageKey(email)) ?? ''
  } catch {
    return ''
  }
}

export function saveLocation(address: string, email?: string): void {
  const value = address.trim()
  if (!value) {
    return
  }
  try {
    window.localStorage.setItem(storageKey(email), value)
  } catch {
    return
  }
}

export function clearSavedLocation(email?: string): void {
  try {
    window.localStorage.removeItem(storageKey(email))
  } catch {
    return
  }
}
