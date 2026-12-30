
import prisma from "./config/db.js";

const date = (value: string) =>
  new Date(`${value}T00:00:00.000Z`);

async function main() {

  console.log("Starting seed...");
  await prisma.$connect();
  console.log("Database connected!");

  // 1. Create services
const services = [
  { code: "POLICE_CERT", name: "Police Certificate", targetWorkingDays: 10 },
  { code: "APOSTILLE", name: "Apostille", targetWorkingDays: 7 },
  { code: "FINGERPRINT", name: "Fingerprint", targetWorkingDays: 3 }
];


  const serviceIds: Record<string, string> = {};

  for (const service of services) {
    const saved = await prisma.service.upsert({
      where: { code: service.code },
      update: service,
      create: service
    });

    serviceIds[service.code] = saved.id;
  }

  console.log("Services inserted successfully!");

  // 2. Sample orders
  const orders = [
    {
      reference: "PT-1001",
      customerName: "Asha Menon",
      customerEmail: "asha.menon@example.com",
      serviceCode: "POLICE_CERT",
      receivedOn: "2026-12-24",
      stage: "SUBMITTED",
      stageSince: "2026-12-30"
    },
    {
      reference: "PT-1002",
      customerName: "Daniel Okoro",
      customerEmail: "daniel.okoro@example.com",
      serviceCode: "APOSTILLE",
      receivedOn: "2026-12-31",
      stage: "DOCS_CHECKED",
      stageSince: "2027-01-04",
      neededBy: "2027-01-13"
    },
    {
      reference: "PT-1003",
      customerName: "Mei Tanaka",
      customerEmail: "Mei.Tanaka@Example.com ",
      serviceCode: "FINGERPRINT",
      receivedOn: "2027-01-07",
      stage: "RECEIVED",
      stageSince: "2027-01-07"
    },
    {
      reference: "PT-1004",
      customerName: "Lucas Pereira",
      customerEmail: "lucas.pereira@example.com",
      serviceCode: "POLICE_CERT",
      receivedOn: "2027-01-04",
      stage: "ON_HOLD",
      stageSince: "2027-01-06",
      heldFrom: "RECEIVED",
      holdReason: "Passport scan unreadable"
    },
    {
      reference: "PT-1005",
      customerName: "Sara Haddad",
      customerEmail: "sara.haddad@example.com",
      serviceCode: "APOSTILLE",
      receivedOn: "2026-12-21",
      stage: "DELIVERED",
      stageSince: "2027-01-05"
    },
    {
      reference: "PT-1006",
      customerName: "Tom Becker",
      customerEmail: "tom.becker@example.com",
      serviceCode: "POLICE_CERT",
      receivedOn: "2027-01-02",
      stage: "SUBMITTED",
      stageSince: "2027-01-08",
      neededBy: "2027-01-29"
    },
    {
      reference: "PT-1007",
      customerName: "Priya Nair",
      customerEmail: "priya.nair@example.com",
      serviceCode: "FINGERPRINT",
      receivedOn: "2027-01-08",
      stage: "RECEIVED",
      stageSince: "2027-01-08",
      neededBy: "2027-01-12"
    },
    {
      reference: "PT-1008",
      customerName: "Priya Nair",
      customerEmail: "priya.nair@example.com",
      serviceCode: "FINGERPRINT",
      receivedOn: "2027-01-08",
      stage: "RECEIVED",
      stageSince: "2027-01-08",
      neededBy: "2027-01-12"
    },
    {
      reference: "PT-1009",
      customerName: "Owen Clarke",
      customerEmail: "owen.clarke@example.com",
      serviceCode: "POLICE_CERT",
      receivedOn: "2026-12-23",
      stage: "ON_HOLD",
      stageSince: "2026-12-29",
      neededBy: "2027-01-20",
      heldFrom: "DOCS_CHECKED",
      holdReason: "Reason not recorded in source data"
    },
    {
      reference: "PT-1010",
      customerName: "Elif Kaya",
      customerEmail: "elif.kaya@example.com",
      serviceCode: "APOSTILLE",
      receivedOn: "2026-12-30",
      stage: "ISSUED",
      stageSince: "2027-01-08"
    },
    {
      reference: "PT-1011",
      customerName: "Noah Fischer",
      customerEmail: "noah.fischer@example.com",
      serviceCode: "POLICE_CERT",
      receivedOn: "2027-01-08",
      stage: "RECEIVED",
      stageSince: "2027-01-08",
      neededBy: "2027-01-14"
    },
    {
      reference: "PT-1012",
      customerName: "Grace Mwangi",
      customerEmail: "grace.mwangi@example.com",
      serviceCode: "FINGERPRINT",
      receivedOn: "2027-01-05",
      stage: "DOCS_CHECKED",
      stageSince: "2027-01-06"
    }
  ];

 // 3. Insert orders and their initial history
for (const order of orders) {
  const {
    serviceCode,
    neededBy,
    ...orderData
  } = order;

  // Get the corresponding service ID
  const serviceId = serviceIds[serviceCode];

  if (!serviceId) {
    throw new Error(`Service not found: ${serviceCode}`);
  }

  console.log(`Inserting order: ${order.reference}`);

  await prisma.order.upsert({
    where: { reference: order.reference },
    update: {},
    create: {
      ...orderData,
      customerEmail: order.customerEmail.trim().toLowerCase(),
      receivedOn: date(order.receivedOn),
      stageSince: date(order.stageSince),
      neededBy: neededBy ? date(neededBy) : null,
      serviceId,
      history: {
        create: {
          action: "ORDER_IMPORTED",
          toStage: order.stage,
          reason: "Initial sample data import",
          staffName: "System"
        }
      }
    }
  });
}

console.log("Services and 12 sample orders inserted successfully!");

}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
