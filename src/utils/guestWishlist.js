export const GUEST_WISHLIST_KEY = 'shopease_guest_wishlist'

export const getGuestWishlist = () => {
  try {
    const value = JSON.parse(localStorage.getItem(GUEST_WISHLIST_KEY) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export const saveGuestWishlist = (productIds) => {
  localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify([...new Set(productIds)]))
  window.dispatchEvent(new Event('wishlist-updated'))
}

export const toggleGuestWishlist = (productId) => {
  const current = getGuestWishlist()
  const next = current.includes(productId)
    ? current.filter((id) => id !== productId)
    : [...current, productId]
  saveGuestWishlist(next)
  return next
}
