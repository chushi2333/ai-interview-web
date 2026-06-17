export function buildLoginPath(redirectPath: string) {
  return `/login?redirect=${encodeURIComponent(redirectPath)}`
}

export function getSafeRedirectPath(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) {
    return '/'
  }

  if (value.startsWith('/login')) {
    return '/'
  }

  return value
}
