export const GUEST_CART_KEY = 'shopease_guest_cart'

export const getGuestCart = () => {
  try {
    const value = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export const saveGuestCart = (items) => {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items))
  window.dispatchEvent(new Event('cart-updated'))
}

export const addGuestCartItem = (product) => {
  const items = getGuestCart()
  const existing = items.find((item) => item.product_id === product.id)
  if (existing) existing.quantity = Number(existing.quantity || 0) + 1
  else items.push({ product_id: product.id, quantity: 1, products: product })
  saveGuestCart(items)
  return items
}
