# Arena Sport DZ — Landing Page 3 Coloris (Noir · Gris · Transparent)

Dossier autonome dédié à la nouvelle landing page **Arena Sport DZ (Lunettes de sport 2-en-1)** en arabe RTL (`ar-DZ`), avec sélecteur des 3 nouveaux coloris (**أسود Noir**, **رمادي Gris**, **شفاف Transparent**), checkout une page style **Shopify** (Cash on Delivery), calcul dynamique des tarifs **Nord & Ouest Express (NOEST)** et double tracking **Meta Pixel + Meta Conversions API (CAPI)** dédupliqué.

## Offre adulte à deux coloris

La page `/2-coloris` sélectionne le modèle noir et rouge par défaut. Le lien `/2-coloris?variant=transparent` ouvre le modèle transparent. Chaque paire comprend les branches et le ruban élastique. Le prix est de 2 900 DA, hors frais de livraison.

La page charge `/api/products?collection=2-coloris`. Le serveur vérifie le coloris sur `POST /api/orders/2-coloris` avant de reprendre le parcours commun de commande, la transmission à NOEST et la déduplication de l’achat Meta. La page à trois coloris garde ses adresses et son catalogue.

## Lancer en local (`localhost:3000`)

Mode preview sécurisé (charge les **56 wilayas actives, communes, 113 bureaux Stop Desk et tarifs officiels NOEST** en base locale PGlite sans créer de faux colis chez NOEST ni envoyer de faux `Purchase` à Meta CAPI) :

```bash
npm run preview
```

URL locale : `http://localhost:3000` (et alias `http://localhost:3000/coloris`, liens directs `?variant=black`, `?variant=gray`, `?variant=transparent`).

## Lancer les tests & le build

```bash
npm run build
npm test
npx playwright test
```

## Variables d'environnement de production (`.env.local` / Vercel)

Copier `.env.example` vers `.env.local` (ou configurer sur Vercel) :
- `DATABASE_URL` : Base PostgreSQL (Neon) pour les commandes, le cache NOEST et l'outbox CAPI
- `NOEST_API_URL` : `https://app.noest-dz.com`
- `NOEST_USER_GUID` & `NOEST_API_TOKEN` : Identifiants API Nord & Ouest Express
- `META_PIXEL_ID` : `1422859033068055`
- `META_CAPI_ACCESS_TOKEN` : Token Conversions API Meta (`META_API_VERSION=v25.0`)
- `CRON_SECRET` : Secret Bearer pour `/api/internal/reconcile` et `/api/internal/metrics`
