import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { IntroScreen } from "@/components/intro-screen";
import { SiteBackground } from "@/components/site-background";
import { AnnouncementBar } from "@/components/announcement-bar";
import { getPromos, getSettings } from "@/lib/promos";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  // Réglés dans Admin → Pubs & bannières
  const [annonces, settings] = await Promise.all([getPromos("annonce"), getSettings()]);
  return (
    <>
      <span id="haut" />
      <SiteBackground />
      <a href="#contenu" className="skip-link">Aller au contenu</a>
      {settings.introActive && <IntroScreen buttonLabel={settings.introBouton} />}
      <AnnouncementBar items={annonces.map((a) => ({ id: a.id, title: a.title, href: a.href, ctaLabel: a.ctaLabel, bg: a.bg, dark: a.dark }))} />
      <Header />
      <main id="contenu" className="flex-1 pb-24">{children}</main>
      <Footer />
    </>
  );
}
