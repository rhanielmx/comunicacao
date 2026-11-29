import {
  Prisma,
  PrismaClient,
  type ActivityAction,
  type MaterialType,
  type Role,
  type UserFunction,
} from "@prisma/client";

import { toDateOnly, todayISODate } from "../src/lib/dates";
import { hashPassword } from "../src/lib/services/password";

/**
 * Seed de demonstração — dados ricos para validar a interface.
 * Não substitui `seed.ts`: rode com `pnpm db:seed:demo`.
 * É idempotente (usa ids/códigos estáveis) e não cria `File` falso,
 * pois não existe blob real por trás dele.
 */

const prisma = new PrismaClient();
const DEMO_PASSWORD = "Demo@12345";
const DEMO_SEQUENCE_START = 901;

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

type DemoUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  functions: UserFunction[];
  active?: boolean;
};

const demoUsers: DemoUser[] = [
  {
    id: "demo-user-arte",
    name: "Ana Paula Lima",
    email: "ana.lima@igreja.local",
    role: "EDITOR",
    functions: ["ARTE", "COORDENACAO"],
  },
  {
    id: "demo-user-midia",
    name: "Rafael Souza",
    email: "rafael.souza@igreja.local",
    role: "EDITOR",
    functions: ["MIDIA", "PROJECAO"],
  },
  {
    id: "demo-user-video",
    name: "Pedro Henrique",
    email: "pedro.henrique@igreja.local",
    role: "EDITOR",
    functions: ["VIDEO"],
  },
  {
    id: "demo-user-viewer",
    name: "Camila Nunes",
    email: "camila.nunes@igreja.local",
    role: "VIEWER",
    functions: ["MIDIA"],
  },
  {
    id: "demo-user-inactive",
    name: "João Batista",
    email: "joao.batista@igreja.local",
    role: "VIEWER",
    functions: [],
    active: false,
  },
];

type DemoEvent = {
  id: string;
  title: string;
  dayOffset: number;
  time: string;
  ministrySlug: string;
  coordination: string;
  location: string;
  description: string;
};

const demoEvents: DemoEvent[] = [
  {
    id: "demo-event-01",
    title: "Culto Dominical · Celebração",
    dayOffset: 2,
    time: "19:30",
    ministrySlug: "ump",
    coordination: "Pr. Marcos Alves",
    location: "Santuário",
    description: "Culto regular com transmissão, projeção e cobertura fotográfica.",
  },
  {
    id: "demo-event-02",
    title: "Encontro de Jovens · UPA",
    dayOffset: 5,
    time: "19:00",
    ministrySlug: "upa",
    coordination: "Ana Paula Lima",
    location: "Salão Superior",
    description: "Encontro com louvor, apresentação e registro em vídeo.",
  },
  {
    id: "demo-event-03",
    title: "Batismo · Ministério Infantil",
    dayOffset: 7,
    time: "10:00",
    ministrySlug: "ministerio-infantil",
    coordination: "Equipe do Ministério Infantil",
    location: "Piscina do templo",
    description: "Cerimônia de batismo com material impresso e cobertura.",
  },
  {
    id: "demo-event-04",
    title: "Conferência de Comunicação",
    dayOffset: 21,
    time: "08:00",
    ministrySlug: "appeg",
    coordination: "Rafael Souza",
    location: "Auditório",
    description: "Conferência interna da equipe de comunicação.",
  },
  {
    id: "demo-event-05",
    title: "Retiro da Junta Diaconal",
    dayOffset: 38,
    time: "09:00",
    ministrySlug: "junta-diaconal",
    coordination: "Diáconos",
    location: "Chácara Paraíso",
    description: "Retiro com programação, avisos e registro fotográfico.",
  },
  {
    id: "demo-event-06",
    title: "Culto de Ação de Graças",
    dayOffset: 56,
    time: "18:00",
    ministrySlug: "saf",
    coordination: "Pr. Marcos Alves",
    location: "Santuário",
    description: "Culto de ação de graças em família.",
  },
  {
    id: "demo-event-07",
    title: "Visita às famílias · UPH",
    dayOffset: -4,
    time: "15:00",
    ministrySlug: "uph",
    coordination: "Equipe UPH",
    location: "Bairro Jardim das Oliveiras",
    description: "Visitas pastoral com registro em vídeo — prazo já vencido.",
  },
  {
    id: "demo-event-08",
    title: "Campanha evangelística · Adorar-Te",
    dayOffset: -12,
    time: "16:00",
    ministrySlug: "adorar-te",
    coordination: "Equipe Adorar-Te",
    location: "Praça Central",
    description: "Campanha encerrada, com materiais já publicados.",
  },
  {
    id: "demo-event-09",
    title: "Reunião de líderes · Recepção",
    dayOffset: 1,
    time: "19:00",
    ministrySlug: "recepcao",
    coordination: "Recepção",
    location: "Sala 2",
    description: "Evento próximo sem nenhuma solicitação vinculada.",
  },
  {
    id: "demo-event-10",
    title: "Semana Santa · Prelúdio",
    dayOffset: 64,
    time: "20:00",
    ministrySlug: "ump",
    coordination: "Pr. Marcos Alves",
    location: "Santuário",
    description: "Programação distante, sem solicitação aberta por enquanto.",
  },
];

