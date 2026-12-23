-- Starting configuration. Contains no invented business facts: addresses, phones, hours and prices stay empty until the owner enters them.
insert into public.settings (key, value, is_public) values
 ('business', '{"name":"PAPYRUS","tagline_fr":"Étudier. Imprimer. Récupérer.","tagline_ar":"ادرس. اطبع. استلم.","tagline_en":"Study. Print. Collect.","email":"","phone":"","whatsapp":"","logo":"","facebook":"","instagram":""}', true),
 ('currency', '{"code":"TND","label_fr":"DT","label_ar":"د.ت","label_en":"TND"}', true),
 ('languages', '["fr","ar","en"]', true),
 ('faculty_logo', '{"show":true,"path":"/brand/faculte-medecine-sfax.jpg"}', true),
 ('hero_customer', '{}', true), ('hero_student', '{}', true),
 ('manual_print_price', 'true', true), ('upload_max_mb', '30', true), ('upload_max_files', '5', true),
 ('document_retention_days', '30', true), ('low_stock_default', '5', false),
 ('analytics', '{"plausible_domain":""}', true);

insert into public.shops (code, name_fr, name_ar, name_en, sort) values
 ('faculte-medecine', 'Boutique Faculté de Médecine', 'محل كلية الطب', 'Medical Faculty Shop', 1),
 ('deuxieme-boutique', 'Deuxième boutique', 'المحل الثاني', 'Second Shop', 2);

insert into public.categories (department, slug, name_fr, name_ar, name_en, sort) values
 ('academic','livres','Livres','كتب','Books',1),('academic','cours','Cours de médecine','دروس الطب','Medical courses',2),
 ('academic','notes-de-cours','Notes de cours','ملخصات المحاضرات','Lecture notes',3),('academic','exercices','Exercices','تمارين','Exercises',4),
 ('academic','anciens-examens','Anciens examens','امتحانات سابقة','Past exams',5),('academic','revision','Documents de révision','وثائق المراجعة','Revision documents',6),
 ('academic','resumes','Résumés','تلاخيص','Summaries',7),('academic','travaux-pratiques','Travaux pratiques','أشغال تطبيقية','Practical materials',8),
 ('academic','preparation-examens','Préparation aux examens','التحضير للامتحانات','Exam preparation',9),
 ('general','stylos','Stylos','أقلام','Pens',1),('general','cahiers','Cahiers','كراسات','Notebooks',2),('general','calculatrices','Calculatrices','آلات حاسبة','Calculators',3),
 ('general','classement','Classeurs et chemises','ملفات وحافظات','Folders',4),('general','cles-usb','Clés USB','مفاتيح USB','USB drives',5),
 ('general','telephonie','Accessoires téléphone','لوازم الهاتف','Phone accessories',6),('general','chargeurs','Chargeurs','شواحن','Chargers',7),
 ('general','papeterie','Papeterie','قرطاسية','Stationery',8),('general','bureau','Fournitures de bureau','لوازم المكتب','Office products',9),
 ('general','cadeaux','Cadeaux','هدايا','Gifts',10),('general','electronique','Accessoires électroniques','لوازم إلكترونية','Electronics accessories',11),('general','divers','Divers','متفرقات','Miscellaneous',12);

