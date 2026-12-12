/**
 * Construction sur Vercel (voir vercel.json → buildCommand).
 * 1. Prépare Prisma.
 * 2. Met la base de données à jour (tables) : uniquement pour la mise en ligne « Production ».
 *    Si une modification risquait d'effacer des données, Prisma refuse et le déploiement s'arrête :
 *    la boutique en ligne reste alors sur l'ancienne version, rien n'est perdu.
 * 3. Crée le compte administrateur, les rayons et les boutiques s'ils n'existent pas encore.
 * 4. Construit le site.
 */
import { execSync } from "node:child_process";

const run = (cmd, env = process.env) => execSync(cmd, { stdio: "inherit", env });

run("npx prisma generate");

const isProduction = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : true;
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL; // connexion directe conseillée pour modifier les tables

if (!url) {
  console.warn("\n⚠️  Aucune base de données (DATABASE_URL absent) : le site est construit mais ne fonctionnera pas.\n" +
    "   Vercel → Storage → connectez la base Neon au projet, puis Redeploy.\n");
} else if (isProduction) {
  console.log("\n▶ Mise à jour des tables de la base de données…");
  run("npx prisma db push --skip-generate", { ...process.env, DATABASE_URL: url });
  console.log("\n▶ Données de départ…");
  run("node scripts/setup-db.mjs", { ...process.env, DATABASE_URL: url });
} else {
  console.log("\nDéploiement de prévisualisation : la base de données n'est pas modifiée.\n");
}

run("npx next build");
