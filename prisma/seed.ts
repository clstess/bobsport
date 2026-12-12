import { PrismaClient, Gender } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const img = (name: string) => `/produits/${name}.svg`;

type SeedProduct = {
  name: string;
  slug: string;
  category: string;
  brand?: string;
  price: number;
  compareAtPrice?: number;
  gender: Gender;
  featured?: boolean;
  description: string;
  sizes: string[];
  colors: string[];
  stock?: number;
  material?: string;
  fit?: string;
};

const DETAILS: Record<string, [string, string]> = {"maillot-elephants": ["Polyester recyclé respirant", "Coupe ajustée, du S au XXL"], "tshirt-essentiel-noir": ["Coton épais 220 g", "Coupe droite, du S au XXL"], "short-training": ["Polyester léger, doublure intégrée", "Mi-cuisse, taille élastique"], "veste-coupe-vent": ["Nylon déperlant", "Coupe droite, capuche rangée dans le col"], "survetement-pro": ["Tissu technique extensible", "Veste zippée, pantalon fuselé"], "brassiere-sport": ["Microfibre respirante", "Maintien moyen, du S au L"], "sneakers-runner": ["Mesh respirant, semelle amortissante", "Du 39 au 45, taille normalement"], "baskets-court": ["Cuir synthétique", "Du 39 au 45, taille normalement"], "crampons-elite": ["Tige synthétique fine, crampons moulés", "Du 39 au 45, prendre sa pointure habituelle"], "sandales-confort": ["Mousse moulante", "Du 39 au 45"], "chaine-or": ["Acier inoxydable plaqué or", "50 ou 60 cm"], "bague-acier": ["Acier brossé", "Tailles 58 à 64"], "gourmette-argent": ["Acier argenté, plaque gravable", "Ajustable"], "sac-sport-duffel": ["Polyester 600D", "40 litres, bandoulière"], "sac-a-dos-urbain": ["Tissu déperlant", "25 litres, poche ordinateur 15 pouces"], "sac-banane": ["Nylon", "Sangle réglable, taille unique"], "casquette-bobsport": ["Coton sergé, logo brodé", "Taille unique réglable"]};

const categories = [
  { name: "Vêtements", slug: "vetements", description: "Maillots, t-shirts, shorts et survêtements.", position: 1 },
  { name: "Chaussures", slug: "chaussures", description: "Running, basket, foot et détente.", position: 2 },
  { name: "Bijoux", slug: "bijoux", description: "Chaînes, bagues et gourmettes.", position: 3 },
  { name: "Sacs", slug: "sacs", description: "Sacs de sport, sacs à dos et sacs banane.", position: 4 },
];

const CLOTHES = ["S", "M", "L", "XL", "XXL"];
const SHOES = ["39", "40", "41", "42", "43", "44", "45"];

