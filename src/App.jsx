import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { Boxes, ChevronRight, Heart, LayoutDashboard, LogOut, Menu, Package, Search, ShoppingBag, ShoppingCart, Trash2, Users, X } from 'lucide-react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import Home from './pages/Home'
import Catalogue from './pages/Catalogue'
import { Empty, ErrorState, Loading } from './components/ShopUI'
import { handleImageError, imageUrl, money } from './utils/shop'
import { getGuestCart, saveGuestCart } from './utils/guestCart'
import { getGuestWishlist, saveGuestWishlist } from './utils/guestWishlist'
import { addGuestCartItem } from './utils/guestCart'
import { toggleGuestWishlist } from './utils/guestWishlist'
import './App.css'

function SetupNotice() {
  if (isSupabaseConfigured) return null
  return <div className="setup-notice">Supabase is not configured. Copy <b>.env.example</b> to <b>.env</b>, add your project URL and anon key, then run <b>supabase/schema.sql</b>.</div>
}

function App() {
  return <AuthProvider><BrowserRouter><Layout /></BrowserRouter></AuthProvider>
}

function Layout() {
  const { user, profile, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const [cartCount, setCartCount] = useState(0)
  const navigate = useNavigate()
  useEffect(() => {
    if (!supabase || !user) {
      const refreshGuestCount = () => setCartCount(getGuestCart().reduce((sum, item) => sum + Number(item.quantity || 0), 0))
      refreshGuestCount()
      window.addEventListener('cart-updated', refreshGuestCount)
      return () => window.removeEventListener('cart-updated', refreshGuestCount)
    }
    let active = true
    const loadCartCount = async () => {
      const { data } = await supabase.from('cart_items').select('quantity').eq('user_id', user.id)
      if (active) setCartCount((data || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0))
    }
    loadCartCount()
    const guestItems = getGuestCart()
    if (guestItems.length) {
      Promise.all(guestItems.map((item) =>
        supabase.from('cart_items').upsert(
          { user_id: user.id, product_id: item.product_id, quantity: item.quantity },
          { onConflict: 'user_id,product_id' }
        )
      )).then(() => {
        saveGuestCart([])
        loadCartCount()
      })
    }
    const guestWishlist = getGuestWishlist()
    if (guestWishlist.length) {
      Promise.all(guestWishlist.map((productId) =>
        supabase.from('wishlist_items').upsert(
          { user_id: user.id, product_id: productId },
          { onConflict: 'user_id,product_id' }
        )
      )).then(() => saveGuestWishlist([]))
    }
    window.addEventListener('cart-updated', loadCartCount)
    return () => {
      active = false
      window.removeEventListener('cart-updated', loadCartCount)
    }
  }, [user])
  const logout = async () => { await signOut(); navigate('/') }
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/"><span className="brand-mark"><ShoppingBag /></span><b>StoreSync</b></Link>
        <button className="icon-button mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X /> : <Menu />}</button>
        <nav className={open ? 'nav open' : 'nav'}><NavLink to="/">Home</NavLink><NavLink to="/products">Products</NavLink>{user && <NavLink to="/orders">My Orders</NavLink>}{profile?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}</nav>
        <div className="header-actions"><Link className="icon-button" to="/wishlist" aria-label="Wishlist"><Heart /></Link><Link className="icon-button cart-header" to="/cart" aria-label={`Cart with ${cartCount} items`}><ShoppingCart />{cartCount > 0 && <span className="cart-count">{cartCount}</span>}</Link>{user ? <><Link className="icon-button" to="/profile" aria-label="Profile"><Users /></Link><button className="icon-button" onClick={logout} aria-label="Log out"><LogOut /></button></> : <Link className="button small" to="/login">Sign in</Link>}</div>
      </header>
      <SetupNotice />
      <main><RoutesContent /></main>
      <footer><b>StoreSync</b><span>Modern commerce for modern teams.</span></footer>
    </div>
  )
}

function Protected({ children, admin = false }) {
  const { user, profile, loading } = useAuth()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace />
  if (admin && profile?.role !== 'admin') return <Navigate to="/" replace />
  return children
}

