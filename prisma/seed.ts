import { PrismaClient } from "@prisma/client";

import { hashPassword } from "../src/lib/services/password";

const prisma = new PrismaClient();

const ministries = [
  { slug: "ump", name: "UMP" },
  { slug: "upa", name: "UPA" },
  { slug: "ministerio-infantil", name: "Ministério Infantil" },
  { slug: "saf", name: "SAF" },
  { slug: "uph", name: "UPH" },
  { slug: "adorar-te", name: "Adorar-Te" },
  { slug: "junta-diaconal", name: "Junta Diaconal" },
  { slug: "appeg", name: "APPeG" },
  { slug: "recepcao", name: "Recepção" },
];

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "ADMIN_EMAIL e ADMIN_PASSWORD são obrigatórios para o seed.",
    );
  }

  for (const ministry of ministries) {
    await prisma.ministry.upsert({
      where: { slug: ministry.slug },
      update: { name: ministry.name, active: true },
      create: ministry,
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const admin = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (admin) {
    await prisma.user.update({
      where: { id: admin.id },
      data: { role: "ADMIN", active: true, name: "Administrador" },
    });
    return;
  }

  await prisma.user.create({
    data: {
      name: "Administrador",
      email: normalizedEmail,
      passwordHash: await hashPassword(password),
      role: "ADMIN",
      functions: ["COORDENACAO"],
      mustChangePassword: true,
    },
  });
}

main()
  .then(() => console.log("Seed concluído: ministérios e ADMIN prontos."))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
