# WhatsApp messages

A business may only start a conversation with a message template that Meta has approved. PAPYRUS uses the official Cloud API and writes only to customers who ticked the WhatsApp box.

1. In Meta Business Suite, verify the business and add a phone number that is not already used in the WhatsApp app.
2. Create a system user with the `whatsapp_business_messaging` permission and a permanent token. It becomes `WHATSAPP_TOKEN`. The number's id becomes `WHATSAPP_PHONE_NUMBER_ID`.
3. Create the templates below: category **Utility**, one name with three languages (`fr`, `ar`, `en`), body text only.
4. When a template is approved, write its name in the dashboard: Settings > Message templates > the WhatsApp line > "Template name approved by Meta". Do this for each language.

Every template receives the same six values in this order: 1 name, 2 order reference, 3 total, 4 shop, 5 address, 6 hours.

## `papyrus_order_received`

Event: order_submitted

- **fr**: Bonjour {{1}}, nous avons bien reçu votre commande {{2}}. Total : {{3}}. Retrait : {{4}}, {{5}}. Horaires : {{6}}. Nous vous écrirons dès qu'elle sera confirmée.
- **ar**: مرحبًا {{1}}، استلمنا طلبك {{2}}. المجموع: {{3}}. الاستلام: {{4}}، {{5}}. أوقات العمل: {{6}}. سنراسلك عند تأكيده.
- **en**: Hello {{1}}, we received your order {{2}}. Total: {{3}}. Pickup: {{4}}, {{5}}. Hours: {{6}}. We will write to you once it is confirmed.

## `papyrus_order_confirmed`

Event: order_confirmed

- **fr**: Bonjour {{1}}, votre commande {{2}} est confirmée. Total : {{3}}, en espèces au retrait. Boutique : {{4}}, {{5}}. Horaires : {{6}}. À bientôt.
- **ar**: مرحبًا {{1}}، تم تأكيد طلبك {{2}}. المجموع: {{3}} نقدًا عند الاستلام. المحل: {{4}}، {{5}}. أوقات العمل: {{6}}. إلى اللقاء.
- **en**: Hello {{1}}, your order {{2}} is confirmed. Total: {{3}}, cash at pickup. Shop: {{4}}, {{5}}. Hours: {{6}}. See you soon.

## `papyrus_quotation_ready`

Event: quotation_ready

- **fr**: Bonjour {{1}}, le devis de votre demande {{2}} est prêt : {{3}}. Boutique : {{4}}, {{5}}. Horaires : {{6}}. Répondez depuis la page de suivi du site.
- **ar**: مرحبًا {{1}}، عرض السعر لطلبك {{2}} جاهز: {{3}}. المحل: {{4}}، {{5}}. أوقات العمل: {{6}}. أجب من صفحة المتابعة على الموقع.
- **en**: Hello {{1}}, the quotation for your request {{2}} is ready: {{3}}. Shop: {{4}}, {{5}}. Hours: {{6}}. Please answer from the tracking page on our website.

## `papyrus_production_started`

Event: production_started

- **fr**: Bonjour {{1}}, nous préparons votre commande {{2}} ({{3}}). Retrait : {{4}}, {{5}}. Horaires : {{6}}. Nous vous écrirons quand elle sera prête.
- **ar**: مرحبًا {{1}}، نحضّر طلبك {{2}} ({{3}}). الاستلام: {{4}}، {{5}}. أوقات العمل: {{6}}. سنراسلك عندما يجهز.
- **en**: Hello {{1}}, we are preparing your order {{2}} ({{3}}). Pickup: {{4}}, {{5}}. Hours: {{6}}. We will write to you when it is ready.

## `papyrus_ready`

Event: ready_for_pickup

- **fr**: Bonjour {{1}}, votre commande {{2}} est prête. À payer en espèces : {{3}}. Boutique : {{4}}, {{5}}. Horaires : {{6}}. Donnez votre référence au comptoir.
- **ar**: مرحبًا {{1}}، طلبك {{2}} جاهز. المبلغ نقدًا: {{3}}. المحل: {{4}}، {{5}}. أوقات العمل: {{6}}. قدّم مرجعك في المحل.
- **en**: Hello {{1}}, your order {{2}} is ready. To pay in cash: {{3}}. Shop: {{4}}, {{5}}. Hours: {{6}}. Give your reference at the counter.

## `papyrus_order_cancelled`

Event: order_cancelled

- **fr**: Bonjour {{1}}, votre commande {{2}} ({{3}}) est annulée. Pour toute question : {{4}}, {{5}}. Horaires : {{6}}. Merci.
- **ar**: مرحبًا {{1}}، أُلغي طلبك {{2}} ({{3}}). للاستفسار: {{4}}، {{5}}. أوقات العمل: {{6}}. شكرًا.
- **en**: Hello {{1}}, your order {{2}} ({{3}}) is cancelled. Any questions: {{4}}, {{5}}. Hours: {{6}}. Thank you.

## `papyrus_order_rejected`

Event: order_rejected

- **fr**: Bonjour {{1}}, nous ne pouvons pas réaliser votre demande {{2}} ({{3}}). Pour en parler : {{4}}, {{5}}. Horaires : {{6}}. Merci.
- **ar**: مرحبًا {{1}}، لا يمكننا تنفيذ طلبك {{2}} ({{3}}). للتواصل: {{4}}، {{5}}. أوقات العمل: {{6}}. شكرًا.
- **en**: Hello {{1}}, we cannot carry out your request {{2}} ({{3}}). To discuss it: {{4}}, {{5}}. Hours: {{6}}. Thank you.