function RoutesContent() {
  return <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/products" element={<Catalogue />} />
    <Route path="/products/:id" element={<ProductDetails />} />
    <Route path="/login" element={<AuthPage />} />
    <Route path="/profile" element={<Protected><Profile /></Protected>} />
    <Route path="/wishlist" element={<Wishlist />} />
    <Route path="/cart" element={<Cart />} />
    <Route path="/checkout" element={<Checkout />} />
    <Route path="/orders" element={<Protected><Orders /></Protected>} />
    <Route path="/admin/*" element={<Protected admin><Admin /></Protected>} />
  </Routes>
}

function ProductDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const [product, setProduct] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    Promise.all([supabase.from('products').select('*, categories(name)').eq('id', id).single(), supabase.from('reviews').select('*').eq('product_id', id).order('created_at', { ascending: false })]).then(([p, r]) => { if (p.error) setError(p.error.message); else setProduct(p.data); setReviews(r.data || []); setLoading(false) })
  }, [id])
  const add = async () => {
    if (!user) {
      addGuestCartItem(product)
      setError('')
      return
    }
    const { data: existing, error: lookupError } = await supabase.from('cart_items').select('id,quantity').eq('user_id', user.id).eq('product_id', id).maybeSingle()
    if (lookupError) { setError(lookupError.message); return }
    const { error: cartError } = existing
      ? await supabase.from('cart_items').update({ quantity: Number(existing.quantity || 0) + 1 }).eq('id', existing.id)
      : await supabase.from('cart_items').insert({ user_id: user.id, product_id: id, quantity: 1 })
    if (cartError) setError(cartError.message)
    else window.dispatchEvent(new Event('cart-updated'))
  }
  const wishlist = async () => {
    if (!user) {
      toggleGuestWishlist(id)
      return
    }
    const { data: existing, error: lookupError } = await supabase.from('wishlist_items').select('id').eq('user_id', user.id).eq('product_id', id).maybeSingle()
    if (lookupError) { setError(lookupError.message); return }
    const result = existing
      ? await supabase.from('wishlist_items').delete().eq('id', existing.id)
      : await supabase.from('wishlist_items').insert({ user_id: user.id, product_id: id })
    if (result.error) setError(result.error.message)
  }
  if (loading) return <Loading />
  if (error) return <ErrorState text={error} />
  if (!product) return <Empty text="Product not found." />
  const rating = reviews.length ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : 'New'
  return <div className="detail page"><div className="detail-image"><img src={imageUrl(product)} alt={product.name} onError={handleImageError} /></div><div className="detail-info"><span className="eyebrow">{product.categories?.name}</span><h1>{product.name}</h1><div className="rating">★ <b>{rating}</b> <span>({reviews.length} reviews)</span></div><div className="detail-price">{money(product.price)}</div><p>{product.description}</p><div className={`stock ${product.stock_quantity > 0 ? '' : 'out'}`}>{product.stock_quantity > 0 ? `${product.stock_quantity} available` : 'Currently unavailable'}</div>{product.variants && <div className="variant-list">{Object.entries(product.variants).map(([k,v]) => <label key={k}>{k}<select>{(Array.isArray(v) ? v : [v]).map(x => <option key={x}>{x}</option>)}</select></label>)}</div>}<div className="detail-actions"><button className="button" disabled={product.stock_quantity < 1} onClick={add}><ShoppingCart size={18} /> Add to cart</button><button className="button secondary" onClick={wishlist}><Heart size={18} /> Wishlist</button></div><section className="reviews"><h3>Customer reviews</h3>{reviews.length ? reviews.map(r => <div className="review" key={r.id}><b>{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</b><p>{r.comment}</p></div>) : <Empty compact text="No reviews yet." />}</section></div></div>
}