type DemoRequest = {
  id: string;
  sequence: number;
  title: string;
  description: string;
  materialType:
    | "ARTE"
    | "APRESENTACAO"
    | "VIDEO"
    | "AVISO"
    | "FOTOGRAFIA"
    | "PROJECAO"
    | "COBERTURA_MIDIA"
    | "OUTROS";
  status:
    | "RECEBIDO"
    | "AGUARDANDO_INFORMACOES"
    | "PLANEJADO"
    | "EM_PRODUCAO"
    | "EM_REVISAO"
    | "AJUSTES_SOLICITADOS"
    | "PRONTO"
    | "PUBLICADO"
    | "CANCELADO";
  priority: "BAIXA" | "MEDIA" | "ALTA" | "URGENTE";
  dueOffset?: number;
  completedOffset?: number;
  requesterName: string;
  requesterContact?: string;
  originChannel: "WHATSAPP" | "EMAIL" | "TELEFONE" | "PRESENCIAL" | "OUTROS";
  notes?: string;
  assigneeEmail?: string;
  createdByEmail?: string;
  eventId?: string;
  ministrySlug?: string;
};

type DemoTemplate = {
  id: string;
  name: string;
  category: string;
  materialType: MaterialType;
  canvaUrl: string;
  notes?: string;
  ministrySlug?: string;
  active?: boolean;
};

