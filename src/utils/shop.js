export const money = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))

export const localProductImages = {
  'SONY-PS5-SLIM': '/images/playstation-5.jpg',
  'DELL-XPS13': '/images/dell-xps-13.jpg',
  'JBL-FLIP6': '/images/jbl-flip-6.jpg',
  'LOGI-MX3S': '/images/logitech-mx-master.jpg',
  'AP-WATCH-S10': '/images/apple-watch-series-10.jpg',
  'FADO-LAMP': '/images/fado-table-lamp.jpg',
  'NIKE-AF1-07': '/images/nike-air-force-1.jpg',
  'ASUS-VIVO15': 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=85',
  'APPLE-AP2-PRO': '/images/apple-airpods-pro.jpg',
  'SAM-WATCH7': 'https://images.unsplash.com/photo-1434494878577-86c23bcb06b9?auto=format&fit=crop&w=900&q=85',
  'SONY-XM5': 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=900&q=85',
  'FASH-BAG': 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85',
  'PREM-PULSE': 'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=900&q=85',
  'PREM-URBAN-LAP': 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=85',
  'PREM-MOMENT-CAMERA': 'https://images.unsplash.com/photo-1502982720700-bfff97f2ecac?auto=format&fit=crop&w=900&q=85',
  'PREM-RUNNER': 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=900&q=85',
  'HOME-CANDLE': 'https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?auto=format&fit=crop&w=900&q=85',
  'LIFE-BACKPACK': 'https://images.unsplash.com/photo-1622260614153-03223fb72052?auto=format&fit=crop&w=900&q=85',
  'PHOTO-LENS': 'https://images.unsplash.com/photo-1512790182412-b19e6d62bc39?auto=format&fit=crop&w=900&q=85',
  'WEAR-SMART-RING': 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=85',
  'WEAR-SLEEP-BAND': 'https://images.unsplash.com/photo-1576243345690-4e4b79b63288?auto=format&fit=crop&w=900&q=85',
}

const categoryImages = {
  Accessories: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85',
  Audio: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85',
  Computers: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=85',
  Fashion: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=900&q=85',
  Home: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=900&q=85',
  Lifestyle: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=85',
  Office: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=85',
  Photography: 'https://images.unsplash.com/photo-1452780212940-6f5c0d14d848?auto=format&fit=crop&w=900&q=85',
  Wearables: 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=900&q=85',
}

export const imageUrl = (product) =>
  localProductImages[product?.sku] || product?.image_url || categoryImages[product?.categories?.name] || '/images/fallback.svg'

export const handleImageError = (event) => {
  if (!event.currentTarget.dataset.fallbackApplied) {
    event.currentTarget.dataset.fallbackApplied = 'true'
    event.currentTarget.src = '/images/fallback.svg'
  }
}
