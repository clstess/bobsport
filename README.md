# BOBSPORT — bobsport.ci

Site e-commerce complet pour BOBSPORT : vêtements, chaussures, bijoux et sacs.
Paiement Mobile Money (Orange Money, MTN MoMo, Moov Money, Wave) via **CinetPay**, livraison ou retrait dans les 3 boutiques d'Abidjan (Angré, Zone 4, Valon).

## Stack

- **Next.js 15** (App Router, Server Components, Server Actions) + TypeScript
- **PostgreSQL** + **Prisma ORM**
- **Auth.js v5** (e-mail + mot de passe, sessions JWT, rôles client/admin)
- **Tailwind CSS v4**
- **Zustand** (panier persistant dans le navigateur)
- **CinetPay** (Mobile Money) · **Cloudinary** (photos produits, optionnel)

## Démarrage

```bash
npm install
cp .env.example .env          # puis remplir DATABASE_URL et AUTH_SECRET
npx auth secret               # génère AUTH_SECRET
npm run db:push               # crée les tables
npm run db:seed               # catégories, 17 produits, 3 boutiques, compte admin
npm run dev
```

Ouvrir http://localhost:3000. Admin : http://localhost:3000/admin
(identifiants du seed : `admin@bobsport.ci` / `Bobsport2026!` — **à changer**).

## Fonctionnalités

**Boutique**
- Accueil, catalogue avec filtres (catégorie, homme/femme/enfant, prix, promos), tri, recherche, pagination
- Fiche produit : galerie, choix couleur/taille, stock en temps réel, avis clients, produits liés, données structurées SEO
- Panier persistant, seuil de livraison offerte (50 000 FCFA)
- Commande : livraison (frais par zone) ou retrait en boutique, paiement CinetPay
- Page de suivi de commande, compte client avec historique

**Admin** (`/admin`, réservé au rôle ADMIN)
- Tableau de bord : CA 30 jours, panier moyen, commandes à traiter, stock faible, meilleures ventes
- Produits : création/édition, variantes taille × couleur avec stock, photos (upload Cloudinary ou URL), mise en ligne
- Commandes : filtres par statut, recherche, changement de statut (l'annulation remet le stock)
- Catégories, clients

## Paiement CinetPay

1. Créez un compte marchand sur https://app.cinetpay.com et récupérez **API Key**, **Site ID** et **Secret Key**.
2. Renseignez `CINETPAY_API_KEY`, `CINETPAY_SITE_ID`, `CINETPAY_SECRET_KEY` et `NEXT_PUBLIC_SITE_URL` (URL publique en HTTPS).
3. Les URLs utilisées :
   - notification (webhook) : `https://bobsport.ci/api/paiement/notify`
   - retour client : `https://bobsport.ci/api/paiement/retour`

**Mode simulation** : tant que les clés sont vides, le paiement est validé automatiquement (bandeau jaune sur la page commande). Pratique en développement, à ne jamais laisser en production.

Sécurité du flux :
- les prix et stocks sont recalculés côté serveur, le navigateur n'envoie que les ID de variantes et les quantités ;
- le statut est toujours revérifié via l'API `/payment/check` de CinetPay, jamais lu depuis la notification ;
- la signature `x-token` (HMAC) est vérifiée si `CINETPAY_SECRET_KEY` est défini ;
- le stock n'est décrémenté qu'une fois, au paiement confirmé (traitement idempotent).

Pour tester le webhook en local, exposez le serveur avec `ngrok http 3000` et mettez l'URL ngrok dans `NEXT_PUBLIC_SITE_URL`.

## Structure

```
prisma/
  schema.prisma          modèle de données
  seed.ts                données de départ
public/produits/         visuels provisoires (à remplacer par les vraies photos)
src/
  app/(shop)/            pages publiques (accueil, boutique, produit, panier, commande, compte…)
  app/admin/             back-office
  app/actions/           Server Actions (auth, commande, avis, admin)
  app/api/paiement/      webhook et retour CinetPay
  components/            composants UI
  lib/                   prisma, auth, cinetpay, livraison, formatage
  store/cart.ts          panier (Zustand)
```

## À personnaliser

- `prisma/seed.ts` : adresses et téléphones réels des boutiques (actuellement « à compléter »)
- `src/lib/shipping.ts` : zones et frais de livraison
- `src/components/logo.tsx` : remplacer par le vrai logo (SVG) de BOBSPORT
- Photos produits : depuis l'admin, une fois Cloudinary configuré

## Déploiement

Vercel + base PostgreSQL managée (Neon, Supabase ou Railway) : définir les variables d'environnement, puis `npm run build`. Exécuter `npx prisma migrate deploy` (ou `db push`) et le seed une fois sur la base de production.

## E-mails

Le site envoie : confirmation de commande payée (client), alerte « nouvelle commande » (équipe),
commande expédiée / prête au retrait, livrée, annulée, bienvenue, mot de passe oublié.
Chaque e-mail de commande ne part qu'une fois (colonne `Order.emailsSent`).

Configurer **une** option dans `.env` :

- **Resend** (recommandé en ligne) : créer un compte sur resend.com, vérifier le domaine bobsport.ci, puis `RESEND_API_KEY` et `EMAIL_FROM="BOBSPORT <commandes@bobsport.ci>"`.
- **Gmail** (le plus rapide pour tester) : activer la validation en 2 étapes sur le compte Google, créer un « mot de passe d'application »,
  puis `SMTP_HOST="smtp.gmail.com"`, `SMTP_PORT="465"`, `SMTP_USER` = l'adresse Gmail, `SMTP_PASSWORD` = le mot de passe d'application, `EMAIL_FROM` = l'adresse Gmail.

Puis `ADMIN_NOTIFY_EMAIL` = l'adresse qui reçoit les alertes de commande. Vérifier dans **Admin → Lancement → Tester les e-mails**.

## Avant l'ouverture

**Admin → Lancement** liste ce qu'il reste à faire (mot de passe admin, boutiques, produits d'exemple, CinetPay, e-mails, adresse du site…)
et permet de tester Cloudinary et l'envoi d'e-mails. **Admin → Boutiques** pour les vraies adresses, téléphones, WhatsApp et liens Google Maps.

## Sécurité

- Connexion : 8 échecs par e-mail (ou 30 par connexion) bloquent 15 minutes. Inscription, mot de passe oublié, commandes et avis sont aussi limités.
- En-têtes de sécurité (anti-intégration dans un autre site, HTTPS forcé en ligne…) dans `next.config.ts`.
- `sitemap.xml` et `robots.txt` générés automatiquement (l'admin et les pages privées ne sont pas indexés).
- Statistiques : remplir `NEXT_PUBLIC_GA_ID` (Google Analytics 4) ; les achats sont envoyés comme événements « purchase ».