insert into public.print_services (slug, name_fr, name_ar, name_en, desc_fr, desc_ar, desc_en, icon, mode, featured, sort) values
 ('these','Impression de thèse','طباعة أطروحة','Thesis printing','Impression soignée et reliure pour votre soutenance.','طباعة متقنة وتجليد لمناقشتك.','Careful printing and binding for your defence.','thesis','calc',true,1),
 ('memoire','Impression de mémoire','طباعة مذكرة','Dissertation printing','Mémoires et rapports de fin d''études.','مذكرات وتقارير التخرج.','Dissertations and final-year reports.','thesis','calc',false,2),
 ('reliure-rigide','Reliure rigide','تجليد صلب','Hardcover binding','Couverture cartonnée durable.','غلاف مقوى متين.','A durable hard cover.','book','quote',true,3),
 ('reliure-spirale','Reliure spirale','تجليد حلزوني','Spiral binding','Des documents qui s''ouvrent bien à plat.','وثائق تُفتح بشكل مسطح.','Documents that open flat.','spiral','calc',true,4),
 ('livre','Impression de livre','طباعة كتاب','Book printing','Petites et grandes séries.','كميات صغيرة وكبيرة.','Small and large runs.','book','quote',false,5),
 ('a4','Impression A4','طباعة A4','A4 printing','Le format de tous les jours.','المقاس اليومي.','The everyday format.','doc','calc',false,6),
 ('a3','Impression A3','طباعة A3','A3 printing','Plans, tableaux et schémas.','مخططات وجداول ورسوم.','Plans, tables and diagrams.','doc','calc',false,7),
 ('couleur','Impression couleur','طباعة ملونة','Color printing','Figures, photos et présentations.','صور ورسوم وعروض.','Figures, photos and presentations.','color','calc',false,8),
 ('noir-et-blanc','Impression noir et blanc','طباعة أبيض وأسود','Black-and-white printing','Texte net et économique.','نص واضح واقتصادي.','Crisp, economical text.','doc','calc',false,9),
 ('recto','Impression recto','طباعة على وجه واحد','Single-sided printing','Une page par feuille.','صفحة واحدة في كل ورقة.','One page per sheet.','doc','calc',false,10),
 ('recto-verso','Impression recto verso','طباعة على الوجهين','Double-sided printing','Deux pages par feuille.','صفحتان في كل ورقة.','Two pages per sheet.','doc','calc',false,11),
 ('poster-scientifique','Poster scientifique','ملصق علمي','Scientific posters','Grand format pour congrès et présentations.','مقاس كبير للمؤتمرات والعروض.','Large format for congresses and presentations.','poster','quote',true,12),
 ('flyers','Flyers','مناشير','Flyers','Pour vos événements et vos offres.','لفعالياتك وعروضك.','For your events and offers.','cards','quote',false,13),
 ('brochures','Brochures','كتيبات','Brochures','Pliées ou agrafées.','مطوية أو مدبسة.','Folded or stapled.','book','quote',false,14),
 ('cartes-de-visite','Cartes de visite','بطاقات زيارة','Business cards','Pour votre cabinet ou votre entreprise.','لعيادتك أو شركتك.','For your practice or company.','cards','quote',true,15),
 ('photocopie','Photocopie','نسخ','Photocopying','Copies rapides au comptoir.','نسخ سريع في المحل.','Quick copies at the counter.','doc','calc',false,16),
 ('document','Impression de documents','طباعة وثائق','Document printing','Envoyez votre PDF et récupérez-le imprimé.','أرسل ملف PDF واستلمه مطبوعًا.','Send a PDF and collect it printed.','upload','calc',true,17),
 ('sur-mesure','Impression sur mesure','طباعة حسب الطلب','Custom printing','Décrivez votre projet, nous vous faisons un devis.','صف مشروعك ونرسل لك عرض سعر.','Describe your project and we will quote it.','custom','quote',false,18);
insert into public.shop_services select s.id, p.id from public.shops s cross join public.print_services p;

-- A NULL price means "not set yet": the site then offers a quotation instead of showing a wrong price.
insert into public.print_options (grp, code, name_fr, name_ar, name_en, per_sheet_m, per_copy_m, is_default, sort) values
 ('format','a4','A4','A4','A4',0,0,true,1),('format','a3','A3','A3','A3',0,0,false,2),
 ('color','bw','Noir et blanc','أبيض وأسود','Black and white',0,0,true,1),('color','color','Couleur','ألوان','Color',0,0,false,2),
 ('sides','single','Recto','وجه واحد','Single-sided',0,0,true,1),('sides','double','Recto verso','وجهان','Double-sided',0,0,false,2),
 ('paper','standard','Papier standard','ورق عادي','Standard paper',0,0,true,1),('paper','coated','Papier couché','ورق مصقول','Coated paper',null,null,false,2),('paper','card','Papier cartonné','ورق مقوى','Card stock',null,null,false,3),
 ('quality','80g','80 g','80 غ','80 gsm',0,0,true,1),('quality','100g','100 g','100 غ','100 gsm',null,null,false,2),('quality','160g','160 g','160 غ','160 gsm',null,null,false,3),
 ('binding','none','Sans reliure','بدون تجليد','No binding',0,0,true,1),('binding','staple','Agrafé','مدبس','Stapled',null,null,false,2),('binding','spiral','Spirale','حلزوني','Spiral',null,null,false,3),('binding','thermal','Dos collé','تجليد بالغراء','Glued spine',null,null,false,4),('binding','hardcover','Couverture rigide','غلاف صلب','Hardcover',null,null,false,5),
 ('finishing','lamination','Plastification','تغليف بلاستيكي','Lamination',null,null,false,1),('finishing','cover','Couverture transparente','غلاف شفاف','Clear cover',null,null,false,2),('finishing','punch','Perforation','تثقيب','Hole punching',null,null,false,3);

