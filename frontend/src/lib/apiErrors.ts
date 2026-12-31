import axios from 'axios'

export function apiErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data
    if (typeof data?.message === 'string' && data.message.length > 0) {
      return data.message
    }
    if (data?.errors && typeof data.errors === 'object') {
      const first = Object.values(data.errors as Record<string, unknown>)[0]
      if (Array.isArray(first) && typeof first[0] === 'string') {
        return first[0]
      }
      if (typeof first === 'string') {
        return first
      }
    }
    if (!error.response) {
      return 'Cannot reach the server. Check your connection or that the service is running, then try again.'
    }
  }

  if (error instanceof Error && error.message.length > 0) {
    if (/network error|failed to fetch|load failed/i.test(error.message)) {
      return 'Cannot reach the server. Check your connection or that the service is running, then try again.'
    }
    return error.message
  }

  return fallback
}
