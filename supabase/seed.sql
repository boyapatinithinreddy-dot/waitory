-- Local dev seed data. Run automatically by `supabase db reset`.
--
-- Push to a remote project with:
--   supabase db query --linked --file supabase/seed.sql
-- (db push --include-seed only tracks a content hash and will silently
-- skip re-running changed seed data against an already-seeded project.)
--
-- These are real Stripe Product/Price IDs from the live test-mode Stripe
-- account, denominated in CAD.

delete from plans where id = 'unlimited';

insert into plans (id, name, stripe_product_id, stripe_price_id, max_locations, price_monthly_cents, currency)
values
  ('starter', 'Starter', 'prod_Uo4NSlw50E5nsB', 'price_1ToSEpRp7ubV9stDLVJhT5m0', 1, 2900, 'cad'),
  ('growth', 'Growth', 'prod_Uo4OpZVF1cBJjX', 'price_1ToSFVRp7ubV9stD0bQMfGw1', 10, 7900, 'cad'),
  ('enterprise', 'Enterprise', 'prod_Uo4PKwpcd9dGXh', 'price_1ToSGJRp7ubV9stDneE0vEbF', null, 29900, 'cad')
on conflict (id) do update set
  name = excluded.name,
  stripe_product_id = excluded.stripe_product_id,
  stripe_price_id = excluded.stripe_price_id,
  max_locations = excluded.max_locations,
  price_monthly_cents = excluded.price_monthly_cents,
  currency = excluded.currency;

-- Takeout menu for the Ancaster location, transcribed from the reference
-- "Stacked" prototype app (ancaster-waitlist-app-...run.app). Hero images
-- are hotlinked from stackedpancakehouse.ca's real CDN via that app's own
-- image-proxy -- see the Risks section of the takeout-ordering plan for
-- why that's a real dependency, not a design choice to keep long-term.
-- Re-runnable: clears this location's menu first (cascades to items and
-- ingredient chips) before reinserting.

delete from menu_categories
where location_id = (select id from locations where slug = 'restaurent-ancaster');

insert into menu_categories (location_id, name, slug, description, hero_image_url, sort_order)
select l.id, v.name, v.slug, v.description, v.hero_image_url, v.sort_order
from locations l
cross join (values
  ('Daily Specials', 'daily-specials', 'Weekday deals. Available Monday-Friday only. Valid dine-in only.',
    'https://www.stackedpancakehouse.ca/api/image-proxy?url=https%3A%2F%2Fd3tzpe3210s0tc.cloudfront.net%2FBreakfast%20Special_05.06.25%20(1)-1920x1280.jpg%3Fv%3D2026-03-04T10%3A16%3A12.549Z', 1),
  ('Breakfast', 'breakfast', 'Served with homefries & toast. Sub peameal or turkey bacon, add $1.00. Add Signature Flavour to Stack $1.99 (Excluding Crepe Stack). Add Premium Flavour to pancakes $2.99.',
    'https://www.stackedpancakehouse.ca/api/image-proxy?url=https%3A%2F%2Fd3tzpe3210s0tc.cloudfront.net%2FJumbo%20Express_05.06.25%20(1)-1400x933.jpg%3Fv%3D2026-03-04T10%3A16%3A12.543Z', 2),
  ('Premium Stacks', 'premium-stacks', 'Topped with icing sugar & whip.',
    'https://www.stackedpancakehouse.ca/api/image-proxy?url=https%3A%2F%2Fd3tzpe3210s0tc.cloudfront.net%2FNewMenu_ConfettiCookie_08.26.25_1-2400x1600.jpg%3Fv%3D2026-03-04T10%3A16%3A12.257Z', 3),
  ('Signature Stacks', 'signature-stacks', 'Topped with icing sugar & whip.',
    'https://www.stackedpancakehouse.ca/api/image-proxy?url=https%3A%2F%2Fd3tzpe3210s0tc.cloudfront.net%2FNewMenu_CinnabunPancakes_26.08.25_1-1400x933.jpg%3Fv%3D2026-03-04T10%3A16%3A12.254Z', 4),
  ('Eggs Benedicts', 'eggs-benedicts', 'Topped with hollandaise, garnished with cheese, served with homefries & fresh fruit.',
    'https://www.stackedpancakehouse.ca/api/image-proxy?url=https%3A%2F%2Fd3tzpe3210s0tc.cloudfront.net%2FSouthwest%20Benedict%202_05.06.25%20(1)-1400x933.jpg%3Fv%3D2026-03-04T10%3A16%3A12.506Z', 5),
  ('Stacked Omelettes', 'stacked-omelettes', 'Served with homefries & toast. Sub egg whites, add $1.99 (60 Cals).',
    'https://www.stackedpancakehouse.ca/api/image-proxy?url=https%3A%2F%2Fd3tzpe3210s0tc.cloudfront.net%2FMexican%20Omelette_05.06.25%20(1)-1400x934.jpg%3Fv%3D2026-03-04T10%3A16%3A12.537Z', 6),
  ('Stacked Hashes', 'stacked-hashes', 'Topped with 2 eggs, tossed with homefries, garnished with green onions & served with toast.',
    'https://www.stackedpancakehouse.ca/api/image-proxy?url=https%3A%2F%2Fd3tzpe3210s0tc.cloudfront.net%2FHot%20Honey%20Chicken%20Hash_05.06.25-1400x933.jpg%3Fv%3D2026-03-04T10%3A16%3A12.534Z', 7),
  ('Signature French Toast', 'signature-french-toast', 'Topped with icing sugar, whip & cinnamon.',
    'https://www.stackedpancakehouse.ca/api/image-proxy?url=https%3A%2F%2Fd3tzpe3210s0tc.cloudfront.net%2FNewMenu_NYStrawberryFrenchToast_08.26.25_1-1400x933.jpg%3Fv%3D2026-03-04T10%3A16%3A12.249Z', 8),
  ('Signature Waffles', 'signature-waffles', 'Topped with icing sugar & whip.',
    'https://www.stackedpancakehouse.ca/api/image-proxy?url=https%3A%2F%2Fd3tzpe3210s0tc.cloudfront.net%2FStrawberry_Nutella_Waffle%20(1)-1920x1280.jpg%3Fv%3D2026-03-04T10%3A16%3A12.504Z', 9),
  ('Crepes', 'crepes', 'Topped with icing sugar & whip. Served with homefries.',
    'https://www.stackedpancakehouse.ca/api/image-proxy?url=https%3A%2F%2Fd3tzpe3210s0tc.cloudfront.net%2FStrawberry%20Vanilla%20Crepes_05.06.25-1400x933.jpg%3Fv%3D2026-03-04T10%3A16%3A12.528Z', 10),
  ('Avocado Toasts', 'avocado-toasts', 'Served with homefries or fresh fruit.',
    'https://www.stackedpancakehouse.ca/api/image-proxy?url=https%3A%2F%2Fd3tzpe3210s0tc.cloudfront.net%2FNewMenu_CornBeanAvocadoToast_08.26.25_2-1400x933.jpg%3Fv%3D2026-03-04T10%3A16%3A12.260Z', 11),
  ('Starting Light', 'starting-light', 'Lighter bites that bring the flavour.', null, 12),
  ('Lunch', 'lunch', 'Served with fries, homefries, soup or upgrade your side.', null, 13),
  ('Burgers & Wraps', 'burgers-wraps', 'Housemade burgers garnished with lettuce, tomatoes, red onions & pickles. Served with fries, homefries, soup or upgrade your side.', null, 14),
  ('Hot Drinks', 'hot-drinks', 'Sub oat milk, add 99 cents (60-80 Cals).', null, 15),
  ('Iced or Hot Lattes', 'iced-hot-lattes', 'Available hot or iced.', null, 16),
  ('Cold Drinks & Smoothies', 'cold-drinks-smoothies', 'Smoothies, lemonades, soft drinks, juice & milk.', null, 17),
  ('Sides', 'sides', 'The perfect add-ons.', null, 18),
  ('Breakfast Upgrades', 'breakfast-upgrades', 'Make breakfast your way.', null, 19),
  ('Lunch Upgrades', 'lunch-upgrades', 'Level up your lunch side.', null, 20)
) as v(name, slug, description, hero_image_url, sort_order)
where l.slug = 'restaurent-ancaster';