const products: SeedProduct[] = [
  { name: "Maillot Éléphants Domicile", slug: "maillot-elephants", category: "vetements", brand: "BOBSPORT", price: 25000, compareAtPrice: 30000, gender: Gender.UNISEXE, featured: true, sizes: CLOTHES, colors: ["Orange"], description: "Maillot respirant aux couleurs de la sélection. Tissu léger qui sèche vite, coupe ajustée." },
  { name: "T-shirt Essentiel", slug: "tshirt-essentiel-noir", category: "vetements", brand: "BOBSPORT", price: 8000, gender: Gender.HOMME, sizes: CLOTHES, colors: ["Noir", "Blanc"], description: "Le t-shirt de tous les jours : coton épais 220 g, col qui ne se déforme pas au lavage." },
  { name: "Short Training", slug: "short-training", category: "vetements", price: 12000, gender: Gender.HOMME, featured: true, sizes: CLOTHES, colors: ["Bleu", "Noir"], description: "Short de sport avec poches zippées et doublure intégrée. Idéal pour la salle ou le terrain." },
  { name: "Veste Coupe-vent", slug: "veste-coupe-vent", category: "vetements", price: 28000, gender: Gender.UNISEXE, sizes: CLOTHES, colors: ["Vert", "Noir"], description: "Veste légère déperlante, se range dans sa propre poche. Pour les matins frais et les averses." },
  { name: "Survêtement Pro", slug: "survetement-pro", category: "vetements", brand: "BOBSPORT", price: 45000, compareAtPrice: 52000, gender: Gender.HOMME, featured: true, sizes: CLOTHES, colors: ["Gris anthracite"], description: "Ensemble veste et pantalon fuselé. Tissu technique extensible, finitions soignées." },
  { name: "Brassière Sport", slug: "brassiere-sport", category: "vetements", price: 10000, gender: Gender.UNISEXE, sizes: ["S", "M", "L"], colors: ["Rose", "Noir"], description: "Maintien moyen, bretelles croisées, tissu respirant. Pour le fitness et la course." },
  { name: "Sneakers Runner", slug: "sneakers-runner", category: "chaussures", price: 38000, gender: Gender.UNISEXE, featured: true, sizes: SHOES, colors: ["Gris clair"], description: "Semelle amortissante et mesh respirant. Pensées pour courir comme pour marcher toute la journée." },
  { name: "Baskets Court Blanches", slug: "baskets-court", category: "chaussures", price: 35000, gender: Gender.UNISEXE, sizes: SHOES, colors: ["Blanc"], description: "Le classique blanc en cuir synthétique, facile à nettoyer, qui va avec tout." },
  { name: "Crampons Elite", slug: "crampons-elite", category: "chaussures", price: 42000, compareAtPrice: 50000, gender: Gender.HOMME, featured: true, sizes: SHOES, colors: ["Jaune"], description: "Crampons moulés pour terrain synthétique et naturel sec. Tige fine pour un bon toucher de balle." },
  { name: "Sandales Confort", slug: "sandales-confort", category: "chaussures", price: 9000, gender: Gender.UNISEXE, sizes: SHOES, colors: ["Marron", "Noir"], description: "Sandales à semelle moulante, pour la récupération après l'effort ou le quotidien." },
  { name: "Chaîne Maille Cubaine", slug: "chaine-or", category: "bijoux", price: 15000, gender: Gender.UNISEXE, featured: true, sizes: ["50 cm", "60 cm"], colors: ["Doré"], description: "Acier inoxydable plaqué or, ne noircit pas. Fermoir sécurisé." },
  { name: "Bague Acier Brossé", slug: "bague-acier", category: "bijoux", price: 6000, gender: Gender.HOMME, sizes: ["58", "60", "62", "64"], colors: ["Argent"], description: "Anneau en acier brossé, confortable à porter tous les jours." },
  { name: "Gourmette Argent", slug: "gourmette-argent", category: "bijoux", price: 12000, gender: Gender.UNISEXE, sizes: ["Unique"], colors: ["Argent"], description: "Gourmette ajustable, plaque gravable en boutique." },
  { name: "Sac de Sport Duffel", slug: "sac-sport-duffel", category: "sacs", brand: "BOBSPORT", price: 22000, gender: Gender.UNISEXE, featured: true, sizes: ["40 L"], colors: ["Bleu nuit"], description: "Grand compartiment, poche chaussures ventilée, bandoulière rembourrée." },
  { name: "Sac à Dos Urbain", slug: "sac-a-dos-urbain", category: "sacs", price: 18000, gender: Gender.UNISEXE, sizes: ["25 L"], colors: ["Gris"], description: "Poche ordinateur 15 pouces, tissu déperlant, dos matelassé." },
  { name: "Sac Banane", slug: "sac-banane", category: "sacs", price: 7000, gender: Gender.UNISEXE, sizes: ["Unique"], colors: ["Rouge brique", "Noir"], description: "Compact, deux poches zippées, sangle réglable. À la taille ou en bandoulière." },
  { name: "Casquette BOBSPORT", slug: "casquette-bobsport", category: "vetements", brand: "BOBSPORT", price: 6500, gender: Gender.UNISEXE, sizes: ["Unique"], colors: ["Noir"], description: "Casquette brodée du logo rond, fermeture réglable à l'arrière." },
];

const stores = [
  { name: "BOBSPORT Angré", area: "Angré, 2 Plateaux", address: "Angré — adresse exacte à compléter", phone: "+225 07 00 00 00 01", hours: "Lun–Sam 9h–20h · Dim 10h–18h" },
  { name: "BOBSPORT Zone 4", area: "Zone 4, Marcory", address: "Zone 4 — adresse exacte à compléter", phone: "+225 07 00 00 00 02", hours: "Lun–Sam 9h–20h · Dim 10h–18h" },
  { name: "BOBSPORT Valon", area: "Valon", address: "Valon — adresse exacte à compléter", phone: "+225 07 00 00 00 03", hours: "Lun–Sam 9h–20h · Dim 10h–18h" },
];

function sku(slug: string, size: string, color: string) {
  return `${slug}-${size}-${color}`.toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Z0-9]+/g, "-");
}

async function main() {
  console.log("🌱 Seed BOBSPORT…");

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@bobsport.ci";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "Bobsport2026!";
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: { name: "Admin BOBSPORT", email: adminEmail, role: "ADMIN", passwordHash: await bcrypt.hash(adminPassword, 10) },
  });

  for (const c of categories) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: c, create: c });
  }

  if ((await prisma.store.count()) === 0) {
    await prisma.store.createMany({ data: stores });
  }

  for (const p of products) {
    const category = await prisma.category.findUniqueOrThrow({ where: { slug: p.category } });
    const data = {
      name: p.name, description: p.description, brand: p.brand, price: p.price, compareAtPrice: p.compareAtPrice,
      gender: p.gender, featured: p.featured ?? false,
      material: DETAILS[p.slug]?.[0], fit: DETAILS[p.slug]?.[1], images: [img(p.slug)], categoryId: category.id,
    };
    const product = await prisma.product.upsert({ where: { slug: p.slug }, update: data, create: { ...data, slug: p.slug } });
    for (const size of p.sizes) {
      for (const color of p.colors) {
        await prisma.variant.upsert({
          where: { productId_size_color: { productId: product.id, size, color } },
          update: {},
          create: { productId: product.id, size, color, sku: sku(p.slug, size, color), stock: p.stock ?? 12 },
        });
      }
    }
  }

  console.log(`✅ ${products.length} produits, ${categories.length} catégories, admin : ${adminEmail}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