/** Modelos link-only para validar catálogo, filtros e sugestões no detalhe. */
const demoTemplates: DemoTemplate[] = [
  {
    id: "demo-template-01",
    name: "Arte para culto",
    category: "Culto",
    materialType: "ARTE",
    canvaUrl: "https://www.canva.com/design/DAGdemo-culto/view",
    notes: "Troque a data, o tema e o pregador.",
    ministrySlug: "ump",
  },
  {
    id: "demo-template-02",
    name: "Arte para redes sociais",
    category: "Redes sociais",
    materialType: "ARTE",
    canvaUrl: "https://www.canva.com/design/DAGdemo-redes/view",
    notes: "Atualize o texto, a data e a chamada.",
  },
  {
    id: "demo-template-03",
    name: "Boletim · culto",
    category: "Culto",
    materialType: "AVISO",
    canvaUrl: "https://www.canva.com/design/DAGdemo-boletim/view",
    notes: "Revise o programa, os avisos e a escala.",
    ministrySlug: "ump",
  },
  {
    id: "demo-template-04",
    name: "Apresentação de jovens",
    category: "Apresentação",
    materialType: "APRESENTACAO",
    canvaUrl: "https://www.canva.com/design/DAGdemo-jovens/view",
    notes: "Substitua os textos e as imagens do encontro.",
    ministrySlug: "upa",
  },
  {
    id: "demo-template-05",
    name: "Vídeo de testemunho",
    category: "Vídeo",
    materialType: "VIDEO",
    canvaUrl: "https://www.canva.com/design/DAGdemo-video/view",
    notes: "Ajuste o nome, o depoimento e a chamada final.",
  },
  {
    id: "demo-template-06",
    name: "Cobertura fotográfica",
    category: "Fotografia",
    materialType: "FOTOGRAFIA",
    canvaUrl: "https://www.canva.com/design/DAGdemo-fotos/view",
    notes: "Troque as fotos e a legenda do álbum.",
  },
  {
    id: "demo-template-07",
    name: "Slides de projeção",
    category: "Projeção",
    materialType: "PROJECAO",
    canvaUrl: "https://www.canva.com/design/DAGdemo-projecao/view",
    notes: "Atualize a letra, a data e a sequência de slides.",
    ministrySlug: "uph",
  },
  {
    id: "demo-template-08",
    name: "Aviso de escala",
    category: "Avisos",
    materialType: "AVISO",
    canvaUrl: "https://www.canva.com/design/DAGdemo-escala/view",
    notes: "Mude a semana, os nomes e o contato.",
  },
  {
    id: "demo-template-09",
    name: "Modelo antigo de culto",
    category: "Arquivo",
    materialType: "ARTE",
    canvaUrl: "https://www.canva.com/design/DAGdemo-antigo/view",
    notes: "Modelo desativado, mantido só para histórico.",
    active: false,
  },
];

