import { PrismaClient, NotificationChannel, NotificationStatus, OrderStatus, PaymentStatus, ProductStatus, Role, ShipmentStatus } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

const seedAdminId = 'seed-admin-user';
const seedCustomerId = 'seed-customer-user';
const seedCartId = 'seed-customer-cart';
const seedOrderId = 'seed-order-001';
const seedPaymentReference = 'seed-payment-ref-001';
const seedShipmentId = 'seed-shipment-001';

type SeedProductInput = {
  slug: string;
  name: string;
  description: string;
  priceAmount: number;
  deliveryFeeAmount: number;
  deliveryDays: number;
  categorySlug: string;
  imageUrl: string;
};

const products: SeedProductInput[] = [
  {
    slug: 'sac-trendy-mvp',
    name: 'Sac Trendy MVP',
    description: 'Sac tendance ideal pour le catalogue initial de SenegaBuy.',
    priceAmount: 4500,
    deliveryFeeAmount: 500,
    deliveryDays: 14,
    categorySlug: 'sacs',
    imageUrl: 'https://placehold.co/800x800?text=Sac+Trendy',
  },
  {
    slug: 'bracelet-elegance',
    name: 'Bracelet Elegance',
    description: 'Bijou simple et premium pour tester le flux de commande.',
    priceAmount: 2500,
    deliveryFeeAmount: 300,
    deliveryDays: 12,
    categorySlug: 'bijoux',
    imageUrl: 'https://placehold.co/800x800?text=Bracelet',
  },
  {
    slug: 'robe-ethnique-chic',
    name: 'Robe Ethnique Chic',
    description: 'Produit mode pour valider les variantes du catalogue.',
    priceAmount: 8500,
    deliveryFeeAmount: 700,
    deliveryDays: 16,
    categorySlug: 'vetements',
    imageUrl: 'https://placehold.co/800x800?text=Robe',
  },
];

