-- Idempotent catalog fill for the existing categories.
-- Run in Supabase SQL Editor. Existing rows are preserved; missing SKUs are inserted.
-- Category IDs are resolved by name, so no category UUIDs need to be hard-coded.

insert into public.categories (name)
values
  ('Accessories'), ('Audio'), ('Computers'), ('Fashion'), ('Home'),
  ('Lifestyle'), ('Office'), ('Photography'), ('Wearables')
on conflict (name) do nothing;

with seed(sku, name, description, price, stock_quantity, image_url, category_name) as (
  values
  ('ACC-CLASSIC-WATCH', 'Classic Leather Strap Watch', 'A refined everyday watch with a genuine leather strap and minimalist dial.', 3499, 16, 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=900&q=85', 'Accessories'),
  ('ACC-METAL-BRACELET', 'Brushed Metal Bracelet', 'A polished everyday bracelet with an adjustable clasp and brushed finish.', 1299, 24, 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=900&q=85', 'Accessories'),
  ('ACC-LEATHER-WALLET', 'Slim Leather Wallet', 'A compact full-grain leather wallet with organized card and cash pockets.', 1899, 30, 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=85', 'Accessories'),
  ('ACC-SUNGLASSES', 'Modern Polarized Sunglasses', 'Lightweight polarized sunglasses with UV protection and a timeless frame.', 2499, 20, 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=85', 'Accessories'),
  ('ACC-CANVAS-BAG', 'Everyday Canvas Tote', 'A durable canvas tote with reinforced handles and an organized interior.', 1599, 28, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85', 'Accessories'),
  ('ACC-BELT', 'Classic Reversible Belt', 'A versatile reversible leather belt with a smooth metal buckle.', 1799, 22, 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=85', 'Accessories'),

  ('AUD-PORTABLE-SPEAKER', 'Portable Wireless Speaker', 'Room-filling portable sound with Bluetooth connectivity and long battery life.', 4999, 18, 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=85', 'Audio'),
  ('AUD-NC-EARBUDS', 'Active Noise Cancelling Earbuds', 'Wireless earbuds with active noise cancellation and compact charging case.', 7999, 25, 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=900&q=85', 'Audio'),
  ('AUD-STUDIO-HEADPHONES', 'Studio Wireless Headphones', 'Comfortable over-ear headphones tuned for detailed everyday listening.', 9999, 14, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85', 'Audio'),
  ('AUD-SOUND-BAR', 'Compact Home Soundbar', 'A slim soundbar for clearer dialogue and immersive television audio.', 12999, 11, 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=900&q=85', 'Audio'),
  ('AUD-TURNTABLE', 'Bluetooth Turntable', 'A classic belt-drive turntable with wireless playback and built-in preamp.', 14999, 9, 'https://images.unsplash.com/photo-1466428990705-7d25f9ac0e4?auto=format&fit=crop&w=900&q=85', 'Audio'),
  ('AUD-DESKTOP-SPEAKERS', 'Desktop Stereo Speakers', 'Compact powered speakers with balanced sound for work and entertainment.', 5999, 17, 'https://images.unsplash.com/photo-1543512214-318c7553f230?auto=format&fit=crop&w=900&q=85', 'Audio'),

  ('COMP-ULTRABOOK', '14-inch Performance Ultrabook', 'A lightweight laptop with a vivid display, fast storage and all-day battery.', 79999, 10, 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=85', 'Computers'),
  ('COMP-DESKTOP', 'Compact Desktop Workstation', 'A space-saving desktop built for productive home and office workflows.', 64999, 8, 'https://images.unsplash.com/photo-1593640495253-23196b27a87f?auto=format&fit=crop&w=900&q=85', 'Computers'),
  ('COMP-MONITOR', '27-inch 4K Monitor', 'A crisp 4K display with accurate color and adjustable ergonomic stand.', 29999, 13, 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=85', 'Computers'),
  ('COMP-KEYBOARD', 'Wireless Mechanical Keyboard', 'A low-profile mechanical keyboard with reliable wireless connectivity.', 6999, 21, 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=85', 'Computers'),
  ('COMP-MOUSE', 'Ergonomic Wireless Mouse', 'An ergonomic precision mouse with silent controls and multi-device pairing.', 3999, 26, 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=900&q=85', 'Computers'),
  ('COMP-WEBCAM', 'Full HD Conference Webcam', 'A full HD webcam with autofocus and noise-reducing microphone.', 4999, 19, 'https://images.unsplash.com/photo-1623934199716-dc28818a6ec7?auto=format&fit=crop&w=900&q=85', 'Computers'),

  ('FASH-RUNNER', 'Urban Everyday Runner', 'Lightweight sneakers with breathable mesh and responsive cushioning.', 5999, 32, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85', 'Fashion'),
  ('FASH-JACKET', 'Minimal Softshell Jacket', 'A tailored softshell jacket for layered everyday comfort.', 6499, 18, 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85', 'Fashion'),
  ('FASH-SNEAKER', 'Classic Court Sneaker', 'A clean low-top sneaker with durable rubber outsole and cushioned footbed.', 7499, 27, 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=85', 'Fashion'),
  ('FASH-BAG', 'Structured Daily Bag', 'A structured everyday bag with secure compartments and adjustable strap.', 4299, 20, 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85', 'Fashion'),
  ('FASH-SHIRT', 'Premium Oxford Shirt', 'A crisp breathable shirt cut for smart casual and office wear.', 2999, 35, 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=85', 'Fashion'),
  ('FASH-SUNGLASSES', 'Fashion Frame Sunglasses', 'UV-protective sunglasses with a lightweight contemporary frame.', 2799, 24, 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=900&q=85', 'Fashion'),

  ('HOME-LAMP', 'Modern Table Lamp', 'A warm ambient table lamp with a linen shade and compact base.', 3499, 20, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85', 'Home'),
  ('HOME-CHAIR', 'Lounge Accent Chair', 'A comfortable accent chair with supportive cushioning and refined upholstery.', 18999, 7, 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=85', 'Home'),
  ('HOME-VASE', 'Ceramic Floor Vase', 'A sculptural ceramic vase for dried arrangements or standalone display.', 2999, 16, 'https://images.unsplash.com/photo-1618220179428-22790b461013?auto=format&fit=crop&w=900&q=85', 'Home'),
  ('HOME-RUG', 'Textured Area Rug', 'A soft low-pile rug with subtle texture for modern living spaces.', 8999, 10, 'https://images.unsplash.com/photo-1600166898405-da9535204843?auto=format&fit=crop&w=900&q=85', 'Home'),
  ('HOME-CANDLE', 'Santal Home Candle', 'A hand-poured scented candle with sandalwood and warm amber notes.', 1499, 30, 'https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?auto=format&fit=crop&w=900&q=85', 'Home'),
  ('HOME-SHELVING', 'Minimal Wall Shelf', 'A sturdy wall shelf with clean lines for books and decorative objects.', 4499, 14, 'https://images.unsplash.com/photo-1597072689227-8882273e8f6a?auto=format&fit=crop&w=900&q=85', 'Home'),

  ('LIFE-BOTTLE', 'Insulated Steel Bottle', 'A durable reusable bottle that keeps drinks cold throughout the day.', 1699, 34, 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=85', 'Lifestyle'),
  ('LIFE-YOGA-MAT', 'Cork Yoga Mat', 'A supportive natural-cork yoga mat with excellent grip and cushioning.', 3999, 22, 'https://images.unsplash.com/photo-1599447421416-3414500d18a5?auto=format&fit=crop&w=900&q=85', 'Lifestyle'),
  ('LIFE-BACKPACK', 'Urban Daypack', 'A streamlined daypack with padded laptop compartment and daily essentials pockets.', 5499, 19, 'https://images.unsplash.com/photo-1622260614153-03223fb72052?auto=format&fit=crop&w=900&q=85', 'Lifestyle'),
  ('LIFE-BLANKET', 'Soft Woven Throw', 'A breathable woven throw for sofas, beds and relaxed evenings.', 3299, 17, 'https://images.unsplash.com/photo-1583845112203-29329902332e?auto=format&fit=crop&w=900&q=85', 'Lifestyle'),
  ('LIFE-COFFEE-KIT', 'Pour-over Coffee Kit', 'A complete pour-over set for balanced, aromatic filter coffee at home.', 4999, 15, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85', 'Lifestyle'),
  ('LIFE-DIFFUSER', 'Essential Oil Diffuser', 'A quiet ultrasonic diffuser with soft ambient light and timed operation.', 2799, 24, 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=85', 'Lifestyle'),

  ('OFF-CHAIR', 'Ergonomic Office Chair', 'An adjustable office chair with lumbar support and breathable upholstery.', 14999, 12, 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?auto=format&fit=crop&w=900&q=85', 'Office'),
  ('OFF-DESK', 'Minimal Standing Desk', 'A spacious adjustable desk with a durable surface and clean cable routing.', 24999, 8, 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=85', 'Office'),
  ('OFF-DESK-LAMP', 'Architect Desk Lamp', 'A focused LED desk lamp with adjustable arm and dimmable light.', 3499, 18, 'https://images.unsplash.com/photo-1534073828943-f801091bb18c?auto=format&fit=crop&w=900&q=85', 'Office'),
  ('OFF-NOTEBOOK', 'Premium Hardcover Notebook', 'A lay-flat hardcover notebook with ruled archival-quality pages.', 899, 40, 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=900&q=85', 'Office'),
  ('OFF-ORGANIZER', 'Desktop Organizer Set', 'A modular organizer for stationery, devices and everyday desk essentials.', 2499, 23, 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=900&q=85', 'Office'),
  ('OFF-PRINTER', 'Wireless Office Printer', 'Reliable compact printing, scanning and copying with wireless setup.', 11999, 9, 'https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?auto=format&fit=crop&w=900&q=85', 'Office'),

  ('PHOTO-CAMERA', 'Mirrorless Travel Camera', 'A compact interchangeable-lens camera for crisp photos and 4K video.', 69999, 6, 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=85', 'Photography'),
  ('PHOTO-LENS', 'Versatile Prime Lens', 'A fast prime lens for portraits, low-light scenes and everyday photography.', 32999, 8, 'https://images.unsplash.com/photo-1512790182412-b19e6d62bc39?auto=format&fit=crop&w=900&q=85', 'Photography'),
  ('PHOTO-TRIPOD', 'Carbon Travel Tripod', 'A stable lightweight tripod with quick-release plate for travel setups.', 12999, 13, 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=900&q=85', 'Photography'),
  ('PHOTO-BAG', 'Weather-resistant Camera Bag', 'A protective padded camera bag with configurable compartments.', 5999, 16, 'https://images.unsplash.com/photo-1556306535-38febf6782e7?auto=format&fit=crop&w=900&q=85', 'Photography'),
  ('PHOTO-FILTER', 'ND Filter Kit', 'A multi-density filter kit for controlled exposure in bright conditions.', 4499, 18, 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=900&q=85', 'Photography'),
  ('PHOTO-LIGHT', 'Portable LED Video Light', 'A dimmable portable LED panel for portraits and product video.', 7999, 15, 'https://images.unsplash.com/photo-1535016120720-40c646be5580?auto=format&fit=crop&w=900&q=85', 'Photography'),

  ('WEAR-SMARTWATCH', 'Health Smartwatch', 'A versatile smartwatch with fitness tracking, notifications and GPS.', 19999, 18, 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=900&q=85', 'Wearables'),
  ('WEAR-FITNESS-BAND', 'Fitness Activity Band', 'A lightweight activity tracker for sleep, steps and heart-rate insights.', 4999, 26, 'https://images.unsplash.com/photo-1557438159-51eec7a6c9e8?auto=format&fit=crop&w=900&q=85', 'Wearables'),
  ('WEAR-RUN-WATCH', 'GPS Running Watch', 'An endurance running watch with pace, route and recovery metrics.', 24999, 12, 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=900&q=85', 'Wearables'),
  ('WEAR-SLEEP-BAND', 'Sleep Tracking Band', 'A comfortable sleep tracking band that records sleep stages, duration and overnight trends.', 6999, 20, 'https://images.unsplash.com/photo-1576243345690-4e4b79b63288?auto=format&fit=crop&w=900&q=85', 'Wearables'),
  ('WEAR-SMART-RING', 'Titanium Smart Ring', 'A lightweight titanium smart ring with activity, heart-rate and sleep insights.', 14999, 10, 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=85', 'Wearables'),
  ('WEAR-KIDS-WATCH', 'Kids Safety Smartwatch', 'A child-friendly smartwatch with location sharing and calling controls.', 8999, 15, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85', 'Wearables')
)
insert into public.products (sku, name, description, price, stock_quantity, image_url, category_id, active)
select
  seed.sku,
  seed.name,
  seed.description,
  seed.price,
  seed.stock_quantity,
  seed.image_url,
  (select c.id from public.categories c where c.name = seed.category_name),
  true
from seed
where not exists (select 1 from public.products p where p.sku = seed.sku);

-- Update the wearable images even if these products were seeded before.
update public.products
set image_url = 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=85',
    description = 'A lightweight titanium smart ring with activity, heart-rate and sleep insights.',
    active = true
where sku = 'WEAR-SMART-RING';

update public.products
set image_url = 'https://images.unsplash.com/photo-1576243345690-4e4b79b63288?auto=format&fit=crop&w=900&q=85',
    description = 'A comfortable sleep tracking band that records sleep stages, duration and overnight trends.',
    active = true
where sku = 'WEAR-SLEEP-BAND';
