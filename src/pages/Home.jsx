import { Link } from 'react-router-dom'
import { ArrowUpRight, ChevronRight } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import { Empty, ErrorState, Loading, useQuery } from '../components/ShopUI'

const categoryImages = {
  Accessories: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=900&q=85',
  Audio: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=900&q=85',
  Computers: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=85',
  Fashion: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=900&q=85',
  Home: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=900&q=85',
  Lifestyle: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=85',
  Office: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=85',
  Photography: 'https://images.unsplash.com/photo-1452780212940-6f5c0d14d848?auto=format&fit=crop&w=900&q=85',
  Wearables: 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=900&q=85',
}

const fallbackCategoryImages = [
  'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1493723843671-1d655e66ac1c?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1434494878577-86c23bcb06b9?auto=format&fit=crop&w=900&q=85',
]

const normalizedCategoryImages = Object.fromEntries(
  Object.entries(categoryImages).map(([name, image]) => [name.trim().toLowerCase().replace(/\s+/g, ' '), image])
)

const categoryImageFor = (category, index) => {
  const key = String(category.name || '').trim().toLowerCase().replace(/\s+/g, ' ')
  return normalizedCategoryImages[key] || fallbackCategoryImages[index % fallbackCategoryImages.length]
}

const heroImage = 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1400&q=90'

export default function Home() {
  const { data: products, loading, error } = useQuery((db) =>
    db.from('products').select('*, categories(name)').eq('active', true).order('created_at', { ascending: false }).limit(8))
  const { data: categories } = useQuery((db) => db.from('categories').select('*').order('name'))

  return (
    <div>
      <section className="hero editorial-hero">
        <div className="hero-copy">
          <span className="eyebrow">StoreSync Collection · 2026</span>
          <h1>Smart finds for work, home and everyday life.</h1>
          <p>Explore dependable electronics, fashion, lifestyle essentials and home products selected to make every day simpler.</p>
          <div className="hero-actions">
            <Link className="button" to="/products">Explore products <ChevronRight size={18} /></Link>
            <span>Browse every collection in one place</span>
          </div>
        </div>
        <div className="hero-art editorial-hero-art">
          <img src={heroImage} alt="Curated contemporary retail interior" />
          <div className="hero-editorial-label">
            <small>StoreSync selection</small>
            <strong>01 / 04</strong>
          </div>
        </div>
      </section>
      <div className="editorial-ticker" aria-label="Store highlights">
        <span>New arrivals</span><i>•</i><span>Everyday essentials</span><i>•</i><span>Fast delivery</span><i>•</i><span>Secure checkout</span>
      </div>
      <section className="section">
        <div className="section-heading editorial-heading"><div><span className="eyebrow">Browse collections</span><h2>Shop by category</h2></div><p>Find products for work, entertainment, travel and home.</p></div>
        {categories.length ? (
          <div className="category-grid editorial-category-grid">
            {categories.map((category, index) => (
              <Link
                key={category.id}
                to={`/products?category=${category.id}`}
                className="category-card"
                style={{ '--category-image': `url("${categoryImageFor(category, index)}")` }}
              >
                <span className="category-index">{String(index + 1).padStart(2, '0')}</span>
                <div><b>{category.name}</b><span>Explore <ArrowUpRight size={15} /></span></div>
              </Link>
            ))}
          </div>
        ) : <Empty compact text="No categories have been added yet." />}
      </section>
      <section className="section">
        <div className="section-heading editorial-heading">
          <div><span className="eyebrow">Selected for you</span><h2>Featured products</h2></div>
          <Link to="/products">View complete collection <ArrowUpRight size={16} /></Link>
        </div>
        {loading ? <Loading /> : error ? <ErrorState text={error} /> : products.length ? (
          <div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        ) : <Empty text="No active products yet." />}
      </section>
    </div>
  )
}