insert into menu_items (
  category_id, name, description, price_cents, calorie_min, calorie_max,
  is_vegetarian, is_gluten_friendly, sort_order
)
select mc.id, v.name, v.description, v.price_cents, v.calorie_min, v.calorie_max,
  v.is_vegetarian, v.is_gluten_friendly, v.sort_order
from menu_categories mc
join (values
  -- Daily Specials
  ('daily-specials', 'Breakfast Special', '2 eggs, choice of bacon, ham or sausage, homefries & toast. Available Monday-Friday, 7-9 a.m. Taxes extra. Valid dine-in only. Not valid on statutory holidays.', 699, 770, 1100, false, false, 1),
  ('daily-specials', 'Burgers of the Day', 'Served with homefries & toast. Sub peameal or turkey bacon, add $1.00.', 1399, null, null, false, false, 2),
  -- Breakfast
  ('breakfast', 'Express', '2 eggs, choice of bacon, ham or sausage, homefries & toast. Sub peameal or turkey bacon, add $1.00.', 1199, 770, 1100, false, false, 1),
  ('breakfast', 'Express No Meat', '2 eggs, homefries, sliced tomatoes & toast.', 1049, 700, 760, true, false, 2),
  ('breakfast', 'Jumbo Express', '3 eggs, choice of bacon, ham or sausage, homefries & toast. Sub peameal or turkey bacon, add $1.00.', 1399, 1030, 1440, false, false, 3),
  ('breakfast', 'The Meatlover''s', '3 eggs with bacon, ham, sausage, homefries & toast.', 1699, 1500, 1560, false, false, 4),
  ('breakfast', 'Steak N'' Eggs', '6 oz. seasoned steak with tomato garnish, 3 eggs, homefries & toast.', 2299, 1330, 1390, false, false, 5),
  ('breakfast', 'Breakfast Wrap', '3 eggs with your choice of 4 toppings: onions, peppers, tomatoes, mushrooms, jalapenos, spinach, smashed avocado, pico salsa, bacon, ham, sausage, cheddar, mozza or feta. Served with homefries.', 1599, 960, 1220, true, false, 6),
  ('breakfast', 'Junior Stack', '2 eggs served with 1 bacon, 1 sausage, 1 pancake, homefries & toast.', 1399, 1040, 1100, false, false, 7),
  ('breakfast', 'Pancake Stack', '2 eggs served with 2 bacon, 2 sausage, 2 pancakes & homefries.', 1699, 1480, 1480, false, false, 8),
  ('breakfast', 'Pancake Stack No Meat', '2 eggs served with 2 pancakes & homefries.', 1499, 1060, 1060, true, false, 9),
  ('breakfast', 'French Toast Stack', '2 eggs served with 2 bacon, 2 sausage, 2 pieces of french toast & homefries.', 1799, 1470, 1470, false, false, 10),
  ('breakfast', 'Waffle Stack', '2 eggs served with 2 bacon, 2 sausage, 2 fresh mini waffles & homefries.', 1799, 1180, 1180, false, false, 11),
  ('breakfast', 'Crepe Stack', '2 eggs, 2 bacon, 2 sausages, homefries & a choice of either Banana Berry (contains NUTELLA) or Strawberry Vanilla Crepes.', 1999, 1600, 1720, false, false, 12),
  -- Premium Stacks
  ('premium-stacks', 'Honey Butter', 'Soaked in our famous housemade maple honey butter.', 1599, 1520, 1520, true, false, 1),
  ('premium-stacks', 'Maple Banana Crunch', 'Filled & topped with maple syrup & granola, finished with sliced banana.', 1599, 1410, 1410, true, false, 2),
  ('premium-stacks', 'Confetti Cookie', 'Filled & topped with crushed cookie pieces & rainbow sprinkles, finished with vanilla icing.', 1599, 1410, 1410, true, false, 3),
  ('premium-stacks', 'Cookie Butter', 'Filled & topped with Biscoff topping & Biscoff cookie crumble, finished with vanilla icing.', 1699, 1630, 1630, true, false, 4),
  ('premium-stacks', 'NY Strawberry Cheesecake', 'Topped with strawberry jam, cream cheese icing, Biscoff cookie crumble & fresh strawberries.', 1599, 1260, 1260, true, false, 5),
  ('premium-stacks', 'Banana Berry Cheesecake', 'Filled with blueberry jam, topped with cream cheese icing, Biscoff cookie crumble, banana, fresh strawberries & blueberries.', 1799, 1310, 1310, true, false, 6),
  ('premium-stacks', 'Double Berry', 'Filled with mixed berry jam, topped with cream cheese icing, fresh strawberries & blueberries.', 1599, 1160, 1160, true, false, 7),
  -- Signature Stacks
  ('signature-stacks', 'Pancakes', 'Our signature homestyle pancake stack.', 1099, 750, 750, true, false, 1),
  ('signature-stacks', 'Gluten-Friendly Pancakes', 'Fluffy gluten-friendly pancakes cooked to golden perfection.', 1399, 870, 870, true, true, 2),
  ('signature-stacks', 'Chocolate Chip', 'Our signature pancakes loaded with rich chocolate chips.', 1299, 940, 940, true, false, 3),
  ('signature-stacks', 'Blueberry', 'Our signature pancakes loaded with juicy blueberries.', 1299, 850, 850, true, false, 4),
  ('signature-stacks', 'Strawberry Banana', 'Our signature pancakes topped with sweet strawberries and fresh bananas.', 1399, 960, 960, true, false, 5),
  ('signature-stacks', 'Chocolate Banana', 'Our signature pancakes with chocolate chips and fresh bananas.', 1399, 1020, 1020, true, false, 6),
  ('signature-stacks', 'Strawberry with Nutella', 'Our signature pancakes topped with sweet strawberries and NUTELLA.', 1499, 1120, 1120, true, false, 7),
  ('signature-stacks', 'Cinnabun Cakes', 'Our signature pancakes filled with cinnabun, topped with cream cheese icing.', 1499, 1480, 1480, true, false, 8),
  -- Eggs Benedicts
  ('eggs-benedicts', 'Bacon Benedict', 'Two poached eggs on toasted English muffin with bacon and rich hollandaise.', 1599, 1070, 1070, false, false, 1),
  ('eggs-benedicts', 'Turkey Bacon Benedict', 'Two poached eggs on toasted English muffin with turkey bacon and rich hollandaise.', 1599, 930, 930, false, false, 2),
  ('eggs-benedicts', 'Ham Benedict', 'Two poached eggs on toasted English muffin with ham and rich hollandaise.', 1599, 1020, 1020, false, false, 3),
  ('eggs-benedicts', 'Corn & Black Bean Benedict', 'Smashed avocado, black bean, corn & pico salsa, balsamic & feta.', 1699, 1200, 1200, true, false, 4),
  ('eggs-benedicts', 'Southwest Benedict', 'Smashed avocado, pico salsa & chipotle mayo.', 1599, 1170, 1170, true, false, 5),
  ('eggs-benedicts', 'Hot Honey Chicken Benedict', 'Crispy chicken tenders tossed in hot honey.', 1899, 1230, 1230, false, false, 6),
  ('eggs-benedicts', 'Peameal Benedict', 'Add spinach for $1.29.', 1599, 950, 950, false, false, 7),
  ('eggs-benedicts', 'Spinach & Mushroom Benedict', 'Fresh baby spinach and mushrooms topped with creamy hollandaise.', 1599, 800, 800, true, false, 8),
  ('eggs-benedicts', 'Steak Benedict', 'Seasoned steak topped with sauteed peppers & mushrooms, finished with hollandaise, BBQ sauce & green onions.', 2499, 1230, 1230, false, false, 9),
  -- Stacked Omelettes
  ('stacked-omelettes', 'Deluxe Western', 'Ham, onions, peppers & cheddar.', 1499, 980, 1040, false, false, 1),
  ('stacked-omelettes', 'Mexican', 'Sausage, peppers, onions, mozza, buffalo sauce, smashed avocado & pico salsa.', 1599, 1050, 1110, false, false, 2),
  ('stacked-omelettes', 'Spinach Florentine', 'Spinach, mushrooms, onions & mozza, topped with hollandaise & tomatoes.', 1599, 940, 1000, true, false, 3),
  ('stacked-omelettes', 'Great Canadian', 'Bacon, mushrooms & cheddar.', 1499, 1120, 1180, false, false, 4),
  ('stacked-omelettes', 'Homestyle', 'Bacon, ham, sausage, peppers, onions & cheddar.', 1599, 1150, 1210, false, false, 5),
  ('stacked-omelettes', 'Meatlover''s', 'Bacon, ham, sausage & cheddar.', 1499, 1010, 1070, false, false, 6),
  ('stacked-omelettes', 'Spinach', 'Spinach, tomatoes, mushrooms, peppers, onions & feta.', 1599, 880, 940, true, false, 7),
  ('stacked-omelettes', 'Build Your Own', '3 eggs with your choice of 4 toppings: peppers, onions, tomatoes, mushrooms, jalapenos, spinach, smashed avocado, pico salsa, bacon, ham, sausage, cheddar, mozza or feta.', 1599, 680, 1200, true, false, 8),
  -- Stacked Hashes
  ('stacked-hashes', 'Bacon Cheeseburger Hash', 'Ground beef, bacon, cheddar, sauteed onions & chipotle mayo.', 1899, 2190, 2250, false, false, 1),
  ('stacked-hashes', 'Stacked Hash', 'Shaved corned beef, sauteed peppers & onions, mozza & hollandaise.', 1799, 1510, 1570, false, false, 2),
  ('stacked-hashes', 'Cowboy Hash', 'Bacon, ham, sausage, sauteed peppers & onions, cheddar & BBQ sauce.', 1799, 1590, 1650, false, false, 3),
  ('stacked-hashes', 'Canadian Hash', 'Maple bacon, peameal, sauteed mushrooms & cheddar.', 1799, 1820, 1880, false, false, 4),
  ('stacked-hashes', 'Benedict Hash', 'Peameal, cheddar & hollandaise.', 1799, 1710, 1770, false, false, 5),
  ('stacked-hashes', 'Veggie Hash', 'Sauteed mushrooms, tomatoes, peppers, onions & spinach, smashed avocado & pico salsa.', 1699, 1190, 1250, true, false, 6),
  ('stacked-hashes', 'Mexican Hash', 'Sausage, sauteed peppers & onions, mozza, buffalo sauce, smashed avocado & pico salsa.', 1799, 1560, 1620, false, false, 7),
  ('stacked-hashes', 'Hot Honey Chicken Hash', 'Crispy chicken tenders tossed in hot honey, black bean, corn & pico salsa, cheddar & buttermilk ranch.', 1999, 2030, 2090, false, false, 8),
  ('stacked-hashes', 'Southwest Steak Hash', 'Sliced seasoned steak, mozza, sauteed peppers & mushrooms, chipotle mayo, black bean, corn & pico salsa & smashed avocado.', 2499, 2200, 2260, false, false, 9),
  -- Signature French Toast
  ('signature-french-toast', 'French Toast', 'Our classic homestyle brioche French toast.', 1099, 760, 760, true, false, 1),
  ('signature-french-toast', 'Gluten-Friendly French Toast', 'Gluten-friendly French toast.', 1499, 1030, 1030, true, true, 2),
  ('signature-french-toast', 'Banana with Nutella', 'Topped with fresh bananas and sweet NUTELLA.', 1499, 1010, 1010, true, false, 3),
  ('signature-french-toast', 'Strawberry Banana', 'Topped with sweet strawberries and sliced bananas.', 1499, 880, 880, true, false, 4),
  ('signature-french-toast', 'NY Strawberry Cheesecake', 'Topped with strawberry jam, cream cheese icing, Biscoff cookie crumble & fresh strawberries.', 1599, 1260, 1260, true, false, 5),
  ('signature-french-toast', 'Banana Bread', 'Banana bread topped with bananas & cream cheese icing.', 1799, 1810, 1810, true, false, 6),
  ('signature-french-toast', 'Berries & Cream', 'Topped with strawberry & blueberry jam, cream cheese icing, fresh strawberries & blueberries.', 1599, 1210, 1210, true, false, 7),
  ('signature-french-toast', 'Strawberry Banana Cream with Nutella', 'Topped with cream cheese icing, NUTELLA, bananas & fresh strawberries.', 1699, 1260, 1260, true, false, 8),
  -- Signature Waffles
  ('signature-waffles', 'Waffle', 'Our classic golden Belgian waffle.', 1099, 420, 420, true, false, 1),
  ('signature-waffles', 'Gluten-Friendly Waffle', 'Our signature gluten-friendly Belgian waffle.', 1399, 560, 560, true, true, 2),
  ('signature-waffles', 'Cookies & Cream', 'Filled & topped with crushed cookie pieces & vanilla icing.', 1499, 700, 700, true, false, 3),
  ('signature-waffles', 'Hot Honey Chicken & Waffle', 'Cheddar infused waffle, crispy chicken tenders tossed in hot honey, topped with gar-parm drizzle & green onions. No icing sugar or whip.', 1799, 1180, 1180, false, false, 4),
  ('signature-waffles', 'Strawberries & Cream with Nutella', 'Topped with cream cheese icing, NUTELLA & fresh strawberries.', 1599, 780, 780, true, false, 5),
  ('signature-waffles', 'Banana Berry Cheesecake', 'Topped with blueberry jam, cream cheese icing, Biscoff cookie crumble, banana, fresh strawberries & blueberries.', 1799, 1000, 1000, true, false, 6),
  ('signature-waffles', 'Traditional Chicken & Waffle', 'Fried chicken with real Canadian maple syrup (no whip).', 1999, 1240, 1240, false, false, 7),
  -- Crepes
  ('crepes', 'Spinach Florentine Crepes', '2 crepes stuffed with eggs, spinach, mushrooms, onions & mozza, topped with hollandaise & pico salsa. No icing sugar or whip.', 1599, 1050, 1050, true, false, 1),
  ('crepes', 'Banana Berry Crepes', '2 crepes stuffed with NUTELLA & bananas, topped with fresh strawberries & chocolate drizzle.', 1499, 1030, 1030, true, false, 2),
  ('crepes', 'Strawberry Vanilla Crepes', '2 crepes stuffed with strawberry jam & bananas, topped with vanilla icing & fresh strawberries.', 1499, 1150, 1150, true, false, 3),
  -- Avocado Toasts
  ('avocado-toasts', 'Avocado Toast', '2 pieces of rye toast topped with smashed avocado, pico salsa & 2 medium poached eggs.', 1399, 680, 890, true, false, 1),
  ('avocado-toasts', 'G.B.C. Avocado Toast', '2 pieces of rye toast topped with smashed avocado, pico salsa, cheddar, bacon & 2 medium poached eggs.', 1699, 1130, 1340, false, false, 2),
  ('avocado-toasts', 'Corn & Black Bean Avocado Toast', '2 pieces of rye toast topped with smashed avocado, black bean, corn & pico salsa, balsamic & 2 medium poached eggs.', 1499, 780, 990, true, false, 3),
  -- Starting Light
  ('starting-light', 'Healthy Start', '2 poached eggs, fresh fruit & rye toast.', 1299, 660, 660, true, false, 1),
  ('starting-light', 'Veggie Scrambler', '2 eggs scrambled with onions & peppers, topped with smashed avocado & pico salsa. Served with homefries or fresh fruit & toast.', 1499, 610, 880, true, false, 2),
  ('starting-light', 'Healthy Choice', '4 egg white omelette with chicken, smashed avocado & pico salsa served with turkey bacon & fresh fruit.', 1799, 640, 640, false, false, 3),
  ('starting-light', 'Yogurt Parfait', 'Vanilla yogurt, maple syrup, granola, banana & mixed berries. Served with toast.', 1399, 660, 720, true, false, 4),
  -- Lunch
  ('lunch', 'Stacked Club', 'Triple decker with chicken, shaved ham, bacon, lettuce, tomatoes, cheddar & mayo.', 1899, 1110, 1490, false, false, 1),
  ('lunch', 'The C-BELT', 'Triple decker with cheddar, bacon, eggs, lettuce, tomatoes & mayo.', 1599, 850, 1230, false, false, 2),
  ('lunch', 'Avocado Brunch Sandwich', 'Eggs, smashed avocado, mozza, lettuce, tomatoes & chipotle mayo on a bun.', 1499, 1080, 1400, true, false, 3),
  ('lunch', 'Ultimate P.E.C.', 'Cheddar, mozza, fried eggs, peameal, tomatoes & smashed avocado grilled on rye.', 1799, 880, 1200, false, false, 4),
  ('lunch', 'Veggie Grilled Cheese', 'Cheddar, mozza, sauteed peppers & onions, jalapenos, tomatoes & chipotle mayo.', 1299, 1170, 1550, true, false, 5),
  ('lunch', 'Original Reuben', 'Smoked corned beef, mozza, sauerkraut & mustard grilled on rye.', 1599, 880, 1200, false, false, 6),
  ('lunch', 'Shaved Ham & Egg Melt', 'Shaved ham smothered with mozza, cheddar & eggs grilled on rye.', 1499, 690, 1010, false, false, 7),
  ('lunch', 'Toasted Western', 'Eggs mixed with ham & onions.', 1299, 420, 800, false, false, 8),
  ('lunch', 'B.L.T. Sandwich', 'Bacon, lettuce, tomatoes & mayo.', 1299, 700, 1080, false, false, 9),
  ('lunch', 'Chicken Fingers', 'Seasoned chicken tenders served with fries.', 1699, 1010, 1600, false, false, 10),
  ('lunch', 'Get Them Sauced & Tossed', 'Your choice of BBQ, buffalo or hot honey served with buttermilk ranch to dip.', 100, 220, 270, false, false, 11),
  ('lunch', 'Hot Chicken Sandwich', 'Fried chicken tossed in buffalo sauce, with lettuce, tomatoes, onions & pickles, topped with buttermilk ranch on a bun.', 1699, 840, 1160, false, false, 12),
  ('lunch', 'Toasted Denver', 'Eggs mixed with ham, onions, tomatoes & peppers, topped with cheddar & chipotle mayo.', 1499, 750, 1130, false, false, 13),
  ('lunch', 'Southwest Chicken Sandwich', 'Grilled chicken, cheddar, lettuce, tomatoes, smashed avocado & chipotle mayo on a bun.', 1699, 1140, 1460, false, false, 14),
  ('lunch', 'Buffalo Chicken & Bacon Poutine', 'Crispy chicken tenders, bacon, cheddar, gravy, caesar & buffalo sauce topped with diced tomatoes.', 1699, 1600, 1600, false, false, 15),
  ('lunch', 'Grilled Chicken Caesar Salad', 'Romaine, bacon & parmesan tossed in caesar dressing, topped with croutons & grilled chicken.', 1699, 1240, 1240, false, false, 16),
  ('lunch', 'Chicken Avocado Chopped Salad', 'Romaine, cheddar & bacon tossed in buttermilk ranch. Topped with black beans, corn, pico salsa, smashed avocado & choice of crispy or grilled chicken.', 1899, 940, 950, false, false, 17),
  -- Burgers & Wraps
  ('burgers-wraps', 'Country Burger', 'Comes plain, feel free to top it any way you would like.', 1499, 790, 1110, false, false, 1),
  ('burgers-wraps', 'Banquet Burger', 'Topped with bacon & cheddar.', 1699, 1150, 1470, false, false, 2),
  ('burgers-wraps', 'Stacked Burger', 'Fried chicken tossed in buffalo sauce on a cheddar & bacon-topped beef patty.', 1999, 1470, 1790, false, false, 3),
  ('burgers-wraps', 'Avocado Breakfast Burger', 'Over medium egg & smashed avocado on a cheddar & bacon-topped beef patty.', 1899, 1300, 1620, false, false, 4),
  ('burgers-wraps', 'Chipotle Chicken & Guac Wrap', 'Grilled chicken, bacon, cheddar, smashed avocado, romaine & pico salsa, tossed in chipotle mayo.', 1799, 1380, 1700, false, false, 5),
  ('burgers-wraps', 'Buffalo Chicken & Bacon Ranch Wrap', 'Crispy chicken tenders, bacon, cheddar, romaine & tomatoes, tossed in buffalo ranch.', 1699, 1230, 1660, false, false, 6),
  ('burgers-wraps', 'Crispy Chicken Caesar Wrap', 'Crispy chicken tenders, bacon, romaine & parmesan, tossed in caesar dressing.', 1699, 1340, 1660, false, false, 7),
  -- Hot Drinks
  ('hot-drinks', 'Coffee / Tea', 'Freshly brewed premium coffee or selected hot tea.', 299, 0, 0, true, true, 1),
  ('hot-drinks', 'Espresso', 'A rich, intense single shot of house espresso.', 299, 0, 0, true, true, 2),
  ('hot-drinks', 'Hot Chocolate', 'Rich chocolate syrup and steamed milk topped with whip & chocolate drizzle.', 299, 170, 170, true, false, 3),
  ('hot-drinks', 'Specialty Tea', 'Earl Grey, Green, Apple Cinnamon, Chamomile, Decaf, or Peppermint.', 319, 0, 0, true, true, 4),
  ('hot-drinks', 'Cappuccino', 'Espresso with thick, frothy steamed milk. Sweetened or unsweetened.', 399, 70, 80, true, true, 5),
  ('hot-drinks', 'Cafe Mocha', 'Hot chocolate & espresso, topped with whip & chocolate drizzle.', 399, 170, 170, true, false, 6),
  -- Iced or Hot Lattes
  ('iced-hot-lattes', 'Latte', 'Rich espresso with steamed milk. Sweetened or unsweetened.', 499, 100, 130, true, true, 1),
  ('iced-hot-lattes', 'Caramel Macchiato', 'Steamed milk with vanilla-flavored syrup, marked with espresso and caramel drizzle.', 549, 250, 260, true, false, 2),
  ('iced-hot-lattes', 'French Vanilla Latte', 'Espresso and steamed milk with sweet French vanilla syrup and whip.', 549, 240, 260, true, false, 3),
  ('iced-hot-lattes', 'Dirty Chai Latte', 'Espresso-based, topped with whip & cinnamon sprinkle.', 549, 240, 260, true, false, 4),
  ('iced-hot-lattes', 'Vanilla Cupcake Latte', 'Rich espresso and steamed milk flavored with vanilla cupcake syrup, topped with whip and rainbow sprinkles.', 599, 290, 300, true, false, 5),
  ('iced-hot-lattes', 'Vanilla Cookie Butter Crunch Latte', 'Rich espresso, steamed milk, cookie butter syrup, topped with whip & Biscoff cookie crumble.', 599, 280, 300, true, false, 6),
  ('iced-hot-lattes', 'Caramel Tiramisu Latte', 'Rich espresso, sweet tiramisu syrup, topped with whip, caramel drizzle & cinnamon sprinkle.', 599, 260, 270, true, false, 7),
  -- Cold Drinks & Smoothies
  ('cold-drinks-smoothies', 'Morning Matcha Smoothie', 'Spinach, banana, matcha, flax, vanilla, apple & oat milk.', 699, 280, 280, true, true, 1),
  ('cold-drinks-smoothies', 'Tropical Sunrise Smoothie', 'Mango, pineapple, passion fruit, chia seeds, apple, oat & coconut milk.', 599, 190, 190, true, true, 2),
  ('cold-drinks-smoothies', 'Rise & Berry Smoothie', 'Raspberry, strawberry, blueberry, blackberry, banana & apple.', 599, 170, 170, true, true, 3),
  ('cold-drinks-smoothies', 'Wake Up Smoothie', 'Banana, cocoa, coffee & oat milk.', 699, 180, 180, true, true, 4),
  ('cold-drinks-smoothies', 'Lemonade', 'Orange Citrus, Watermelon Splash, or Wild Grape.', 499, 140, 170, true, true, 5),
  ('cold-drinks-smoothies', 'Soft Drinks', 'Pepsi, Diet Pepsi, 7UP, Ginger Ale, or Iced Tea.', 249, 0, 150, true, true, 6),
  ('cold-drinks-smoothies', 'Juice', 'Apple, Orange, Cranberry, Grapefruit, or Lemonade.', 399, 140, 160, true, true, 7),
  ('cold-drinks-smoothies', 'Milk', 'White or Chocolate.', 399, 180, 240, true, true, 8),
  -- Sides
  ('sides', 'Bacon', 'Smoked crispy pork bacon strips.', 399, 380, 380, false, true, 1),
  ('sides', 'Ham', 'Slices of premium griddled ham.', 399, 110, 110, false, true, 2),
  ('sides', 'Sausage', 'Juicy breakfast sausage links.', 399, 460, 460, false, true, 3),
  ('sides', 'Peameal', 'Slices of traditional Canadian peameal bacon.', 499, 230, 230, false, true, 4),
  ('sides', 'Turkey Bacon', 'Flavorful and lean griddled turkey bacon.', 499, 180, 180, false, true, 5),
  ('sides', 'Fresh Homemade Soup', 'A warming bowl of our house soup of the day.', 499, 110, 250, true, true, 6),
  ('sides', 'Extra Egg', 'Add an extra egg prepared any style.', 199, 70, 70, true, true, 7),
  ('sides', 'Fresh Fruit', 'Bowl of fresh, seasonal sliced fruit.', 599, 220, 220, true, true, 8),
  ('sides', 'Homefries', 'Our signature crispy homestyle seasoned home fries.', 499, 430, 430, true, true, 9),
  ('sides', 'French Fries', 'Classic golden-fried potato french fries.', 499, 390, 390, true, true, 10),
  ('sides', 'Gravy', 'A side of rich and warm house gravy.', 199, 50, 50, true, true, 11),
  ('sides', 'Hollandaise', 'Rich, creamy hollandaise sauce made fresh daily.', 399, 160, 160, true, true, 12),
  ('sides', 'Toast N'' Jam', 'Two slices of toasted bread with a side of premium jam.', 299, 200, 260, true, false, 13),
  ('sides', 'Real Canadian Maple Syrup', 'Side of 100% pure warm amber Canadian maple syrup.', 199, 90, 90, true, true, 14),
  ('sides', 'Single Pancake', 'Add a single fluffy buttermilk pancake to your order.', 399, 260, 260, true, false, 15),
  ('sides', 'Single French Toast', 'Add a single golden slice of French toast.', 399, 360, 360, true, false, 16),
  ('sides', 'Vanilla Yogurt', 'A side portion of sweet, creamy vanilla yogurt.', 349, 100, 100, true, true, 17),
  ('sides', 'Dipping Sauces', 'Choose from our house dipping sauces.', 49, 60, 240, true, true, 18),
  -- Breakfast Upgrades
  ('breakfast-upgrades', 'Onions in Your Homefries', 'Upgrade your homefries with seasoned sauteed onions.', 129, 90, 90, true, true, 1),
  ('breakfast-upgrades', 'Crisp Up Your Homefries', 'Fried homefries tossed with parmesan & topped with green onions.', 169, 190, 190, true, true, 2),
  ('breakfast-upgrades', 'Spice Up Your Homefries', 'Topped with sauteed onions, peppers & jalapenos.', 199, 100, 100, true, true, 3),
  ('breakfast-upgrades', 'Holly Up Your Homefries', 'Topped with hollandaise & cheddar.', 299, 170, 170, true, true, 4),
  ('breakfast-upgrades', 'Homefries Out, Fruit In', 'Sub homefries for a large fresh cut fruit bowl.', 299, 220, 220, true, true, 5),
  -- Lunch Upgrades
  ('lunch-upgrades', 'Sub Classic Poutine', 'Upgrade with melting mozza, cheddar & rich gravy.', 299, 350, 350, true, true, 1),
  ('lunch-upgrades', 'Sub Caesar Salad', 'Upgrade your side to a crisp, fresh side Caesar salad.', 399, 300, 300, true, true, 2),
  ('lunch-upgrades', 'Sub Buffalo Chicken & Bacon Poutine', 'Upgrade side to chicken tenders, bacon, cheddar, gravy, caesar & buffalo sauce.', 599, 800, 800, false, true, 3)
) as v(category_slug, name, description, price_cents, calorie_min, calorie_max, is_vegetarian, is_gluten_friendly, sort_order)
  on v.category_slug = mc.slug