function AuthPage() {
  const { signIn, signUp, user } = useAuth()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [message, setMessage] = useState('')
  const navigate = useNavigate()
  if (user) return <Navigate to="/" />
  const submit = async (e) => {
    e.preventDefault()
    setMessage('')
    if (!supabase) { setMessage('Configure Supabase before signing in.'); return }
    const { error } = mode === 'login' ? await signIn(form.email, form.password) : await signUp(form.email, form.password, form.name)
    if (error) setMessage(error.message)
    else if (mode === 'signup') setMessage('Account created. Check your email if confirmation is enabled.')
    else navigate('/')
  }
  return <div className="auth-page"><form className="auth-card" onSubmit={submit}><span className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Create account'}</span><h1>{mode === 'login' ? 'Sign in to StoreSync' : 'Join StoreSync'}</h1>{mode === 'signup' && <label>Full name<input required value={form.name} onChange={e => setForm({...form,name:e.target.value})} /></label>}<label>Email<input required type="email" value={form.email} onChange={e => setForm({...form,email:e.target.value})} /></label><label>Password<input required minLength={6} type="password" value={form.password} onChange={e => setForm({...form,password:e.target.value})} /></label>{message && <div className="form-message">{message}</div>}<button className="button full">{mode === 'login' ? 'Sign in' : 'Create account'}</button><button type="button" className="text-button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>{mode === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in'}</button></form></div>
}

function Profile() {
  const { user, profile } = useAuth()
  const [fullName, setFullName] = useState(profile?.full_name || '')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [message, setMessage] = useState('')
  const save = async (e) => { e.preventDefault(); const { error } = await supabase.from('profiles').update({ full_name: fullName, phone }).eq('id', user.id); setMessage(error ? error.message : 'Profile updated.') }
  return <div className="page narrow"><div className="page-title"><span className="eyebrow">Account</span><h1>Your profile</h1></div><form className="panel form" onSubmit={save}><label>Full name<input value={fullName} onChange={e => setFullName(e.target.value)} /></label><label>Phone<input value={phone} onChange={e => setPhone(e.target.value)} /></label><label>Email<input value={user?.email || ''} disabled /></label>{message && <div className="form-message">{message}</div>}<button className="button">Save changes</button></form></div>
}

function Wishlist() {
  const { user } = useAuth()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    if (!user) {
      const ids = getGuestWishlist()
      if (!ids.length) {
        setProducts([])
        setLoading(false)
        return
      }
      const { data, error } = await supabase.from('products').select('*, categories(name)').in('id', ids)
      setProducts(error ? [] : (data || []))
      setLoading(false)
      return
    }
    const { data, error } = await supabase
      .from('wishlist_items')
      .select('product_id, products(*, categories(name))')
      .eq('user_id', user.id)
    setProducts(error ? [] : (data || []).map((item) => item.products).filter(Boolean))
    setLoading(false)
  }

  useEffect(() => { load() }, [user])

  const remove = async (product) => {
    if (!user) {
      saveGuestWishlist(getGuestWishlist().filter((id) => id !== product.id))
      load()
      return
    }
    await supabase.from('wishlist_items').delete().eq('user_id', user.id).eq('product_id', product.id)
    load()
  }

  if (loading) return <Loading />
  return (
    <div className="page">
      <div className="page-title"><span className="eyebrow">Saved items</span><h1>My wishlist</h1></div>
      {products.length ? (
        <div className="product-grid">{products.map((product) => (
          <article className="product-card" key={product.id}>
            <Link to={`/products/${product.id}`} className="product-image"><img src={imageUrl(product)} alt={product.name} onError={handleImageError} /></Link>
            <div className="product-meta">
              <small>{product.categories?.name || 'Collection'}</small>
              <h3><Link to={`/products/${product.id}`}>{product.name}</Link></h3>
              <div className="price-row"><b>{money(product.price)}</b></div>
              <div className="card-actions">
                <Link className="button" to={`/products/${product.id}`}>View product</Link>
                <button type="button" className="button secondary" onClick={() => remove(product)}>Remove</button>
              </div>
            </div>
          </article>
        ))}</div>
      ) : <Empty text="Your wishlist is empty." />}
    </div>
  )
}

