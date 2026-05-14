/**
 * Prisma Seed — Forge3D
 * Populează baza de date cu datele inițiale (categorii + produse)
 * migrat din frontend/src/data/
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // ── Categories ──────────────────────────────────────────────────────────────
  const categories = [
    {
      id: 'lampi-3d',
      name: 'Lămpi 3D',
      slug: 'lampi-3d',
      description: 'Lămpi parametrice printate 3D, personalizabile în funcție de spațiul tău. Oferă o lumină caldă, ambientală și un design unic.',
      imageUrl: '/lamp-produce-carousel.png',
      hasCustomizer: true,
      sortOrder: 1,
    },
    {
      id: 'poze-litografice',
      name: 'Poze Litografice',
      slug: 'poze-litografice',
      description: 'Transformă amintirile dragi în opere de artă luminate. Printate 3D cu precizie milimetrică pentru a prinde viață atunci când sunt iluminate prin spate.',
      imageUrl: '/litofanie-produce-carousel.jpg',
      hasCustomizer: false,
      sortOrder: 2,
    },
    {
      id: 'tablouri-fire',
      name: 'Tablouri cu Fire',
      slug: 'tablouri-fire',
      description: 'Design procedural și de ultimă generație. Un singur fir continuu țese o imagine geometrică impresionantă pe un cadru circular elegant.',
      imageUrl: 'https://images.unsplash.com/photo-1615529182904-14819c35db37?auto=format&fit=crop&q=80&w=1000',
      hasCustomizer: false,
      sortOrder: 3,
    },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { id: category.id },
      update: category,
      create: category,
    });
    console.log(`  ✅ Category: ${category.name}`);
  }

  // ── Products ─────────────────────────────────────────────────────────────────
  const products = [
    {
      id: 'lampa-geometrica-v1',
      name: 'Lampă Geometrică "Nova"',
      slug: 'lampa-geometrica-v1',
      categoryId: 'lampi-3d',
      price: 180.00,
      description: 'Lampă cu design geometric modern, printată 3D dintr-un material biodegradabil (PLA). Textura suprafeței creează un joc de lumini subtil.',
      specs: {
        material: 'PLA Premium',
        dimensiuni: '15cm x 15cm x 20cm',
        sursa_lumina: 'LED Cald 5W inclus',
      },
      inStock: true,
      isCustomizable: false,
      imageUrl: '/lamp-produce-carousel.png',
      sortOrder: 1,
    },
    {
      id: 'lampa-organica',
      name: 'Lampă Organică "Flora"',
      slug: 'lampa-organica',
      categoryId: 'lampi-3d',
      price: 210.00,
      description: 'Inspirată din natură, această lampă are curbe organice care dispersează lumina într-un mod unic, imitând un boboc de floare.',
      specs: {
        material: 'PETG Reciclat',
        dimensiuni: '18cm x 18cm x 22cm',
        sursa_lumina: 'LED Dimmable 7W',
      },
      inStock: true,
      isCustomizable: false,
      imageUrl: 'https://images.unsplash.com/photo-1507675971485-f5bb530a6de4?auto=format&fit=crop&q=80&w=800',
      sortOrder: 2,
    },
    {
      id: 'lampa-diy',
      name: 'Creează-ți propria Lampă',
      slug: 'lampa-diy',
      categoryId: 'lampi-3d',
      price: 250.00,
      description: 'Folosește configuratorul nostru 3D pentru a-ți genera propria lampă parametrică. Ajustează dimensiunea, forma și modelul.',
      specs: {
        material: 'La alegere (PLA/PETG)',
        dimensiuni: 'Customizabil',
        sursa_lumina: 'Standard E27 LED',
      },
      inStock: true,
      isCustomizable: true,
      imageUrl: 'https://images.unsplash.com/photo-1524592714635-d77511a4834b?auto=format&fit=crop&q=80&w=800',
      sortOrder: 3,
    },
    {
      id: 'litofanie-clasica',
      name: 'Litofanie Personalizată Curubată',
      slug: 'litofanie-clasica',
      categoryId: 'poze-litografice',
      price: 120.00,
      description: 'Lumina dă viață amintirilor. Încărcați o poză și noi o transformăm într-un ecran curbat iluminat din spate.',
      specs: {
        material: 'PLA Alb Mat',
        dimensiuni: '15cm x 10cm curbat',
        rezolutie: '0.1mm layer height',
      },
      inStock: true,
      isCustomizable: false,
      imageUrl: 'https://images.unsplash.com/photo-1551028719-0141db012411?auto=format&fit=crop&q=80&w=800',
      sortOrder: 1,
    },
    {
      id: 'litofanie-cutie',
      name: 'Cutie Luminoasă Litografică',
      slug: 'litofanie-cutie',
      categoryId: 'poze-litografice',
      price: 240.00,
      description: 'Un cub ce prezintă 4 litofanii diferite (sau 3 și o ușă). O piesă centrală perfectă pentru birou, funcționează la baterie.',
      specs: {
        material: 'PLA + Componente Electronice',
        dimensiuni: '12cm x 12cm x 12cm',
        baterie: 'USB Inclus',
      },
      inStock: true,
      isCustomizable: false,
      imageUrl: 'https://images.unsplash.com/photo-1510255404179-c533e4612330?auto=format&fit=crop&q=80&w=800',
      sortOrder: 2,
    },
    {
      id: 'tablou-fire-portret',
      name: 'String Art: Portret',
      slug: 'tablou-fire-portret',
      categoryId: 'tablouri-fire',
      price: 350.00,
      description: 'Un portret realizat dintr-un singur fir continuu pe un cadru de aluminiu printat 3D. Generat algoritmic pentru precizie uimitoare.',
      specs: {
        cadru: 'Aluminiu',
        fir: 'Bumbac rezistent, culoare negră',
        diametru: '50cm',
        numar_pini: 250,
      },
      inStock: true,
      isCustomizable: false,
      imageUrl: 'https://images.unsplash.com/photo-1551103782-8ab07afd45c1?auto=format&fit=crop&q=80&w=800',
      sortOrder: 1,
    },
    {
      id: 'tablou-fire-monument',
      name: 'String Art: Geometric/Logo',
      slug: 'tablou-fire-monument',
      categoryId: 'tablouri-fire',
      price: 450.00,
      description: 'Reproducem un logo, un patern geometric sau o cladire emblematica printr-o rețea complexă de fire. Design la comandă.',
      specs: {
        cadru: 'Lemn sau Aluminiu la alegere',
        fir: 'Culori multiple disponibile',
        diametru: 'Până la 80cm',
        numar_pini: 300,
      },
      inStock: true,
      isCustomizable: false,
      imageUrl: 'https://images.unsplash.com/photo-1506484381205-f7945653044d?auto=format&fit=crop&q=80&w=800',
      sortOrder: 2,
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { id: product.id },
      update: product,
      create: product,
    });
    console.log(`  ✅ Product: ${product.name}`);
  }

  // ── Admin User ───────────────────────────────────────────────────────────────
  const adminPasswordHash = await bcrypt.hash('admin_password_change_me', 12);
  await prisma.user.upsert({
    where: { email: 'admin@forge3d.ro' },
    update: {},
    create: {
      email: 'admin@forge3d.ro',
      passwordHash: adminPasswordHash,
      name: 'Admin Forge3D',
      role: 'ADMIN',
    },
  });
  console.log('  ✅ Admin user: admin@forge3d.ro');

  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
