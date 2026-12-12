/**
 * Données de départ, sans produits de démonstration. Ne touche à rien de ce qui existe déjà.
 * - Compte administrateur : créé seulement s'il n'y a encore AUCUN administrateur,
 *   avec SEED_ADMIN_EMAIL et SEED_ADMIN_PASSWORD (variables Vercel).
 * - Rayons (Vêtements, Chaussures, Bijoux, Sacs) et les 3 boutiques : seulement si la base n'en a aucun.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const categories = [
  { name: "Vêtements", slug: "vetements", description: "Maillots, t-shirts, shorts et survêtements.", position: 1 },
  { name: "Chaussures", slug: "chaussures", description: "Running, basket, foot et détente.", position: 2 },
  { name: "Bijoux", slug: "bijoux", description: "Chaînes, bagues et gourmettes.", position: 3 },
  { name: "Sacs", slug: "sacs", description: "Sacs de sport, sacs à dos et sacs banane.", position: 4 },
];
const stores = [
  { name: "BOBSPORT Angré", area: "Angré, 2 Plateaux", address: "Angré, Abidjan", phone: "", hours: "Lun–Sam 9h–20h · Dim 10h–18h" },
  { name: "BOBSPORT Zone 4", area: "Zone 4, Marcory", address: "Zone 4, Marcory, Abidjan", phone: "", hours: "Lun–Sam 9h–20h · Dim 10h–18h" },
  { name: "BOBSPORT Valon", area: "Valon", address: "Valon, Abidjan", phone: "", hours: "Lun–Sam 9h–20h · Dim 10h–18h" },
];

async function main() {
  if ((await prisma.user.count({ where: { role: "ADMIN" } })) === 0) {
    const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.SEED_ADMIN_PASSWORD ?? "";
    if (!email || password.length < 10) {
      console.warn("⚠️  Aucun administrateur : ajoutez SEED_ADMIN_EMAIL et SEED_ADMIN_PASSWORD (10 caractères minimum) dans Vercel, puis Redeploy.");
    } else {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) await prisma.user.update({ where: { email }, data: { role: "ADMIN" } });
      else await prisma.user.create({ data: { name: "Admin BOBSPORT", email, role: "ADMIN", passwordHash: await bcrypt.hash(password, 10) } });
      console.log(`✅ Administrateur : ${email}`);
    }
  } else {
    console.log("✓ Administrateur déjà présent.");
  }

  if ((await prisma.category.count()) === 0) {
    await prisma.category.createMany({ data: categories });
    console.log("✅ Rayons créés.");
  }
  if ((await prisma.store.count()) === 0) {
    await prisma.store.createMany({ data: stores });
    console.log("✅ Boutiques créées (adresses et téléphones à compléter dans Admin → Boutiques).");
  }
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