function Cart() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const load = async () => {
    if (!user) {
      setItems(getGuestCart())
      setLoading(false)
      return
    }
    const { data, error } = await supabase.from('cart_items').select('*, products(*)').eq('user_id', user.id)
    if (!error) setItems(data || [])
    setLoading(false)
  }
  useEffect(() => { load() }, [user])
  const update = async (item, quantity) => {
    if (quantity < 1) return
    if (!user) {
      saveGuestCart(getGuestCart().map((guestItem) => guestItem.product_id === item.product_id ? { ...guestItem, quantity } : guestItem))
      load()
      return
    }
    await supabase.from('cart_items').update({ quantity }).eq('id', item.id)
    load()
  }
  const remove = async (item) => {
    if (!user) {
      saveGuestCart(getGuestCart().filter((guestItem) => guestItem.product_id !== item.product_id))
      load()
      return
    }
    await supabase.from('cart_items').delete().eq('id', item.id)
    load()
  }
  const subtotal = items.reduce((sum, i) => sum + i.quantity * (i.products?.price || 0), 0)
  if (loading) return <Loading />
  return <div className="page cart-page"><div className="page-title"><span className="eyebrow">Your basket</span><h1>Shopping cart</h1></div>{items.length ? <div className="cart-layout"><div className="cart-list">{items.map(i => <div className="cart-row" key={i.id}><img src={imageUrl(i.products)} alt={i.products.name} onError={handleImageError} /><div className="cart-product"><b>{i.products.name}</b><span>{money(i.products.price)}</span></div><div className="qty"><button onClick={() => update(i, i.quantity - 1)}>−</button><span>{i.quantity}</span><button onClick={() => update(i, i.quantity + 1)}>+</button></div><b>{money(i.quantity * i.products.price)}</b><button className="icon-button" onClick={() => remove(i)} aria-label="Remove"><Trash2 /></button></div>)}</div><OrderSummary subtotal={subtotal} button={<Link className="button full" to="/checkout">Proceed to checkout</Link>} /></div> : <Empty text="Your cart is empty." />}</div>
}

function OrderSummary({ subtotal, button }) {
  const delivery = subtotal >= 100 || subtotal === 0 ? 0 : 8
  return <aside className="summary"><h3>Order summary</h3><div><span>Subtotal</span><b>{money(subtotal)}</b></div><div><span>Delivery</span><b>{delivery ? money(delivery) : 'Free'}</b></div><hr /><div className="total"><span>Total</span><b>{money(subtotal + delivery)}</b></div>{button}</aside>
}

function Checkout() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [confirm, setConfirm] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }
    supabase.from('cart_items').select('*, products(*)').eq('user_id', user.id).then(({ data, error: loadError }) => {
      if (loadError) setError(loadError.message)
      setItems(data || [])
      setLoading(false)
    })
  }, [user])
  const subtotal = items.reduce((sum,i) => sum + i.quantity * i.products.price, 0)
  const placeOrder = async (e) => {
    e.preventDefault()
    if (!user) return
    setError('')
    const form = new FormData(e.currentTarget)
    const address = `${form.get('address')}, ${form.get('city')}, ${form.get('postal')}`
    const delivery = subtotal >= 100 ? 0 : 8
    const { data: order, error: orderError } = await supabase.from('orders').insert({ user_id: user.id, total_amount: subtotal + delivery, delivery_address: address, phone: form.get('phone'), status: 'placed', payment_status: 'pending' }).select().single()
    if (orderError) { setError(orderError.message); return }
    const orderItems = items.map(i => ({ order_id: order.id, product_id: i.products.id, quantity: i.quantity, unit_price: i.products.price }))
    const { error: itemsError } = await supabase.from('order_items').insert(orderItems)
    if (itemsError) { setError(itemsError.message); return }
    await supabase.rpc('decrement_stock', { items: orderItems.map(i => ({ product_id: i.product_id, quantity: i.quantity })) })
    await supabase.from('cart_items').delete().eq('user_id', user.id)
    setConfirm(order)
  }
  if (loading) return <Loading />
  if (!user) return <div className="page narrow"><div className="panel confirmation"><h1>Sign in to checkout</h1><p>Your cart will be available after you sign in.</p><Link className="button" to="/login">Sign in</Link></div></div>
  if (confirm) return <div className="confirmation"><div>✓</div><span className="eyebrow">Order confirmed</span><h1>Thank you!</h1><p>Your order <b>{confirm.id.slice(0,8).toUpperCase()}</b> has been placed.</p><Link className="button" to="/orders">View orders</Link></div>
  return <div className="page"><div className="page-title"><span className="eyebrow">Secure checkout</span><h1>Delivery details</h1></div>{items.length ? <div className="checkout-layout"><form id="checkout" className="panel form" onSubmit={placeOrder}><div className="form-grid"><label>Full name<input name="name" required /></label><label>Email<input name="email" type="email" defaultValue={user.email} required /></label><label>Phone number<input name="phone" required /></label><label>City<input name="city" required /></label></div><label>Delivery address<textarea name="address" required /></label><label>Postal code<input name="postal" required /></label>{error && <div className="form-message">{error}</div>}</form><OrderSummary subtotal={subtotal} button={<button form="checkout" className="button full">Place order</button>} /></div> : <Empty text="Your cart is empty." />}</div>
}