const demoRequests: DemoRequest[] = [
  {
    id: "demo-request-01",
    sequence: 901,
    title: "Arte do culto de celebração",
    description: "Arte para redes sociais e slide de abertura do culto.",
    materialType: "ARTE",
    status: "PUBLICADO",
    priority: "ALTA",
    dueOffset: 0,
    completedOffset: -1,
    requesterName: "Secretaria da UMP",
    requesterContact: "(85) 3333-1001",
    originChannel: "WHATSAPP",
    assigneeEmail: "ana.lima@igreja.local",
    eventId: "demo-event-01",
    ministrySlug: "ump",
  },
  {
    id: "demo-request-02",
    sequence: 902,
    title: "Vídeo de abertura do culto",
    description: "Vídeo curto com chamada para o tema do culto.",
    materialType: "VIDEO",
    status: "EM_PRODUCAO",
    priority: "URGENTE",
    dueOffset: 1,
    requesterName: "Pr. Marcos Alves",
    originChannel: "EMAIL",
    notes: "Aguardando aprovação da narração.",
    assigneeEmail: "pedro.henrique@igreja.local",
    eventId: "demo-event-01",
    ministrySlug: "ump",
  },
  {
    id: "demo-request-03",
    sequence: 903,
    title: "Arte do tema · versão final",
    description: "Arte já produzida, em revisão final, sem material entregue no sistema.",
    materialType: "ARTE",
    status: "EM_REVISAO",
    priority: "ALTA",
    dueOffset: 1,
    requesterName: "Ana Paula Lima",
    originChannel: "PRESENCIAL",
    notes: "Ajustar contraste do título antes de publicar.",
    assigneeEmail: "ana.lima@igreja.local",
    createdByEmail: "rafael.souza@igreja.local",
    eventId: "demo-event-01",
    ministrySlug: "ump",
  },
  {
    id: "demo-request-04",
    sequence: 904,
    title: "Apresentação do encontro de jovens",
    description: "Apresentação com a programação do encontro e chamadas para o louvor.",
    materialType: "APRESENTACAO",
    status: "EM_REVISAO",
    priority: "MEDIA",
    dueOffset: 4,
    requesterName: "Líderança da UPA",
    originChannel: "WHATSAPP",
    assigneeEmail: "rafael.souza@igreja.local",
    eventId: "demo-event-02",
    ministrySlug: "upa",
  },
  {
    id: "demo-request-05",
    sequence: 905,
    title: "Fotos do encontro de jovens",
    description: "Cobertura fotográfica completa do evento.",
    materialType: "FOTOGRAFIA",
    status: "RECEBIDO",
    priority: "BAIXA",
    dueOffset: 5,
    requesterName: "Ana Paula Lima",
    originChannel: "WHATSAPP",
    notes: "Pedido sem responsável definido — dispara alerta de SEM RESPONSÁVEL.",
    eventId: "demo-event-02",
    ministrySlug: "upa",
  },
  {
    id: "demo-request-06",
    sequence: 906,
    title: "Vídeo do batismo",
    description: "Registro em vídeo da cerimônia e entrevistas curtas.",
    materialType: "VIDEO",
    status: "PRONTO",
    priority: "MEDIA",
    dueOffset: 6,
    completedOffset: -1,
    requesterName: "Ministério Infantil",
    originChannel: "TELEFONE",
    assigneeEmail: "pedro.henrique@igreja.local",
    eventId: "demo-event-03",
    ministrySlug: "ministerio-infantil",
  },
  {
    id: "demo-request-07",
    sequence: 907,
    title: "Convite visual do batismo",
    description: "Convite para as famílias e cartaz de boas-vindas.",
    materialType: "ARTE",
    status: "PUBLICADO",
    priority: "BAIXA",
    dueOffset: 7,
    completedOffset: -2,
    requesterName: "Ministério Infantil",
    originChannel: "EMAIL",
    assigneeEmail: "ana.lima@igreja.local",
    eventId: "demo-event-03",
    ministrySlug: "ministerio-infantil",
  },
  {
    id: "demo-request-08",
    sequence: 908,
    title: "Projeção da conferência",
    description: "Slides de abertura, intervalo e encerramento.",
    materialType: "PROJECAO",
    status: "PLANEJADO",
    priority: "ALTA",
    dueOffset: 14,
    requesterName: "Rafael Souza",
    originChannel: "PRESENCIAL",
    assigneeEmail: "rafael.souza@igreja.local",
    eventId: "demo-event-04",
    ministrySlug: "appeg",
  },
  {
    id: "demo-request-09",
    sequence: 909,
    title: "Cobertura da conferência",
    description: "Fotos e vídeos das palestras para posterior publicação.",
    materialType: "COBERTURA_MIDIA",
    status: "RECEBIDO",
    priority: "MEDIA",
    dueOffset: 18,
    requesterName: "APPeG",
    originChannel: "EMAIL",
    assigneeEmail: "rafael.souza@igreja.local",
    eventId: "demo-event-04",
    ministrySlug: "appeg",
  },
  {
    id: "demo-request-10",
    sequence: 910,
    title: "Material do retiro diaconal",
    description: "Aguardando lista de nomes e programação para produzir o material.",
    materialType: "OUTROS",
    status: "AGUARDANDO_INFORMACOES",
    priority: "MEDIA",
    dueOffset: 30,
    requesterName: "Junta Diaconal",
    originChannel: "TELEFONE",
    notes: "Dependência externa: lista de participantes.",
    assigneeEmail: "ana.lima@igreja.local",
    eventId: "demo-event-05",
    ministrySlug: "junta-diaconal",
  },
  {
    id: "demo-request-11",
    sequence: 911,
    title: "Aviso do culto de ação de graças",
    description: "Aviso simples para redes e mural da igreja.",
    materialType: "AVISO",
    status: "RECEBIDO",
    priority: "BAIXA",
    dueOffset: 45,
    requesterName: "SAF",
    originChannel: "OUTROS",
    assigneeEmail: "camila.nunes@igreja.local",
    eventId: "demo-event-06",
    ministrySlug: "saf",
  },
  {
    id: "demo-request-12",
    sequence: 912,
    title: "Vídeo das visitas pastorais",
    description: "Registro das visitas — pedido em produção com prazo vencido.",
    materialType: "VIDEO",
    status: "EM_PRODUCAO",
    priority: "ALTA",
    dueOffset: -3,
    requesterName: "UPH",
    originChannel: "WHATSAPP",
    notes: "Prazo vencido; aguardando entrevistas.",
    assigneeEmail: "pedro.henrique@igreja.local",
    eventId: "demo-event-07",
    ministrySlug: "uph",
  },
  {
    id: "demo-request-13",
    sequence: 913,
    title: "Arte da campanha de visitas",
    description: "Arte devolvida para ajustes, com prazo vencido.",
    materialType: "ARTE",
    status: "AJUSTES_SOLICITADOS",
    priority: "URGENTE",
    dueOffset: -5,
    requesterName: "UPH",
    originChannel: "EMAIL",
    notes: "Trocar a foto de capa e reduzir o texto.",
    assigneeEmail: "ana.lima@igreja.local",
    eventId: "demo-event-07",
    ministrySlug: "uph",
  },
  {
    id: "demo-request-14",
    sequence: 914,
    title: "Fotos da campanha evangelística",
    description: "Álbum completo da campanha já publicado.",
    materialType: "FOTOGRAFIA",
    status: "PUBLICADO",
    priority: "MEDIA",
    dueOffset: -10,
    completedOffset: -11,
    requesterName: "Adorar-Te",
    originChannel: "EMAIL",
    assigneeEmail: "rafael.souza@igreja.local",
    eventId: "demo-event-08",
    ministrySlug: "adorar-te",
  },
  {
    id: "demo-request-15",
    sequence: 915,
    title: "Apresentação da campanha",
    description: "Cancelada após mudança de formato do evento.",
    materialType: "APRESENTACAO",
    status: "CANCELADO",
    priority: "BAIXA",
    dueOffset: -9,
    requesterName: "Adorar-Te",
    originChannel: "PRESENCIAL",
    notes: "Cancelada pelo solicitante.",
    eventId: "demo-event-08",
    ministrySlug: "adorar-te",
  },
  {
    id: "demo-request-16",
    sequence: 916,
    title: "Arte avulsa · convite aberto",
    description: "Solicitação sem evento vinculado e com prazo vencido.",
    materialType: "ARTE",
    status: "RECEBIDO",
    priority: "ALTA",
    dueOffset: -2,
    requesterName: "Recepção",
    originChannel: "WHATSAPP",
    notes: "Sem evento e sem responsável.",
  },
  {
    id: "demo-request-17",
    sequence: 917,
    title: "Vídeo de testemunho",
    description: "Solicitação avulsa em produção, sem evento vinculado.",
    materialType: "VIDEO",
    status: "EM_PRODUCAO",
    priority: "MEDIA",
    dueOffset: 3,
    requesterName: "Camila Nunes",
    originChannel: "TELEFONE",
    assigneeEmail: "pedro.henrique@igreja.local",
  },
  {
    id: "demo-request-18",
    sequence: 918,
    title: "Aviso de escala da semana",
    description: "Solicitação avulsa já pronta, sem evento vinculado.",
    materialType: "AVISO",
    status: "PRONTO",
    priority: "BAIXA",
    dueOffset: 9,
    completedOffset: -1,
    requesterName: "Rafael Souza",
    originChannel: "PRESENCIAL",
    assigneeEmail: "ana.lima@igreja.local",
  },
];