where mc.location_id = (select id from locations where slug = 'restaurent-ancaster');

-- Removable-ingredient chips, curated for composite plates where "remove an
-- ingredient" is meaningful (skipped for drinks/sides/upgrades, which are
-- already single-component).
insert into menu_item_ingredients (menu_item_id, label, sort_order)
select mi.id, v.label, v.sort_order
from menu_items mi
join menu_categories mc on mc.id = mi.category_id
join (values
  ('breakfast', 'Express', 'Bacon, ham or sausage', 1), ('breakfast', 'Express', 'Homefries', 2), ('breakfast', 'Express', 'Toast', 3),
  ('breakfast', 'Express No Meat', 'Homefries', 1), ('breakfast', 'Express No Meat', 'Sliced tomatoes', 2), ('breakfast', 'Express No Meat', 'Toast', 3),
  ('breakfast', 'Jumbo Express', 'Bacon, ham or sausage', 1), ('breakfast', 'Jumbo Express', 'Homefries', 2), ('breakfast', 'Jumbo Express', 'Toast', 3),
  ('breakfast', 'The Meatlover''s', 'Bacon', 1), ('breakfast', 'The Meatlover''s', 'Ham', 2), ('breakfast', 'The Meatlover''s', 'Sausage', 3), ('breakfast', 'The Meatlover''s', 'Homefries', 4), ('breakfast', 'The Meatlover''s', 'Toast', 5),
  ('breakfast', 'Steak N'' Eggs', 'Tomato garnish', 1), ('breakfast', 'Steak N'' Eggs', 'Homefries', 2), ('breakfast', 'Steak N'' Eggs', 'Toast', 3),
  ('breakfast', 'Breakfast Wrap', 'Homefries', 1),
  ('breakfast', 'Junior Stack', 'Bacon', 1), ('breakfast', 'Junior Stack', 'Sausage', 2), ('breakfast', 'Junior Stack', 'Pancake', 3), ('breakfast', 'Junior Stack', 'Homefries', 4), ('breakfast', 'Junior Stack', 'Toast', 5),
  ('breakfast', 'Pancake Stack', 'Bacon', 1), ('breakfast', 'Pancake Stack', 'Sausage', 2), ('breakfast', 'Pancake Stack', 'Pancakes', 3), ('breakfast', 'Pancake Stack', 'Homefries', 4),
  ('breakfast', 'Pancake Stack No Meat', 'Pancakes', 1), ('breakfast', 'Pancake Stack No Meat', 'Homefries', 2),
  ('breakfast', 'French Toast Stack', 'Bacon', 1), ('breakfast', 'French Toast Stack', 'Sausage', 2), ('breakfast', 'French Toast Stack', 'French toast', 3), ('breakfast', 'French Toast Stack', 'Homefries', 4),
  ('breakfast', 'Waffle Stack', 'Bacon', 1), ('breakfast', 'Waffle Stack', 'Sausage', 2), ('breakfast', 'Waffle Stack', 'Waffles', 3), ('breakfast', 'Waffle Stack', 'Homefries', 4),
  ('breakfast', 'Crepe Stack', 'Bacon', 1), ('breakfast', 'Crepe Stack', 'Sausages', 2), ('breakfast', 'Crepe Stack', 'Homefries', 3),
  ('eggs-benedicts', 'Bacon Benedict', 'Bacon', 1), ('eggs-benedicts', 'Bacon Benedict', 'Hollandaise', 2),
  ('eggs-benedicts', 'Turkey Bacon Benedict', 'Turkey bacon', 1), ('eggs-benedicts', 'Turkey Bacon Benedict', 'Hollandaise', 2),
  ('eggs-benedicts', 'Ham Benedict', 'Ham', 1), ('eggs-benedicts', 'Ham Benedict', 'Hollandaise', 2),
  ('eggs-benedicts', 'Hot Honey Chicken Benedict', 'Hollandaise', 1),
  ('eggs-benedicts', 'Peameal Benedict', 'Hollandaise', 1),
  ('eggs-benedicts', 'Steak Benedict', 'Peppers & mushrooms', 1), ('eggs-benedicts', 'Steak Benedict', 'Hollandaise', 2), ('eggs-benedicts', 'Steak Benedict', 'BBQ sauce', 3),
  ('stacked-omelettes', 'Deluxe Western', 'Homefries', 1), ('stacked-omelettes', 'Deluxe Western', 'Toast', 2),
  ('stacked-omelettes', 'Mexican', 'Homefries', 1), ('stacked-omelettes', 'Mexican', 'Toast', 2),
  ('stacked-omelettes', 'Spinach Florentine', 'Homefries', 1), ('stacked-omelettes', 'Spinach Florentine', 'Toast', 2),
  ('stacked-omelettes', 'Great Canadian', 'Homefries', 1), ('stacked-omelettes', 'Great Canadian', 'Toast', 2),
  ('stacked-omelettes', 'Homestyle', 'Homefries', 1), ('stacked-omelettes', 'Homestyle', 'Toast', 2),
  ('stacked-omelettes', 'Meatlover''s', 'Homefries', 1), ('stacked-omelettes', 'Meatlover''s', 'Toast', 2),
  ('stacked-omelettes', 'Spinach', 'Homefries', 1), ('stacked-omelettes', 'Spinach', 'Toast', 2),
  ('stacked-omelettes', 'Build Your Own', 'Homefries', 1), ('stacked-omelettes', 'Build Your Own', 'Toast', 2),
  ('stacked-hashes', 'Bacon Cheeseburger Hash', '2 eggs', 1), ('stacked-hashes', 'Bacon Cheeseburger Hash', 'Toast', 2),
  ('stacked-hashes', 'Stacked Hash', '2 eggs', 1), ('stacked-hashes', 'Stacked Hash', 'Toast', 2),
  ('stacked-hashes', 'Cowboy Hash', '2 eggs', 1), ('stacked-hashes', 'Cowboy Hash', 'Toast', 2),
  ('stacked-hashes', 'Canadian Hash', '2 eggs', 1), ('stacked-hashes', 'Canadian Hash', 'Toast', 2),
  ('stacked-hashes', 'Benedict Hash', '2 eggs', 1), ('stacked-hashes', 'Benedict Hash', 'Toast', 2),
  ('stacked-hashes', 'Veggie Hash', '2 eggs', 1), ('stacked-hashes', 'Veggie Hash', 'Toast', 2),
  ('stacked-hashes', 'Mexican Hash', '2 eggs', 1), ('stacked-hashes', 'Mexican Hash', 'Toast', 2),
  ('stacked-hashes', 'Hot Honey Chicken Hash', '2 eggs', 1), ('stacked-hashes', 'Hot Honey Chicken Hash', 'Toast', 2),
  ('stacked-hashes', 'Southwest Steak Hash', '2 eggs', 1), ('stacked-hashes', 'Southwest Steak Hash', 'Toast', 2),
  ('burgers-wraps', 'Country Burger', 'Lettuce', 1), ('burgers-wraps', 'Country Burger', 'Tomatoes', 2), ('burgers-wraps', 'Country Burger', 'Red onions', 3), ('burgers-wraps', 'Country Burger', 'Pickles', 4),
  ('burgers-wraps', 'Banquet Burger', 'Lettuce', 1), ('burgers-wraps', 'Banquet Burger', 'Tomatoes', 2), ('burgers-wraps', 'Banquet Burger', 'Red onions', 3), ('burgers-wraps', 'Banquet Burger', 'Pickles', 4),
  ('burgers-wraps', 'Stacked Burger', 'Lettuce', 1), ('burgers-wraps', 'Stacked Burger', 'Tomatoes', 2), ('burgers-wraps', 'Stacked Burger', 'Red onions', 3), ('burgers-wraps', 'Stacked Burger', 'Pickles', 4),
  ('burgers-wraps', 'Avocado Breakfast Burger', 'Lettuce', 1), ('burgers-wraps', 'Avocado Breakfast Burger', 'Tomatoes', 2), ('burgers-wraps', 'Avocado Breakfast Burger', 'Red onions', 3), ('burgers-wraps', 'Avocado Breakfast Burger', 'Pickles', 4)
) as v(category_slug, item_name, label, sort_order)
  on v.category_slug = mc.slug and v.item_name = mi.name
where mc.location_id = (select id from locations where slug = 'restaurent-ancaster');