function Orders() {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [cancelling, setCancelling] = useState('')
  const [error, setError] = useState('')
  const load = async () => {
    const { data, error: loadError } = await supabase
      .from('orders')
      .select('*, order_items(*, products(name,image_url))')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    setError(loadError?.message || '')
    setOrders(data || [])
    setLoading(false)
  }
  useEffect(() => { load() }, [user])
  const cancelOrder = async (order) => {
    if (!window.confirm('Cancel this order? Your reserved stock will be restored.')) return
    setCancelling(order.id)
    setError('')
    const { error: cancelError } = await supabase.rpc('cancel_order', { order_id: order.id })
    if (cancelError) {
      setError(cancelError.message)
    } else {
      await load()
    }
    setCancelling('')
  }
  if (loading) return <Loading />
  return <div className="page"><div className="page-title"><span className="eyebrow">Account</span><h1>My orders</h1></div>{error && <div className="form-message">{error}</div>}{orders.length ? <div className="orders">{orders.map(o => <article className="order-card" key={o.id}><div className="order-head"><div><small>Order</small><b>#{o.id.slice(0,8).toUpperCase()}</b></div><div><small>Placed</small><b>{new Date(o.created_at).toLocaleDateString()}</b></div><div><small>Total</small><b>{money(o.total_amount)}</b></div><span className={`status ${o.status}`}>{o.status}</span></div>{o.status === 'cancelled' ? <div className="order-cancelled-banner" role="status"><strong>Order cancelled</strong><span>This order is no longer being processed. Its items remain here for your records.</span></div> : <div className="tracking"><span className={['placed','processing','shipped','delivered'].includes(o.status)?'active':''}>Placed</span><span className={['processing','shipped','delivered'].includes(o.status)?'active':''}>Processing</span><span className={['shipped','delivered'].includes(o.status)?'active':''}>Shipped</span><span className={o.status==='delivered'?'active':''}>Delivered</span></div>}<div>{o.order_items.map(i => <div className="order-item" key={i.id}><span>{i.products?.name}</span><span>Qty {i.quantity}</span><b>{money(i.unit_price * i.quantity)}</b></div>)}</div>{['placed','processing'].includes(o.status) && <div className="order-actions"><button type="button" className="text-button danger" disabled={cancelling === o.id} onClick={() => cancelOrder(o)}>{cancelling === o.id ? 'Cancelling…' : 'Cancel order'}</button></div>}</article>)}</div> : <Empty text="You have no orders yet." />}</div>
}

function Admin() {
  return <div className="admin-layout"><aside className="admin-sidebar"><b>StoreSync Admin</b><NavLink to="/admin"><LayoutDashboard /> Overview</NavLink><NavLink to="/admin/products"><Package /> Products</NavLink><NavLink to="/admin/inventory"><Boxes /> Inventory</NavLink><NavLink to="/admin/orders"><ShoppingBag /> Orders</NavLink><NavLink to="/admin/customers"><Users /> Customers</NavLink></aside><div className="admin-content"><Routes><Route index element={<AdminOverview />} /><Route path="products" element={<AdminProducts />} /><Route path="inventory" element={<AdminInventory />} /><Route path="orders" element={<AdminOrders />} /><Route path="customers" element={<AdminCustomers />} /></Routes></div></div>
}

function AdminOverview() {
  const [stats,setStats]=useState({sales:0,orders:0,customers:0,low:0})
  useEffect(()=>{ if(!supabase)return; Promise.all([supabase.from('orders').select('total_amount'),supabase.from('orders').select('id',{count:'exact',head:true}),supabase.from('profiles').select('id',{count:'exact',head:true}),supabase.from('products').select('id').lt('stock_quantity',10)]).then(([s,o,c,l])=>setStats({sales:(s.data||[]).reduce((a,x)=>a+Number(x.total_amount),0),orders:o.count||0,customers:c.count||0,low:l.data?.length||0}))},[])
  return <><div className="admin-heading"><div><span className="eyebrow">Workspace</span><h1>Dashboard</h1></div></div><div className="stat-grid"><Stat label="Total sales" value={money(stats.sales)} /><Stat label="Total orders" value={stats.orders} /><Stat label="Customers" value={stats.customers} /><Stat label="Low stock" value={stats.low} alert /></div><div className="panel chart-panel"><h3>Sales overview</h3><div className="chart-bars">{[35,52,44,68,58,82,74].map((v,i)=><div key={i}><span style={{height:`${v}%`}} /><small>{['M','T','W','T','F','S','S'][i]}</small></div>)}</div></div></>
}
function Stat({label,value,alert}) { return <div className={`stat ${alert?'alert':''}`}><span>{label}</span><b>{value}</b></div> }

function AdminProducts() {
  const [products,setProducts]=useState([]); const [categories,setCategories]=useState([]); const [editing,setEditing]=useState(null); const [message,setMessage]=useState('')
  const load=async()=>{const [p,c]=await Promise.all([supabase.from('products').select('*, categories(name)').order('created_at',{ascending:false}),supabase.from('categories').select('*').order('name')]);setProducts(p.data||[]);setCategories(c.data||[])}
  useEffect(()=>{load()},[])
  const save=async(e)=>{e.preventDefault();const f=new FormData(e.currentTarget);let image_url=f.get('image_url');const file=f.get('image');if(file?.size){const path=`${crypto.randomUUID()}-${file.name}`;const up=await supabase.storage.from('product-images').upload(path,file);if(up.error){setMessage(up.error.message);return}const {data}=supabase.storage.from('product-images').getPublicUrl(path);image_url=data.publicUrl}const payload={name:f.get('name'),sku:f.get('sku'),description:f.get('description'),price:Number(f.get('price')),stock_quantity:Number(f.get('stock')),category_id:f.get('category')||null,image_url,active:true};const result=editing?await supabase.from('products').update(payload).eq('id',editing.id):await supabase.from('products').insert(payload);if(result.error)setMessage(result.error.message);else{setEditing(null);e.currentTarget.reset();load()}}
  const remove=async(p)=>{if(confirm(`Delete ${p.name}?`)){const r=await supabase.from('products').delete().eq('id',p.id);if(r.error)setMessage(r.error.message);else load()}}
  return <><div className="admin-heading"><div><span className="eyebrow">Catalog</span><h1>Products</h1></div></div><div className="admin-columns"><form className="panel form" onSubmit={save}><h3>{editing?'Edit product':'Add product'}</h3>{editing&&<button type="button" className="text-button" onClick={()=>setEditing(null)}>Cancel edit</button>}<label>Name<input name="name" defaultValue={editing?.name} required /></label><label>SKU<input name="sku" defaultValue={editing?.sku} required /></label><label>Category<select name="category" defaultValue={editing?.category_id||''}><option value="">Uncategorized</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Description<textarea name="description" defaultValue={editing?.description} /></label><div className="form-grid"><label>Price<input name="price" type="number" step="0.01" defaultValue={editing?.price} required /></label><label>Stock<input name="stock" type="number" defaultValue={editing?.stock_quantity} required /></label></div><label>Image URL<input name="image_url" defaultValue={editing?.image_url||''} /></label><label>Or upload image<input name="image" type="file" accept="image/*" /></label>{message&&<div className="form-message">{message}</div>}<button className="button">{editing?'Save changes':'Add product'}</button></form><div className="panel table-wrap"><table><thead><tr><th>Product</th><th>SKU</th><th>Price</th><th>Stock</th><th></th></tr></thead><tbody>{products.map(p=><tr key={p.id}><td><b>{p.name}</b><small>{p.categories?.name}</small></td><td>{p.sku}</td><td>{money(p.price)}</td><td>{p.stock_quantity}</td><td><button className="text-button" onClick={()=>setEditing(p)}>Edit</button><button className="text-button danger" onClick={()=>remove(p)}>Delete</button></td></tr>)}</tbody></table></div></div></>
}

function AdminInventory() {
  const [items,setItems]=useState([]);const load=async()=>{const {data}=await supabase.from('products').select('*').order('name');setItems(data||[])};useEffect(()=>{load()},[])
  const update=async(p,value)=>{await supabase.from('products').update({stock_quantity:Number(value)}).eq('id',p.id);load()}
  return <><div className="admin-heading"><div><span className="eyebrow">Stock</span><h1>Inventory management</h1></div></div><div className="panel table-wrap"><table><thead><tr><th>SKU</th><th>Product</th><th>Price</th><th>Stock</th><th>Availability</th></tr></thead><tbody>{items.map(p=><tr key={p.id}><td>{p.sku}</td><td><b>{p.name}</b></td><td>{money(p.price)}</td><td><input className="stock-input" type="number" defaultValue={p.stock_quantity} onBlur={e=>update(p,e.target.value)} /></td><td><span className={p.stock_quantity<10?'stock-alert':'stock-ok'}>{p.stock_quantity<10?'Low stock':'Available'}</span></td></tr>)}</tbody></table></div></>
}

function AdminOrders() {
  const [orders,setOrders]=useState([]);const load=async()=>{const {data}=await supabase.from('orders').select('*, profiles(full_name,email), order_items(*, products(name))').order('created_at',{ascending:false});setOrders(data||[])};useEffect(()=>{load()},[])
  const update=async(o,status)=>{await supabase.from('orders').update({status}).eq('id',o.id);load()}
  return <><div className="admin-heading"><div><span className="eyebrow">Fulfillment</span><h1>Customer orders</h1></div></div><div className="panel table-wrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead><tbody>{orders.map(o=><tr key={o.id}><td><b>#{o.id.slice(0,8)}</b><small>{new Date(o.created_at).toLocaleDateString()}</small></td><td>{o.profiles?.full_name||o.profiles?.email||'Customer'}</td><td>{money(o.total_amount)}</td><td><select defaultValue={o.status} onChange={e=>update(o,e.target.value)}><option>placed</option><option>processing</option><option>shipped</option><option>delivered</option><option>cancelled</option></select></td></tr>)}</tbody></table></div></>
}

function AdminCustomers() {
  const [customers,setCustomers]=useState([]);useEffect(()=>{supabase.from('profiles').select('*').order('full_name').then(({data})=>setCustomers(data||[]))},[])
  return <><div className="admin-heading"><div><span className="eyebrow">Community</span><h1>Customers</h1></div></div><div className="panel table-wrap"><table><thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Role</th></tr></thead><tbody>{customers.map(c=><tr key={c.id}><td><b>{c.full_name||'Unnamed customer'}</b></td><td>{c.email}</td><td>{c.phone||'—'}</td><td>{c.role}</td></tr>)}</tbody></table></div></>
}

export default App