const today = toDateOnly(todayISODate());

function dayDate(offset: number): Date {
  const value = new Date(today);
  value.setUTCDate(value.getUTCDate() + offset);
  return value;
}

function dayISO(offset: number): string {
  return dayDate(offset).toISOString().slice(0, 10);
}

/** America/Fortaleza não tem horário de verão: offset fixo de -03:00. */
function startsAt(offset: number, time: string): Date {
  return new Date(`${dayISO(offset)}T${time}:00-03:00`);
}

const requestYear = Number(
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Fortaleza",
    year: "numeric",
  }).format(new Date()),
);

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "ADMIN_EMAIL e ADMIN_PASSWORD são obrigatórios para o seed demo.",
    );
  }

  for (const ministry of ministries) {
    await prisma.ministry.upsert({
      where: { slug: ministry.slug },
      update: { name: ministry.name, active: true },
      create: ministry,
    });
  }

  for (const template of demoTemplates) {
    const ministry = template.ministrySlug
      ? await prisma.ministry.findUnique({
          where: { slug: template.ministrySlug },
          select: { id: true },
        })
      : null;

    await prisma.template.upsert({
      where: { id: template.id },
      update: {
        name: template.name,
        category: template.category,
        materialType: template.materialType,
        canvaUrl: template.canvaUrl,
        notes: template.notes ?? null,
        ministryId: ministry?.id ?? null,
        active: template.active ?? true,
      },
      create: {
        id: template.id,
        name: template.name,
        category: template.category,
        materialType: template.materialType,
        canvaUrl: template.canvaUrl,
        notes: template.notes ?? null,
        ministryId: ministry?.id ?? null,
        active: template.active ?? true,
      },
    });
  }

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN", active: true, name: "Administrador" },
    create: {
      name: "Administrador",
      email: adminEmail,
      passwordHash: await hashPassword(adminPassword),
      role: "ADMIN",
      functions: ["COORDENACAO"],
      mustChangePassword: true,
    },
  });

  const userIds = new Map<string, string>([[adminEmail, admin.id]]);
  const userNames = new Map<string, string>([[adminEmail, admin.name]]);

  for (const user of demoUsers) {
    const existing = await prisma.user.findUnique({
      where: { email: user.email },
      select: { id: true, name: true },
    });

    const saved = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            name: user.name,
            role: user.role,
            active: user.active ?? true,
            functions: user.functions,
            mustChangePassword: false,
          },
          select: { id: true, name: true },
        })
      : await prisma.user.create({
          data: {
            id: user.id,
            name: user.name,
            email: user.email,
            passwordHash: await hashPassword(DEMO_PASSWORD),
            role: user.role,
            functions: user.functions,
            active: user.active ?? true,
            mustChangePassword: false,
          },
          select: { id: true, name: true },
        });

    userIds.set(user.email, saved.id);
    userNames.set(user.email, saved.name);
  }

  for (const event of demoEvents) {
    const ministry = await prisma.ministry.findUnique({
      where: { slug: event.ministrySlug },
      select: { id: true },
    });

    await prisma.event.upsert({
      where: { id: event.id },
      update: {
        title: event.title,
        description: event.description,
        date: dayDate(event.dayOffset),
        startsAt: startsAt(event.dayOffset, event.time),
        location: event.location,
        coordination: event.coordination,
        ministryId: ministry?.id ?? null,
      },
      create: {
        id: event.id,
        title: event.title,
        description: event.description,
        date: dayDate(event.dayOffset),
        startsAt: startsAt(event.dayOffset, event.time),
        location: event.location,
        coordination: event.coordination,
        ministryId: ministry?.id ?? null,
      },
    });
  }

  for (const request of demoRequests) {
    const ministry = request.ministrySlug
      ? await prisma.ministry.findUnique({
          where: { slug: request.ministrySlug },
          select: { id: true },
        })
      : null;

    const assigneeId = request.assigneeEmail
      ? userIds.get(request.assigneeEmail) ?? null
      : null;
    const createdById = userIds.get(request.createdByEmail ?? adminEmail) ?? admin.id;
    const finalStatus = ["PRONTO", "PUBLICADO", "CANCELADO"].includes(
      request.status,
    );

    await prisma.request.upsert({
      where: { id: request.id },
      update: {
        code: `SIM-${requestYear}-${request.sequence}`,
        year: requestYear,
        title: request.title,
        description: request.description,
        materialType: request.materialType,
        status: request.status,
        priority: request.priority,
        dueDate:
          request.dueOffset === undefined ? null : dayDate(request.dueOffset),
        completedAt:
          finalStatus && request.completedOffset !== undefined
            ? dayDate(request.completedOffset)
            : null,
        requesterName: request.requesterName,
        requesterContact: request.requesterContact ?? null,
        originChannel: request.originChannel,
        notes: request.notes ?? null,
        assigneeId,
        createdById,
        ministryId: ministry?.id ?? null,
        eventId: request.eventId ?? null,
      },
      create: {
        id: request.id,
        code: `SIM-${requestYear}-${request.sequence}`,
        year: requestYear,
        title: request.title,
        description: request.description,
        materialType: request.materialType,
        status: request.status,
        priority: request.priority,
        dueDate:
          request.dueOffset === undefined ? null : dayDate(request.dueOffset),
        completedAt:
          finalStatus && request.completedOffset !== undefined
            ? dayDate(request.completedOffset)
            : null,
        requesterName: request.requesterName,
        requesterContact: request.requesterContact ?? null,
        originChannel: request.originChannel,
        notes: request.notes ?? null,
        assigneeId,
        createdById,
        ministryId: ministry?.id ?? null,
        eventId: request.eventId ?? null,
      },
    });

    const history: {
      action: ActivityAction;
      actorId: string;
      changes: { field: string; label: string; from: string | null; to: string | null }[];
    }[] = [
      { action: "CREATE", actorId: createdById, changes: [] },
    ];

    if (assigneeId && request.assigneeEmail) {
      history.push({
        action: "ASSIGN",
        actorId: admin.id,
        changes: [
          {
            field: "assigneeId",
            label: "Responsável",
            from: null,
            to: userNames.get(request.assigneeEmail) ?? "Equipe",
          },
        ],
      });
    }

    if (request.status !== "RECEBIDO") {
      history.push({
        action: "STATUS_CHANGE",
        actorId: assigneeId ?? admin.id,
        changes: [
          {
            field: "status",
            label: "Status",
            from: "RECEBIDO",
            to: request.status,
          },
        ],
      });
    }

    for (const entry of history) {
      await prisma.activity.upsert({
        where: { id: `demo-activity-${request.id}-${entry.action}` },
        update: { action: entry.action },
        create: {
          id: `demo-activity-${request.id}-${entry.action}`,
          action: entry.action,
          entityType: "Request",
          entityId: request.id,
          actorId: entry.actorId,
          requestId: request.id,
          ...(entry.changes.length > 0
            ? { metadata: { changes: entry.changes } as Prisma.InputJsonValue }
            : {}),
        },
      });
    }
  }

  const highestDemoSequence = Math.max(
    ...demoRequests.map((request) => request.sequence),
    DEMO_SEQUENCE_START,
  );
  const current = await prisma.sequence.findUnique({
    where: { year: requestYear },
  });

  await prisma.sequence.upsert({
    where: { year: requestYear },
    create: { year: requestYear, current: highestDemoSequence },
    update: {
      current: Math.max(current?.current ?? 0, highestDemoSequence),
    },
  });
}

main()
  .then(() => {
    console.log(
      `Seed demo concluído: ${demoUsers.length} usuários, ${demoEvents.length} eventos, ` +
        `${demoRequests.length} solicitações, ${demoTemplates.length} templates e histórico de atividades.`,
    );
    console.log(`Senha dos usuários demo: ${DEMO_PASSWORD} (sem troca obrigatória).`);
    console.log("Nenhum arquivo fictício foi criado: os downloads exigem upload real no Blob.");
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
