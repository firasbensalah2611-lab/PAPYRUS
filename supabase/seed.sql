-- LOCAL DEVELOPMENT AND TESTS ONLY. `supabase db push` never runs this file, so none of it reaches the live site.
insert into public.universities (id, name_fr, name_ar, name_en) values ('10000000-0000-4000-8000-000000000001','Faculté de test','كلية تجريبية','Test Faculty');
insert into public.academic_years (id, university_id, number, name_fr, name_ar, name_en)
select ('20000000-0000-4000-8000-00000000000' || n)::uuid, '10000000-0000-4000-8000-000000000001', n, n || case n when 1 then 're' else 'e' end || ' année', 'السنة ' || n, 'Year ' || n from generate_series(1,5) n;
insert into public.subjects (id, year_id, name_fr, name_ar, name_en, icon, sort) values
 ('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002','Anatomie','التشريح','Anatomy','bone',1),
 ('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','Physiologie','علم وظائف الأعضاء','Physiology','heart',2),
 ('30000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000001','Biochimie','الكيمياء الحيوية','Biochemistry','flask',1),
 ('30000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000001','Histologie','علم الأنسجة','Histology','microscope',2);
insert into public.products (id, department, slug, sku, barcode, name_fr, name_ar, name_en, desc_fr, category_id, subject_id, price_m, is_package, package_tier, featured) values
 ('40000000-0000-4000-8000-000000000001','general','cahier-a5','TEST-CAH','6190000000011','Cahier A5 (test)','كراس A5 (تجربة)','A5 notebook (test)','Produit de test.',(select id from public.categories where slug='cahiers'),null,4500,false,null,true),
 ('40000000-0000-4000-8000-000000000002','general','stylo-bleu','TEST-STY','6190000000028','Stylo bleu (test)','قلم أزرق (تجربة)','Blue pen (test)','Produit de test.',(select id from public.categories where slug='stylos'),null,1200,false,null,true),
 ('40000000-0000-4000-8000-000000000003','general','calculatrice','TEST-CAL',null,'Calculatrice (test)','آلة حاسبة (تجربة)','Calculator (test)','Produit de test.',(select id from public.categories where slug='calculatrices'),null,38000,false,null,true),
 ('40000000-0000-4000-8000-000000000004','general','cle-usb-32','TEST-USB',null,'Clé USB 32 Go (test)','مفتاح USB (تجربة)','32 GB USB drive (test)','Produit de test.',(select id from public.categories where slug='cles-usb'),null,24500,false,null,true),
 ('40000000-0000-4000-8000-000000000011','academic','anatomie-notes','TEST-ANA',null,'Notes d''anatomie (test)','ملخص التشريح (تجربة)','Anatomy notes (test)','Produit de test.',(select id from public.categories where slug='notes-de-cours'),'30000000-0000-4000-8000-000000000001',9000,false,null,true),
 ('40000000-0000-4000-8000-000000000012','academic','anatomie-examens','TEST-ANX',null,'Anciens examens d''anatomie (test)','امتحانات التشريح (تجربة)','Anatomy past exams (test)','Produit de test.',(select id from public.categories where slug='anciens-examens'),'30000000-0000-4000-8000-000000000001',6000,false,null,true),
 ('40000000-0000-4000-8000-000000000013','academic','physiologie-exercices','TEST-PHY',null,'Exercices de physiologie (test)','تمارين (تجربة)','Physiology exercises (test)','Produit de test.',(select id from public.categories where slug='exercices'),'30000000-0000-4000-8000-000000000002',7500,false,null,false),
 ('40000000-0000-4000-8000-000000000020','academic','pack-anatomie','TEST-PCK',null,'Pack examen anatomie (test)','حزمة امتحان التشريح (تجربة)','Anatomy exam pack (test)','Produit de test.',(select id from public.categories where slug='preparation-examens'),'30000000-0000-4000-8000-000000000001',13000,true,'exam',true);
insert into public.package_items values ('40000000-0000-4000-8000-000000000020','40000000-0000-4000-8000-000000000011',1),('40000000-0000-4000-8000-000000000020','40000000-0000-4000-8000-000000000012',1);
insert into public.product_costs (product_id, cost_m) select id, price_m / 2 from public.products where not is_package;
insert into public.inventory (product_id, shop_id, on_hand) select p.id, s.id, case when p.slug = 'calculatrice' and s.sort = 2 then 0 else 20 end from public.products p cross join public.shops s where not p.is_package;
insert into public.print_rates (format, color, min_pages, per_page_m) values ('a4','bw',1,100),('a4','bw',500,70),('a4','color',1,400),('a3','bw',1,200);
update public.print_options set per_sheet_m = 0, per_copy_m = 3000 where code = 'spiral';
