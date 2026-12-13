-- ============================================================================
-- NAINTRAM Sample Products Seed (run in Supabase SQL Editor after schema.sql)
-- ============================================================================

insert into public.products (name, category, description, price, sizes_or_shades, stock, image_url)
values
  (
    'Naintram Core Tee',
    'clothing',
    '100% cotton, 220 GSM, boxy unisex fit. XS–3XL.',
    799,
    array['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'],
    24,
    '/images/prod_core_tee.jpg'
  ),
  (
    'Indigo Oversized Hoodie',
    'clothing',
    'Heavyweight brushed fleece, relaxed drop shoulder. XS–3XL.',
    1899,
    array['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'],
    12,
    '/images/prod_hoodie_indigo.jpg'
  ),
  (
    'Sand Relaxed Trousers',
    'clothing',
    'Breathable cotton-linen wide leg. XS–3XL.',
    1499,
    array['XS', 'S', 'M', 'L', 'XL'],
    16,
    '/images/prod_trousers_sand.jpg'
  ),
  (
    'Terracotta Co-ord Set',
    'clothing',
    'Two-piece relaxed shirt & trouser set. XS–3XL.',
    2299,
    array['S', 'M', 'L', 'XL'],
    8,
    '/images/prod_terracotta_coord.jpg'
  ),
  (
    'Zari Draped Kurta',
    'clothing',
    'Handwoven plum silk-cotton kurta. XS–3XL.',
    2499,
    array['XS', 'S', 'M', 'L', 'XL', '2XL'],
    6,
    '/images/prod_kurta_plum.jpg'
  ),
  (
    'Daily Canvas Tote',
    'clothing',
    'Heavyweight organic canvas, one size.',
    499,
    array['One Size'],
    0,
    '/images/prod_tote_canvas.jpg'
  ),
  (
    'Nain Tinted Lip Balm SPF 15',
    'cosmetics',
    'Cushiony kokum butter & mineral SPF 15 lip tint.',
    349,
    array['Clay', 'Rose', 'Nude'],
    18,
    '/images/prod_tint_apricot.jpg'
  ),
  (
    'Skin Tint Serum Foundation',
    'cosmetics',
    'Breathable second-skin finish in 8 flexible shades.',
    799,
    array['01 Ivory Silk', '02 Petal Dew', '03 Warm Honey', '04 Sand Olive', '05 Golden Tan', '06 Toasted Almond', '07 Rich Amber', '08 Deep Espresso'],
    15,
    '/images/prod_foundation_tint.jpg'
  ),
  (
    'Kajal Intense',
    'cosmetics',
    '12-hour smudge-proof wear, jet black.',
    299,
    array['Jet Black'],
    30,
    '/images/prod_kajal_eclipse.jpg'
  ),
  (
    'Vitamin C Face Serum 30 ml',
    'cosmetics',
    'Brightening daily antioxidant glow drops.',
    649,
    array['30 ml'],
    14,
    '/images/prod_serum_saffron.jpg'
  ),
  (
    'Matte Sunscreen SPF 50',
    'cosmetics',
    'Zero white cast, weightless broad-spectrum gel.',
    499,
    array['50 g'],
    22,
    '/images/prod_sunscreen_matte.jpg'
  ),
  (
    'Ritual Gift Box',
    'cosmetics',
    'Curated glow trio in our keepsake plum box.',
    1199,
    array['Keepsake Box'],
    0,
    '/images/prod_ritual_box.jpg'
  );