insert into public.notification_templates (event, channel, locale, subject, body) values
 ('order_submitted','email','fr','Commande {{ref}} reçue',E'Bonjour {{name}},\n\nNous avons bien reçu votre commande {{ref}}.\n{{items}}\nTotal : {{total}}\nRetrait : {{shop}}\n\nNous vous écrirons dès qu''elle sera confirmée.\nSuivre ma commande : {{link}}'),
 ('order_confirmed','email','fr','Commande {{ref}} confirmée',E'Bonjour {{name}},\n\nVotre commande {{ref}} est confirmée.\n{{items}}\nTotal : {{total}}, à payer en espèces au retrait.\nRetrait : {{shop}}\n\nSuivre ma commande : {{link}}'),
 ('quotation_ready','email','fr','Votre devis {{ref}} est prêt',E'Bonjour {{name}},\n\nLe devis de votre demande {{ref}} est prêt : {{total}}.\n{{items}}\n{{note}}\n\nAcceptez ou refusez le devis ici : {{link}}'),
 ('production_started','email','fr','Commande {{ref}} en préparation',E'Bonjour {{name}},\n\nNous préparons votre commande {{ref}}.\n\nSuivre ma commande : {{link}}'),
 ('ready_for_pickup','email','fr','Commande {{ref}} prête',E'Bonjour {{name}},\n\nVotre commande {{ref}} est prête.\n{{items}}\nTotal : {{total}}\n\nRetrait : {{shop}}\nAdresse : {{address}}\nHoraires : {{hours}}\n{{pickup}}\n\nLe paiement se fait en espèces au retrait. Donnez votre référence au comptoir.'),
 ('order_cancelled','email','fr','Commande {{ref}} annulée',E'Bonjour {{name}},\n\nVotre commande {{ref}} est annulée.\n{{note}}'),
 ('order_rejected','email','fr','Demande {{ref}} refusée',E'Bonjour {{name}},\n\nNous ne pouvons pas réaliser votre demande {{ref}}.\n{{note}}'),
 ('order_submitted','email','ar','تم استلام طلبك {{ref}}',E'مرحبًا {{name}}،\n\nلقد استلمنا طلبك {{ref}}.\n{{items}}\nالمجموع: {{total}}\nالاستلام من: {{shop}}\n\nسنراسلك فور تأكيده.\nتتبع الطلب: {{link}}'),
 ('order_confirmed','email','ar','تم تأكيد طلبك {{ref}}',E'مرحبًا {{name}}،\n\nتم تأكيد طلبك {{ref}}.\n{{items}}\nالمجموع: {{total}}، يُدفع نقدًا عند الاستلام.\nالاستلام من: {{shop}}\n\nتتبع الطلب: {{link}}'),
 ('quotation_ready','email','ar','عرض السعر {{ref}} جاهز',E'مرحبًا {{name}}،\n\nعرض السعر الخاص بطلبك {{ref}} جاهز: {{total}}.\n{{items}}\n{{note}}\n\nاقبل العرض أو ارفضه هنا: {{link}}'),
 ('production_started','email','ar','طلبك {{ref}} قيد التحضير',E'مرحبًا {{name}}،\n\nنحن نحضّر طلبك {{ref}}.\n\nتتبع الطلب: {{link}}'),
 ('ready_for_pickup','email','ar','طلبك {{ref}} جاهز',E'مرحبًا {{name}}،\n\nطلبك {{ref}} جاهز للاستلام.\n{{items}}\nالمجموع: {{total}}\n\nالاستلام من: {{shop}}\nالعنوان: {{address}}\nأوقات العمل: {{hours}}\n{{pickup}}\n\nالدفع نقدًا عند الاستلام. قدّم رقم الطلب في المحل.'),
 ('order_cancelled','email','ar','تم إلغاء طلبك {{ref}}',E'مرحبًا {{name}}،\n\nتم إلغاء طلبك {{ref}}.\n{{note}}'),
 ('order_rejected','email','ar','تعذر قبول طلبك {{ref}}',E'مرحبًا {{name}}،\n\nلا يمكننا تنفيذ طلبك {{ref}}.\n{{note}}'),
 ('order_submitted','email','en','Order {{ref}} received',E'Hello {{name}},\n\nWe have received your order {{ref}}.\n{{items}}\nTotal: {{total}}\nPickup: {{shop}}\n\nWe will write to you as soon as it is confirmed.\nTrack my order: {{link}}'),
 ('order_confirmed','email','en','Order {{ref}} confirmed',E'Hello {{name}},\n\nYour order {{ref}} is confirmed.\n{{items}}\nTotal: {{total}}, to pay in cash at pickup.\nPickup: {{shop}}\n\nTrack my order: {{link}}'),
 ('quotation_ready','email','en','Your quotation {{ref}} is ready',E'Hello {{name}},\n\nThe quotation for your request {{ref}} is ready: {{total}}.\n{{items}}\n{{note}}\n\nAccept or decline it here: {{link}}'),
 ('production_started','email','en','Order {{ref}} is being prepared',E'Hello {{name}},\n\nWe are preparing your order {{ref}}.\n\nTrack my order: {{link}}'),
 ('ready_for_pickup','email','en','Order {{ref}} is ready',E'Hello {{name}},\n\nYour order {{ref}} is ready.\n{{items}}\nTotal: {{total}}\n\nPickup: {{shop}}\nAddress: {{address}}\nOpening hours: {{hours}}\n{{pickup}}\n\nPayment is in cash at pickup. Give your reference at the counter.'),
 ('order_cancelled','email','en','Order {{ref}} cancelled',E'Hello {{name}},\n\nYour order {{ref}} has been cancelled.\n{{note}}'),
 ('order_rejected','email','en','Request {{ref}} declined',E'Hello {{name}},\n\nWe are unable to carry out your request {{ref}}.\n{{note}}');
