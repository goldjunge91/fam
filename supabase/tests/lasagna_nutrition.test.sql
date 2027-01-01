-- Nährwerte des Lasagne-Pilots bleiben an den vorhandenen Produkt-IDs.
begin;
select plan(10);

select is(
  (select jsonb_build_array(id::text, kcal_per_100, protein_g_per_100, carbs_g_per_100,
    fat_g_per_100, fiber_g_per_100, sugar_g_per_100, salt_g_per_100)
   from public.products where barcode = '8005110060007'),
  '["ec322111-e45b-4760-9248-2fa5489acc0d",22,1.1,3.6,0.5,1.5,2.9,0.01]'::jsonb,
  'Mutti-Werte ergänzen die feste Produkt-ID'
);
select is(
  (select jsonb_build_array(id::text, kcal_per_100, protein_g_per_100, carbs_g_per_100,
    fat_g_per_100, fiber_g_per_100, sugar_g_per_100, salt_g_per_100)
   from public.products where barcode = '4012414037134'),
  '["8f4ce863-6d58-4615-b355-8ee606bed74c",23,3.15,0.31,0.64,1.6,0.31,0.01]'::jsonb,
  'BLS-Basilikumwerte werden eingetragen'
);
select is(
  (select jsonb_build_array(id::text, kcal_per_100, protein_g_per_100, carbs_g_per_100,
    fat_g_per_100, fiber_g_per_100, sugar_g_per_100, salt_g_per_100)
   from public.products where barcode = '4388844250628'),
  '["554d66a6-15e9-40c7-868f-6287a240a100",22,1.3,3,0.29,1.1,2,0]'::jsonb,
  'BLS-Zucchiniwerte werden eingetragen'
);
select is(
  (select jsonb_build_array(id::text, kcal_per_100, protein_g_per_100, carbs_g_per_100,
    fat_g_per_100, fiber_g_per_100, sugar_g_per_100, salt_g_per_100)
   from public.products where barcode = '4337256239639'),
  '["24eef50d-7701-4332-a3a6-207c69e3ef0a",19,0.57,3.02,0.18,1.4,2.69,0.01]'::jsonb,
  'BLS-Auberginenwerte werden eingetragen'
);
select is(
  (select jsonb_build_array(id::text, kcal_per_100, protein_g_per_100, carbs_g_per_100,
    fat_g_per_100, fiber_g_per_100, sugar_g_per_100, salt_g_per_100)
   from public.products where barcode = '4000007080650'),
  '["1e85a07a-1e66-4726-b906-3bdf00c4cc84",29,2.6,2.3,0.5,2.4,0.32,0.17]'::jsonb,
  'EAN-genaue Babyspinatwerte werden eingetragen'
);
select is(
  (select jsonb_build_array(id::text, kcal_per_100, protein_g_per_100, carbs_g_per_100,
    fat_g_per_100, fiber_g_per_100, sugar_g_per_100, salt_g_per_100)
   from public.products where barcode = '4388840221288'),
  '["68557780-50b7-4ecb-8f13-b600603e4a92",304,10.92,46.07,2.77,25.5,0.67,0.03]'::jsonb,
  'BLS-Pfefferwerte werden eingetragen'
);
select is(
  (select jsonb_build_array(id::text, kcal_per_100, protein_g_per_100, carbs_g_per_100,
    fat_g_per_100, fiber_g_per_100, sugar_g_per_100, salt_g_per_100)
   from public.products where barcode = '4063367315565'),
  '["d6725c44-c3c9-4c43-9241-3b7716d15370",348,12,71,1.1,3,3.5,0]'::jsonb,
  'Lasagneplatten speichern berechnete 348 kcal statt widersprüchlicher 384 kcal'
);
select is(
  (select jsonb_build_array(id::text, kcal_per_100, protein_g_per_100, carbs_g_per_100,
    fat_g_per_100, fiber_g_per_100, sugar_g_per_100, salt_g_per_100)
   from public.products where barcode = '4311501747605'),
  '["3982ad1d-0091-4cbd-825b-ed3991bd912b",181,9.2,4.5,14,0,4.5,0.3]'::jsonb,
  'Ricotta folgt den Herstellerdaten einschließlich Ballaststoffen'
);
select is(
  (select jsonb_build_array(id::text, kcal_per_100, protein_g_per_100, carbs_g_per_100,
    fat_g_per_100, fiber_g_per_100, sugar_g_per_100, salt_g_per_100)
   from public.products where barcode = '4311596469864'),
  '["49dc4b9e-dc0d-44ba-a432-5ab8dbf57b8b",337,25.5,2.5,25,0.2,0.7,1.1]'::jsonb,
  'Mozzarellawerte enthalten belegte Ballaststoffe'
);
select is(
  (select jsonb_build_array(id::text, kcal_per_100, protein_g_per_100, carbs_g_per_100,
    fat_g_per_100, fiber_g_per_100, sugar_g_per_100, salt_g_per_100)
   from public.products where barcode = '4000915107807'),
  '["94100c37-637f-46c7-99d0-9103295f8f9c",402,32,0,30,0,0,1.6]'::jsonb,
  'Parmesanwerte stammen aus Produktdaten und BLS-Ballaststoffen'
);

select * from finish();
rollback;
