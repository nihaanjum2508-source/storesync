import { useEffect, useMemo, useState } from 'react'
import { NavLink, useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import { Empty, ErrorState, Loading } from '../components/ShopUI'
import { supabase } from '../lib/supabase'

export default function Catalogue() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const category = searchParams.get('category') || ''
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest')
  const [priceRange, setPriceRange] = useState(searchParams.get('price') || 'all')
  const [availableOnly, setAvailableOnly] = useState(searchParams.get('available') === '1')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 12

  const updateParam = (key, value) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    })
  }

  const setCategory = (value) => updateParam('category', value)

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }
    let query = supabase.from('products').select('*, categories(id,name)').eq('active', true)
    if (category) query = query.eq('category_id', category)
    if (search) query = query.ilike('name', `%${search}%`)
    if (sort === 'low') query = query.order('price', { ascending: true })
    else if (sort === 'high') query = query.order('price', { ascending: false })
    else query = query.order('created_at', { ascending: false })

    Promise.all([query, supabase.from('categories').select('*').order('name')])
      .then(([productResult, categoryResult]) => {
        if (productResult.error) setError(productResult.error.message)
        else setProducts(productResult.data || [])
        setCategories(categoryResult.data || [])
        setLoading(false)
      })
  }, [search, category, sort])

  useEffect(() => {
    const nextSearch = searchParams.get('search') || ''
    if (nextSearch !== search) setSearch(nextSearch)
  }, [searchParams])

  useEffect(() => {
    setPage(1)
  }, [search, category, sort, priceRange, availableOnly])

  const visibleProducts = useMemo(() => {
    return products.filter((product) => {
      const price = Number(product.price || 0)
      const inRange = priceRange === 'under5000' ? price < 5000
        : priceRange === '5000-20000' ? price >= 5000 && price <= 20000
        : priceRange === 'over20000' ? price > 20000
        : true
      return inRange && (!availableOnly || Number(product.stock_quantity || 0) > 0)
    })
  }, [products, priceRange, availableOnly])

  const pageCount = Math.max(1, Math.ceil(visibleProducts.length / pageSize))
  const pagedProducts = visibleProducts.slice((page - 1) * pageSize, page * pageSize)
  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  return (
    <div className="pdf-catalog-layout">
      <aside className="pdf-catalog-sidebar">
        <b>StoreSync</b>
        <NavLink to="/">Storefront</NavLink>
        <NavLink to="/products" className="active">Products</NavLink>
        <NavLink to="/cart">Orders & Cart</NavLink>
        <NavLink to="/profile">Customers</NavLink>
      </aside>
      <div className="page pdf-catalog-content">
        <div className="page-title"><span className="eyebrow">Collection</span><h1>Product Catalogue</h1></div>
        {notice && <div className="catalog-notice" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}
        <button className="mobile-filter-toggle" type="button" onClick={() => setFiltersOpen((open) => !open)}><SlidersHorizontal size={18} /> Filters</button>
        <div className={`catalog-tools ${filtersOpen ? 'open' : ''}`}>
          <label className="search-box"><Search /><input value={search} onChange={(event) => { setSearch(event.target.value); updateParam('search', event.target.value) }} placeholder="Search products..." /></label>
          <select aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Category: All</option>
            {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <select aria-label="Price range" value={priceRange} onChange={(event) => { setPriceRange(event.target.value); updateParam('price', event.target.value === 'all' ? '' : event.target.value) }}>
            <option value="all">Price: Any</option>
            <option value="under5000">Under ₹5,000</option>
            <option value="5000-20000">₹5,000 - ₹20,000</option>
            <option value="over20000">Over ₹20,000</option>
          </select>
          <select aria-label="Sort" value={sort} onChange={(event) => { setSort(event.target.value); updateParam('sort', event.target.value) }}>
            <option value="newest">Sort: Newest</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
          <label className="availability-filter"><input type="checkbox" checked={availableOnly} onChange={(event) => { setAvailableOnly(event.target.checked); updateParam('available', event.target.checked ? '1' : '') }} /> Available only</label>
        </div>
        {loading ? <div className="product-grid skeleton-grid">{Array.from({ length: 8 }).map((_, index) => <div className="product-skeleton" key={index}><div /><span /><span /><span /></div>)}</div> : error ? <ErrorState text={error} /> : visibleProducts.length ? (
          <>
            <div className="product-grid">{pagedProducts.map((product) => <ProductCard key={product.id} product={product} notify={setNotice} />)}</div>
            {pageCount > 1 && (
              <nav className="catalog-pagination" aria-label="Product pages">
                <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1}>Previous</button>
                <span>Page {page} of {pageCount}</span>
                <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page === pageCount}>Next</button>
              </nav>
            )}
          </>
        ) : <Empty text="No products match these filters." />}
      </div>
    </div>
  )
}