insert into public.notification_templates (event, channel, locale, body) select event, 'whatsapp', locale, body from public.notification_templates where channel = 'email';

insert into public.content_pages (slug, title_fr, title_ar, title_en, body_fr, body_ar, body_en) values
('about','À propos de PAPYRUS','عن PAPYRUS','About PAPYRUS',
 E'PAPYRUS réunit au même endroit les supports d''étude pour les étudiants en médecine, un magasin général et un studio d''impression.\n\nNous avons deux boutiques à Sfax, dont une à l''intérieur de la Faculté de Médecine. Vous commandez en ligne, vous choisissez votre boutique et vous payez en espèces au retrait.',
 E'يجمع PAPYRUS في مكان واحد مواد الدراسة لطلبة الطب ومتجرًا عامًا واستوديو للطباعة.\n\nلدينا محلان في صفاقس، أحدهما داخل كلية الطب. اطلب عبر الموقع، اختر المحل وادفع نقدًا عند الاستلام.',
 E'PAPYRUS brings study materials for medical students, a general shop and a printing studio together in one place.\n\nWe have two shops in Sfax, one of them inside the Medical Faculty. Order online, choose your shop and pay in cash when you collect.'),
('faq','Questions fréquentes','أسئلة شائعة','Frequently asked questions',
 E'## Faut-il un compte pour commander ?\nNon, sauf pour réserver les supports d''étude, qui demandent un compte étudiant gratuit.\n\n## Comment payer ?\nEn espèces, au moment du retrait.\n\n## Comment suivre ma commande ?\nAvec votre référence et le numéro de téléphone donné à la commande, sur la page Suivi.\n\n## Que devient mon PDF ?\nIl est stocké de façon privée, consulté seulement par l''équipe de la boutique choisie, puis supprimé automatiquement après le retrait.\n\n## Puis-je annuler ?\nOui, tant que la préparation n''a pas commencé, depuis la page de suivi.',
 E'## هل أحتاج إلى حساب للطلب؟\nلا، إلا لحجز مواد الدراسة التي تتطلب حساب طالب مجاني.\n\n## كيف أدفع؟\nنقدًا عند الاستلام.\n\n## كيف أتتبع طلبي؟\nبرقم الطلب ورقم الهاتف الذي قدمته، في صفحة التتبع.\n\n## ماذا يحدث لملف PDF؟\nيُحفظ بشكل خاص، ويطلع عليه فريق المحل المختار فقط، ثم يُحذف تلقائيًا بعد الاستلام.\n\n## هل يمكنني الإلغاء؟\nنعم، ما دام التحضير لم يبدأ، من صفحة التتبع.',
 E'## Do I need an account to order?\nNo, except to reserve study materials, which need a free student account.\n\n## How do I pay?\nIn cash, when you collect.\n\n## How do I follow my order?\nWith your reference and the phone number you gave, on the tracking page.\n\n## What happens to my PDF?\nIt is stored privately, seen only by the team of the shop you chose, then deleted automatically after collection.\n\n## Can I cancel?\nYes, until preparation starts, from the tracking page.'),
