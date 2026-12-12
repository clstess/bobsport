import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Mentions légales", description: "Éditeur, hébergeur et informations légales du site bobsport.ci." };

export default function MentionsLegales() {
  const L = LEGAL;
  return (
    <LegalPage
      title="Mentions légales"
      updated={L.miseAJour}
      intro={<p>Le site {L.site} est la boutique en ligne de {L.marque}, magasin de vêtements, chaussures, bijoux et sacs à Abidjan.</p>}
      sections={[
        { id: "editeur", title: "Éditeur du site", body: (
          <p>Le site {L.site} est édité par {L.marque}, boutique basée à Abidjan (Côte d&apos;Ivoire), avec trois magasins : Angré (2 Plateaux), Zone 4 (Marcory) et Valon. Pour nous joindre, rendez-vous sur la page <Link href="/magasins">Nos boutiques</Link>.</p>
        ) },
        { id: "hebergement", title: "Hébergement", body: (
          <p>Le site est hébergé par {L.hebergeur.nom}, {L.hebergeur.adresse} (<a href={L.hebergeur.site} rel="noreferrer" target="_blank">{L.hebergeur.site.replace("https://", "")}</a>).
            Les données de la boutique (comptes, commandes) sont conservées dans une base de données gérée par un prestataire d&apos;hébergement spécialisé ; voir la <Link href="/confidentialite#destinataires">politique de confidentialité</Link>.</p>
        ) },
        { id: "propriete", title: "Propriété intellectuelle", body: (
          <>
            <p>Le nom et le logo {L.marque} « C&apos;est la qualité », les photos de la boutique et des articles, les textes et la mise en page du site appartiennent à {L.marque} ou sont utilisés avec l&apos;accord de leurs auteurs.</p>
            <p>Toute reproduction ou réutilisation, même partielle, sans autorisation écrite est interdite. Les marques des articles vendus restent la propriété de leurs titulaires.</p>
          </>
        ) },
        { id: "responsabilite", title: "Responsabilité", body: (
          <>
            <p>{L.marque} s&apos;efforce d&apos;afficher des informations exactes (prix, disponibilités, photos). Les couleurs peuvent légèrement varier selon l&apos;écran. En cas d&apos;erreur manifeste de prix, {L.marque} vous contacte avant toute expédition et vous propose d&apos;annuler ou de confirmer la commande.</p>
            <p>Le paiement Mobile Money est traité par CinetPay : {L.marque} n&apos;a jamais accès à votre code secret.</p>
          </>
        ) },
        { id: "donnees", title: "Données personnelles et cookies", body: (
          <p>Le traitement de vos données est décrit dans la <Link href="/confidentialite">politique de confidentialité</Link>, conformément à la loi n° 2013-450 du 19 juin 2013 relative à la protection des données à caractère personnel. Vous pouvez à tout moment revoir vos choix de cookies avec le lien « Gérer les cookies » en bas de page.</p>
        ) },
        { id: "vente", title: "Conditions de vente", body: <p>Les commandes passées sur le site sont régies par les <Link href="/conditions">conditions de vente, de livraison et de retour</Link>.</p> },
        { id: "droit", title: "Droit applicable", body: (
          <p>Le site et les ventes qui y sont conclues sont soumis au droit ivoirien, notamment la loi n° 2013-546 du 30 juillet 2013 relative aux transactions électroniques. En cas de litige, une solution amiable est recherchée en priorité ; à défaut, les tribunaux d&apos;Abidjan sont compétents.</p>
        ) },
      ]}
    />
  );
}
