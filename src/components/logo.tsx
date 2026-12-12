import Link from "next/link";

/**
 * Logo officiel de la boutique : rond noir « bobsport.ci — C'est la qualité » (public/logo/).
 * Fichiers fournis en 128, 256, 512 et 1024 px ; le navigateur prend le plus net pour l'écran.
 */
export function LogoImage({ size = 52, className = "" }: { size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={size > 128 ? "/logo/bobsport-logo-512.png" : "/logo/bobsport-logo-128.png"}
      srcSet={size > 128
        ? "/logo/bobsport-logo-512.png 1x, /logo/bobsport-logo-1024.png 2x"
        : "/logo/bobsport-logo-128.png 1x, /logo/bobsport-logo-256.png 2x, /logo/bobsport-logo-512.png 4x"}
      width={size}
      height={size}
      alt="bobsport.ci — C'est la qualité"
      className={`shrink-0 rounded-full ${className}`}
      draggable={false}
    />
  );
}

/** Logo cliquable qui ramène à l'accueil. */
export function Logo({ size = 52, className = "" }: { size?: number; className?: string }) {
  return (
    <Link href="/" aria-label="BOBSPORT, retour à l'accueil" className={`inline-flex shrink-0 rounded-full outline-none focus-visible:ring-4 focus-visible:ring-sun ${className}`}>
      <LogoImage size={size} className="transition-transform duration-300 hover:scale-105 motion-reduce:transition-none" />
    </Link>
  );
}