('terms','Conditions générales','الشروط والأحكام','Terms and Conditions',
 E'[À COMPLÉTER ET FAIRE VALIDER AVANT LE LANCEMENT]\n\n## Vendeur\nRaison sociale : [À COMPLÉTER]\nMatricule fiscal : [À COMPLÉTER]\nAdresse : [À COMPLÉTER]\nReprésentant légal : [À COMPLÉTER]\n\n## Commandes et réservations\nUne commande passée en ligne est une réservation. Elle devient ferme quand la boutique la confirme. Pour une impression, la boutique confirme le prix avant d''imprimer.\n\n## Prix et paiement\nLes prix sont en dinars tunisiens. Le paiement se fait en espèces au retrait.\n\n## Retrait\nLe retrait se fait dans la boutique choisie, avec la référence de commande. Délai de garde : [À COMPLÉTER].\n\n## Annulation et retours\nVous pouvez annuler tant que la préparation n''a pas commencé. Conditions de retour : [À COMPLÉTER].\n\n## Documents à imprimer\nVous confirmez avoir le droit de faire reproduire les documents envoyés.\n\n## Droit applicable\n[À COMPLÉTER]',
 E'[يجب الإكمال والمراجعة قبل الإطلاق]\n\n## البائع\nالاسم القانوني: [للإكمال]\nالمعرف الجبائي: [للإكمال]\nالعنوان: [للإكمال]\nالممثل القانوني: [للإكمال]\n\n## الطلبات والحجوزات\nالطلب عبر الموقع هو حجز، ويصبح نهائيًا عندما يؤكده المحل. يؤكد المحل سعر الطباعة قبل البدء.\n\n## الأسعار والدفع\nالأسعار بالدينار التونسي. الدفع نقدًا عند الاستلام.\n\n## الاستلام\nمن المحل المختار، برقم الطلب. مدة الاحتفاظ: [للإكمال].\n\n## الإلغاء والإرجاع\nيمكنك الإلغاء ما دام التحضير لم يبدأ. شروط الإرجاع: [للإكمال].\n\n## الوثائق المراد طباعتها\nتؤكد أن لك الحق في نسخ الوثائق المرسلة.\n\n## القانون المطبق\n[للإكمال]',
 E'[TO BE COMPLETED AND REVIEWED BEFORE LAUNCH]\n\n## Seller\nLegal name: [TO COMPLETE]\nTax number: [TO COMPLETE]\nAddress: [TO COMPLETE]\nLegal representative: [TO COMPLETE]\n\n## Orders and reservations\nAn online order is a reservation. It becomes final when the shop confirms it. For printing, the shop confirms the price before it prints.\n\n## Prices and payment\nPrices are in Tunisian dinars. Payment is in cash at pickup.\n\n## Pickup\nAt the shop you chose, with your order reference. Holding period: [TO COMPLETE].\n\n## Cancellation and returns\nYou can cancel until preparation starts. Return conditions: [TO COMPLETE].\n\n## Documents to print\nYou confirm that you have the right to reproduce the documents you send.\n\n## Governing law\n[TO COMPLETE]'),