async function main(): Promise<void> {
  const adminPhone = process.env.DEFAULT_ADMIN_PHONE ?? '+221700000000';
  const adminFirstName = process.env.DEFAULT_ADMIN_FIRST_NAME ?? 'Admin';
  const adminLastName = process.env.DEFAULT_ADMIN_LAST_NAME ?? 'SenegaBuy';

  const admin = await prisma.user.upsert({
    where: { phone: adminPhone },
    update: { id: seedAdminId, role: Role.ADMIN, isActive: true, firstName: adminFirstName, lastName: adminLastName },
    create: {
      id: seedAdminId,
      phone: adminPhone,
      firstName: adminFirstName,
      lastName: adminLastName,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  const customer = await prisma.user.upsert({
    where: { phone: '+221771234567' },
    update: {
      id: seedCustomerId,
      firstName: 'Awa',
      lastName: 'Diop',
      email: 'awa.diop@example.com',
      role: Role.USER,
      isActive: true,
    },
    create: {
      id: seedCustomerId,
      phone: '+221771234567',
      firstName: 'Awa',
      lastName: 'Diop',
      email: 'awa.diop@example.com',
      role: Role.USER,
      isActive: true,
    },
  });

  const categories = [
    { name: 'Accessoires femmes', slug: 'accessoires-femmes' },
    { name: 'Sacs', slug: 'sacs' },
    { name: 'Bijoux', slug: 'bijoux' },
    { name: 'Vetements', slug: 'vetements' },
    { name: 'Cosmetiques', slug: 'cosmetiques' },
  ];

  const categoryBySlug = new Map<string, { id: string; slug: string; name: string }>();
  for (const category of categories) {
    const created = await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name, isActive: true },
      create: {
        name: category.name,
        slug: category.slug,
        isActive: true,
      },
    });
    categoryBySlug.set(category.slug, created);
  }

  const relayPoint = await prisma.relayPoint.upsert({
    where: { id: 'seed-relay-point' },
    update: {},
    create: {
      id: 'seed-relay-point',
      name: 'Point Relais Dakar Plateau',
      city: 'Dakar',
      address: 'Plateau, Dakar, Senegal',
      phone: '+221770000000',
      isActive: true,
    },
  });

  const seededProducts = [] as Array<{ id: string; slug: string; priceAmount: number; deliveryFeeAmount: number; name: string }>;
  for (const product of products) {
    const category = categoryBySlug.get(product.categorySlug);
    if (!category) {
      throw new Error(`Missing category for slug ${product.categorySlug}`);
    }

    const created = await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        name: product.name,
        description: product.description,
        priceAmount: product.priceAmount,
        deliveryFeeAmount: product.deliveryFeeAmount,
        deliveryDays: product.deliveryDays,
        status: ProductStatus.ACTIVE,
        isAvailable: true,
        categoryId: category.id,
        images: {
          deleteMany: {},
          create: [{ url: product.imageUrl, position: 0 }],
        },
      },
      create: {
        name: product.name,
        slug: product.slug,
        description: product.description,
        priceAmount: product.priceAmount,
        deliveryFeeAmount: product.deliveryFeeAmount,
        deliveryDays: product.deliveryDays,
        status: ProductStatus.ACTIVE,
        isAvailable: true,
        categoryId: category.id,
        images: {
          create: [{ url: product.imageUrl, position: 0 }],
        },
      },
    });

    seededProducts.push(created);
  }

  const cart = await prisma.cart.upsert({
    where: { userId: customer.id },
    update: {},
    create: { id: seedCartId, userId: customer.id },
  });

  await prisma.cartItem.upsert({
    where: {
      cartId_productId: {
        cartId: cart.id,
        productId: seededProducts[0].id,
      },
    },
    update: { quantity: 2, unitAmount: seededProducts[0].priceAmount },
    create: {
      cartId: cart.id,
      productId: seededProducts[0].id,
      quantity: 2,
      unitAmount: seededProducts[0].priceAmount,
    },
  });

  const orderTotalAmount = seededProducts[0].priceAmount * 2 + seededProducts[0].deliveryFeeAmount;

  const order = await prisma.order.upsert({
    where: { id: seedOrderId },
    update: {
      status: OrderStatus.VALIDATED,
      relayPointId: relayPoint.id,
      totalAmount: orderTotalAmount,
      deliveryFeeAmount: seededProducts[0].deliveryFeeAmount,
      note: 'Commande de demonstration pour le MVP SenegaBuy',
    },
    create: {
      id: seedOrderId,
      userId: customer.id,
      relayPointId: relayPoint.id,
      status: OrderStatus.VALIDATED,
      totalAmount: orderTotalAmount,
      deliveryFeeAmount: seededProducts[0].deliveryFeeAmount,
      note: 'Commande de demonstration pour le MVP SenegaBuy',
      items: {
        create: [
          {
            productId: seededProducts[0].id,
            productName: seededProducts[0].name,
            unitAmount: seededProducts[0].priceAmount,
            quantity: 2,
            totalAmount: seededProducts[0].priceAmount * 2,
          },
        ],
      },
      shipment: {
        create: {
          id: seedShipmentId,
          trackingCode: 'SB-SEED-0001',
          relayPointId: relayPoint.id,
          status: ShipmentStatus.PENDING,
        },
      },
    },
  });

  const payment = await prisma.payment.upsert({
    where: { reference: seedPaymentReference },
    update: {
      orderId: order.id,
      provider: 'Wave',
      status: PaymentStatus.PAID,
      amount: order.totalAmount,
      meta: { seed: true, method: 'number' },
    },
    create: {
      orderId: order.id,
      provider: 'Wave',
      reference: seedPaymentReference,
      status: PaymentStatus.PAID,
      amount: order.totalAmount,
      meta: { seed: true, method: 'number' },
    },
  });

  await prisma.shipment.upsert({
    where: { orderId: order.id },
    update: {
      relayPointId: relayPoint.id,
      status: ShipmentStatus.AVAILABLE,
      shippedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      arrivedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    },
    create: {
      orderId: order.id,
      relayPointId: relayPoint.id,
      status: ShipmentStatus.AVAILABLE,
      trackingCode: 'SB-SEED-0001-B',
      shippedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      arrivedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: customer.id,
        title: 'Commande validee',
        body: 'Votre commande de demonstration a ete validee.',
        channel: NotificationChannel.SMS,
        status: NotificationStatus.SENT,
        metadata: { seed: true, orderId: order.id },
      },
      {
        userId: customer.id,
        title: 'Paiement confirme',
        body: 'Le paiement Wave de demonstration a ete confirme.',
        channel: NotificationChannel.PUSH,
        status: NotificationStatus.READ,
        readAt: new Date(),
        metadata: { seed: true, paymentId: payment.id },
      },
    ],
    skipDuplicates: true,
  });

  const secretToken = await hash('seed-refresh-token', 10);
  await prisma.refreshToken.upsert({
    where: { id: 'seed-refresh-token-id' },
    update: {},
    create: {
      id: 'seed-refresh-token-id',
      tokenHash: secretToken,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      userId: admin.id,
    },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
