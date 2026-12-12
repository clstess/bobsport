import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { CookieSettingsButton } from "@/components/cookie-banner";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Politique de confidentialité", description: "Quelles données BOBSPORT collecte, pourquoi, combien de temps, et comment exercer vos droits." };

export default function Confidentialite() {
  const L = LEGAL;
  return (
    <LegalPage
      title="Confidentialité"
      updated={L.miseAJour}
      intro={<p>Cette page explique quelles informations {L.marque} recueille quand vous visitez {L.site}, commandez ou créez un compte, pourquoi, combien de temps elles sont gardées et comment exercer vos droits. Elle applique la loi n° 2013-450 du 19 juin 2013 relative à la protection des données à caractère personnel.</p>}
      sections={[
        { id: "responsable", title: "Qui est responsable de vos données", body: (
          <p>{L.marque}, boutique basée à Abidjan. Pour toute question sur vos données, contactez-nous via la page <Link href="/magasins">Nos boutiques</Link>.</p>
        ) },
        { id: "donnees", title: "Les données que nous recueillons", body: (
          <table>
            <thead><tr><th>Quand</th><th>Quelles données</th></tr></thead>
            <tbody>
              <tr><td>Création de compte</td><td>Prénom, nom, e-mail, téléphone, mot de passe (enregistré chiffré : personne ne peut le lire, pas même nous).</td></tr>
              <tr><td>Commande</td><td>Nom, e-mail, téléphone, adresse et commune de livraison ou boutique de retrait, articles, montant, statut du paiement.</td></tr>
              <tr><td>Paiement</td><td>Référence de transaction et résultat du paiement transmis par CinetPay. Votre numéro Mobile Money et votre code secret sont saisis chez CinetPay et ne nous sont jamais communiqués.</td></tr>
              <tr><td>Avis sur un article</td><td>Note, commentaire, prénom affiché.</td></tr>
              <tr><td>Navigation</td><td>Adresse IP, pour bloquer les tentatives de piratage (trop de mots de passe faux, trop de commandes en peu de temps). Pages vues, seulement si vous acceptez la mesure d&apos;audience.</td></tr>
            </tbody>
          </table>
        ) },
        { id: "finalites", title: "Pourquoi nous les utilisons", body: (
          <ul>
            <li><strong>Traiter vos commandes</strong> : préparation, livraison ou retrait, paiement et suivi. C&apos;est nécessaire au contrat de vente.</li>
            <li><strong>Gérer votre compte</strong> : historique des commandes, favoris, informations de livraison.</li>
            <li><strong>Service client</strong> : répondre à vos questions, échanges et retours.</li>
            <li><strong>Sécurité</strong> : protéger les comptes et la boutique contre la fraude et les abus.</li>
            <li><strong>Obligations légales</strong> : comptabilité et factures.</li>
            <li><strong>Mesure d&apos;audience</strong>, avec votre accord seulement : comprendre quelles pages sont consultées pour améliorer le site.</li>
          </ul>
        ) },
        { id: "duree", title: "Combien de temps nous les gardons", body: (
          <table>
            <tbody>
              <tr><th>Compte client</th><td>Tant que le compte existe. Vous pouvez le supprimer à tout moment depuis <Link href="/compte/parametres#supprimer">Paramètres</Link>.</td></tr>
              <tr><th>Commandes et factures</th><td>Pendant la durée de conservation des pièces comptables imposée par la loi (10 ans en droit OHADA), même si le compte est supprimé : la commande n&apos;est alors plus rattachée à un compte.</td></tr>
              <tr><th>Compteurs anti-abus (adresse IP)</th><td>De 10 minutes à 1 heure, puis effacés.</td></tr>
              <tr><th>Mesure d&apos;audience</th><td>14 mois au plus chez Google Analytics, si vous l&apos;avez acceptée.</td></tr>
            </tbody>
          </table>
        ) },
        { id: "destinataires", title: "Qui peut les voir", body: (
          <>
            <p>Vos données ne sont jamais vendues. Elles sont accessibles uniquement à l&apos;équipe {L.marque} et aux prestataires qui nous aident à faire fonctionner la boutique, chacun pour sa mission :</p>
            <ul>
              <li><strong>Livreurs</strong> : nom, téléphone et adresse de livraison de la commande à livrer.</li>
              <li><strong>CinetPay</strong> (Côte d&apos;Ivoire) : traitement des paiements Mobile Money.</li>
              <li><strong>{L.hebergeur.nom}</strong> : hébergement du site.</li>
              <li><strong>Hébergeur de la base de données</strong> : stockage des comptes et des commandes.</li>
              <li><strong>Cloudinary</strong> : stockage des photos des articles (aucune donnée client).</li>
              <li><strong>Google Analytics</strong> : mesure d&apos;audience, uniquement si vous l&apos;acceptez.</li>
            </ul>
            <p>Certains de ces prestataires sont situés hors de Côte d&apos;Ivoire (notamment aux États-Unis). {L.marque} choisit des prestataires qui protègent les données et ne leur transmet que ce qui est nécessaire.</p>
          </>
        ) },
        { id: "securite", title: "Sécurité", body: (
          <ul>
            <li>Connexion chiffrée (HTTPS) sur tout le site.</li>
            <li>Mots de passe enregistrés sous forme chiffrée, jamais en clair.</li>
            <li>Blocage temporaire après plusieurs mots de passe faux.</li>
            <li>Accès à l&apos;administration réservé à l&apos;équipe {L.marque}.</li>
          </ul>
        ) },
        { id: "cookies", title: "Cookies", body: (
          <>
            <p>Un cookie est un petit fichier enregistré par votre navigateur. Nous utilisons aussi le stockage local du navigateur, qui fonctionne de la même façon.</p>
            <table>
              <thead><tr><th>Nom</th><th>À quoi il sert</th><th>Durée</th><th>Accord</th></tr></thead>
              <tbody>
                <tr><td>Session de connexion (authjs)</td><td>Vous garder connecté</td><td>30 jours au plus</td><td>Indispensable</td></tr>
                <tr><td>bobsport-panier, bobsport-favoris</td><td>Garder votre panier et vos favoris</td><td>Jusqu&apos;à ce que vous les vidiez</td><td>Indispensable</td></tr>
                <tr><td>bobsport-cookies</td><td>Retenir votre choix sur les cookies</td><td>6 mois</td><td>Indispensable</td></tr>
                <tr><td>Écran d&apos;entrée, recherche, annonces</td><td>Ne pas réafficher l&apos;animation d&apos;entrée ou une annonce fermée, retenir le mode de recherche</td><td>La visite ou jusqu&apos;à effacement</td><td>Indispensable</td></tr>
                <tr><td>_ga, _ga_… (Google Analytics)</td><td>Compter les visites et les pages vues</td><td>14 mois au plus</td><td>Seulement si vous acceptez</td></tr>
              </tbody>
            </table>
            <p>Refuser la mesure d&apos;audience ne change rien au fonctionnement de la boutique. Vous pouvez changer d&apos;avis à tout moment : <CookieSettingsButton className="font-semibold underline underline-offset-4" />.</p>
          </>
        ) },
        { id: "droits", title: "Vos droits", body: (
          <>
            <p>Vous pouvez à tout moment :</p>
            <ul>
              <li><strong>accéder</strong> à vos données et en obtenir une copie ;</li>
              <li><strong>les corriger</strong> : directement dans <Link href="/compte/parametres">Paramètres</Link> (prénom, nom, téléphone, e-mail) ;</li>
              <li><strong>les supprimer</strong> : bouton « Supprimer mon compte » dans <Link href="/compte/parametres#supprimer">Paramètres</Link> ;</li>
              <li><strong>vous opposer</strong> à un traitement, par exemple la mesure d&apos;audience.</li>
            </ul>
            <p>Pour toute demande, contactez-nous via la page <Link href="/magasins">Nos boutiques</Link> ; nous répondons sous un mois au plus. Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir l&apos;ARTCI (Autorité de Régulation des Télécommunications/TIC de Côte d&apos;Ivoire), autorité de protection des données à caractère personnel.</p>
          </>
        ) },
        { id: "changements", title: "Changements", body: <p>Cette page peut évoluer, par exemple si nous ajoutons un service. La date de mise à jour figure en haut de page.</p> },
      ]}
    />
  );
}