('privacy','Politique de confidentialité','سياسة الخصوصية','Privacy Policy',
 E'[À COMPLÉTER ET FAIRE VALIDER AVANT LE LANCEMENT]\n\n## Responsable\n[RAISON SOCIALE ET CONTACT À COMPLÉTER]\n\n## Données collectées\n- Nom, téléphone et, si nécessaire, email, pour préparer votre commande.\n- Université et année, pour les comptes étudiants.\n- Les PDF que vous envoyez, uniquement pour les imprimer.\n\n## Durée\nVos PDF sont supprimés automatiquement après le retrait, selon le délai réglé par la boutique. Durée de conservation des commandes : [À COMPLÉTER].\n\n## WhatsApp\nNous ne vous écrivons sur WhatsApp que si vous avez coché l''accord.\n\n## Prestataires\nHébergement, base de données, email et WhatsApp : [LISTE À CONFIRMER].\n\n## Vos droits\nPour consulter, corriger ou supprimer vos données : [CONTACT À COMPLÉTER]. Déclaration auprès de l''INPDP : [À VÉRIFIER].',
 E'[يجب الإكمال والمراجعة قبل الإطلاق]\n\n## المسؤول\n[الاسم القانوني وجهة الاتصال]\n\n## البيانات التي نجمعها\n- الاسم والهاتف والبريد عند الحاجة، لتحضير طلبك.\n- الجامعة والسنة، لحسابات الطلبة.\n- ملفات PDF التي ترسلها، لطباعتها فقط.\n\n## المدة\nتُحذف ملفاتك تلقائيًا بعد الاستلام حسب المدة المحددة. مدة حفظ الطلبات: [للإكمال].\n\n## واتساب\nلا نراسلك عبر واتساب إلا بموافقتك.\n\n## مقدمو الخدمات\nالاستضافة وقاعدة البيانات والبريد وواتساب: [قائمة للتأكيد].\n\n## حقوقك\nللاطلاع على بياناتك أو تصحيحها أو حذفها: [جهة الاتصال]. التصريح لدى الهيئة الوطنية لحماية المعطيات الشخصية: [للتحقق].',
 E'[TO BE COMPLETED AND REVIEWED BEFORE LAUNCH]\n\n## Controller\n[LEGAL NAME AND CONTACT TO COMPLETE]\n\n## What we collect\n- Name, phone and, when needed, email, to prepare your order.\n- University and year, for student accounts.\n- The PDFs you send, only to print them.\n\n## How long\nYour PDFs are deleted automatically after collection, after the period set by the shop. Order records: [TO COMPLETE].\n\n## WhatsApp\nWe only write to you on WhatsApp if you agreed to it.\n\n## Providers\nHosting, database, email and WhatsApp: [LIST TO CONFIRM].\n\n## Your rights\nTo see, correct or delete your data: [CONTACT TO COMPLETE]. INPDP declaration: [TO VERIFY].'),
('cookies','Politique des cookies','سياسة ملفات الارتباط','Cookie Policy',
 E'Nous utilisons seulement les cookies nécessaires au site :\n\n- votre choix d''univers (client ou étudiant) et votre langue ;\n- votre session, si vous vous connectez ;\n- l''accès temporaire à une commande que vous suivez.\n\nVotre panier reste dans votre navigateur. Aucun cookie publicitaire n''est utilisé.',
 E'نستخدم فقط الملفات الضرورية لعمل الموقع:\n\n- اختيارك للواجهة (زبون أو طالب) ولغتك؛\n- جلستك إذا سجلت الدخول؛\n- الوصول المؤقت إلى طلب تتتبعه.\n\nتبقى سلتك في متصفحك. لا نستخدم أي ملفات إعلانية.',
 E'We only use cookies the site needs:\n\n- your choice of experience (customer or student) and your language;\n- your session, if you log in;\n- temporary access to an order you are tracking.\n\nYour basket stays in your browser. We use no advertising cookies.');
