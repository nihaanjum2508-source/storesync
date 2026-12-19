import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, ShoppingBag, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { handleImageError, imageUrl, money } from '../utils/shop'
import { addGuestCartItem } from '../utils/guestCart'
import { getGuestWishlist, toggleGuestWishlist } from '../utils/guestWishlist'

export default function ProductCard({ product, notify }) {
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [wishBusy, setWishBusy] = useState(false)
  const [wishlisted, setWishlisted] = useState(false)
  const [quickView, setQuickView] = useState(false)

  useEffect(() => {
    if (!user) {
      setWishlisted(getGuestWishlist().includes(product.id))
      const refresh = () => setWishlisted(getGuestWishlist().includes(product.id))
      window.addEventListener('wishlist-updated', refresh)
      return () => window.removeEventListener('wishlist-updated', refresh)
    }
    if (!supabase) return
    supabase
      .from('wishlist_items')
      .select('id')
      .eq('user_id', user.id)
      .eq('product_id', product.id)
      .maybeSingle()
      .then(({ data }) => setWishlisted(Boolean(data)))
  }, [user, product.id])

  const message = (text) => {
    if (notify) notify(text)
  }

  const addToCart = async () => {
    if (!user) {
      if (Number(product.stock_quantity || 0) < 1) {
        message('This product is currently out of stock.')
        return
      }
      addGuestCartItem(product)
      message(`${product.name} was added to your cart.`)
      return
    }
    if (Number(product.stock_quantity || 0) < 1) {
      message('This product is currently out of stock.')
      return
    }
    setBusy(true)
    const { data: existing, error: lookupError } = await supabase
      .from('cart_items')
      .select('id,quantity')
      .eq('user_id', user.id)
      .eq('product_id', product.id)
      .maybeSingle()
    if (lookupError) {
      setBusy(false)
      message(lookupError.message)
      return
    }
    const { error } = existing
      ? await supabase
          .from('cart_items')
          .update({ quantity: Number(existing.quantity || 0) + 1 })
          .eq('id', existing.id)
      : await supabase
          .from('cart_items')
          .insert({ user_id: user.id, product_id: product.id, quantity: 1 })
    setBusy(false)
    if (error) message(error.message)
    else {
      window.dispatchEvent(new Event('cart-updated'))
      message(`${product.name} was added to your cart.`)
    }
  }

  const toggleWishlist = async () => {
    if (!user) {
      const next = toggleGuestWishlist(product.id)
      setWishlisted(next.includes(product.id))
      message(next.includes(product.id)
        ? `${product.name} added to wishlist.`
        : `${product.name} removed from wishlist.`)
      return
    }
    setWishBusy(true)
    const { data: existing } = await supabase
      .from('wishlist_items')
      .select('id')
      .eq('user_id', user.id)
      .eq('product_id', product.id)
      .maybeSingle()
    const result = existing
      ? await supabase.from('wishlist_items').delete().eq('id', existing.id)
      : await supabase.from('wishlist_items').insert({ user_id: user.id, product_id: product.id })
    setWishBusy(false)
    if (result.error) message(result.error.message)
    else {
      setWishlisted(Boolean(!existing))
      message(existing ? `${product.name} removed from wishlist.` : `${product.name} added to wishlist.`)
    }
  }

  const description = product.description
    ? (product.description.length > 92 ? `${product.description.slice(0, 92)}…` : product.description)
    : 'Premium quality product selected for everyday performance.'

  return (
    <>
    <article className="product-card">
      <div className="product-image-wrap">
        <Link to={`/products/${product.id}`} className="product-image">
          <img src={imageUrl(product)} alt={product.name} onError={handleImageError} />
        </Link>
        <button type="button" className={`wishlist-button ${wishlisted ? 'active' : ''}`} onClick={toggleWishlist} disabled={wishBusy} aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}>
          <Heart size={19} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>
        <button type="button" className="quick-view" onClick={() => setQuickView(true)}>Quick View</button>
      </div>
      <div className="product-meta">
        <small className="product-category">{product.categories?.name || 'Collection'}</small>
        <h3><Link to={`/products/${product.id}`}>{product.name}</Link></h3>
        <p className="product-description">{description}</p>
        <div className="price-row">
          <b>{money(product.price)}</b>
          <span className={product.stock_quantity > 0 ? 'in-stock' : 'out-of-stock'}>{product.stock_quantity > 0 ? `${product.stock_quantity} in stock` : 'Out of stock'}</span>
        </div>
        <div className="card-actions">
          <button className="button" disabled={busy || product.stock_quantity < 1} onClick={addToCart}>
            <ShoppingBag size={17} /> {busy ? 'Adding…' : 'Add to Cart'}
          </button>
          <button type="button" className="button secondary" onClick={() => setQuickView(true)}>Quick View</button>
        </div>
      </div>
    </article>
    {quickView && (
      <div className="quick-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setQuickView(false) }}>
        <section className="quick-modal" role="dialog" aria-modal="true" aria-label={`Quick view ${product.name}`}>
          <button type="button" className="quick-modal-close" onClick={() => setQuickView(false)} aria-label="Close quick view"><X size={20} /></button>
          <img src={imageUrl(product)} alt={product.name} onError={handleImageError} />
          <div>
            <small>{product.categories?.name || 'Collection'}</small>
            <h2>{product.name}</h2>
            <b className="quick-price">{money(product.price)}</b>
            <p>{product.description || description}</p>
            <span className={product.stock_quantity > 0 ? 'in-stock' : 'out-of-stock'}>{product.stock_quantity > 0 ? `${product.stock_quantity} in stock` : 'Out of stock'}</span>
            <button className="button" disabled={busy || product.stock_quantity < 1} onClick={addToCart}><ShoppingBag size={17} /> Add to Cart</button>
          </div>
        </section>
      </div>
    )}
    </>
  )
}
