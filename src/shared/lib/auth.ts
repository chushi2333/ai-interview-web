export function parseUserIdFromToken(token: string | null) {
  if (!token) {
    return null
  }

  try {
    const payload = token.split('.')[1]
    const normalizedPayload = payload.replace(/-/g, '+').replace(/_/g, '/')
    const decodedPayload = JSON.parse(decodeURIComponent(escape(window.atob(normalizedPayload))))
    return String(decodedPayload.userId ?? decodedPayload.sub ?? '')
  } catch {
    return null
  }
}
