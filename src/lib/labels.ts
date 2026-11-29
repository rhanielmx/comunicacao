import type {
  ActivityAction,
  FileKind,
  MaterialType,
  OriginChannel,
  Priority,
  RequestStatus,
  Role,
  UserFunction,
} from "@prisma/client";

/** Traduções para a interface. Código, campos e enums permanecem em inglês. */

export const requestStatusLabels: Record<RequestStatus, string> = {
  RECEBIDO: "Recebido",
  AGUARDANDO_INFORMACOES: "Aguardando informações",
  PLANEJADO: "Planejado",
  EM_PRODUCAO: "Em produção",
  EM_REVISAO: "Em revisão",
  AJUSTES_SOLICITADOS: "Ajustes solicitados",
  PRONTO: "Pronto",
  PUBLICADO: "Publicado",
  CANCELADO: "Cancelado",
};

export const priorityLabels: Record<Priority, string> = {
  BAIXA: "Baixa",
  MEDIA: "Média",
  ALTA: "Alta",
  URGENTE: "Urgente",
};

export const materialTypeLabels: Record<MaterialType, string> = {
  ARTE: "Arte",
  APRESENTACAO: "Apresentação",
  VIDEO: "Vídeo",
  AVISO: "Aviso",
  FOTOGRAFIA: "Fotografia",
  PROJECAO: "Projeção",
  COBERTURA_MIDIA: "Cobertura de mídia",
  OUTROS: "Outros",
};

export const originChannelLabels: Record<OriginChannel, string> = {
  WHATSAPP: "WhatsApp",
  EMAIL: "E-mail",
  TELEFONE: "Telefone",
  PRESENCIAL: "Presencial",
  OUTROS: "Outros",
};

export const activityActionLabels: Record<ActivityAction, string> = {
  CREATE: "criou a solicitação",
  UPDATE: "atualizou",
  STATUS_CHANGE: "alterou o status",
  ASSIGN: "alterou o responsável",
  UPLOAD: "enviou um arquivo",
  DELETE: "excluiu",
  LOGIN: "entrou no sistema",
  PASSWORD_CHANGE: "alterou a senha",
};

export const fileKindLabels: Record<FileKind, string> = {
  ANEXO: "Anexo",
  FINAL: "Material final",
};

export const roleLabels: Record<Role, string> = {
  ADMIN: "Administração",
  EDITOR: "Edição",
  VIEWER: "Visualização",
};

export const userFunctionLabels: Record<UserFunction, string> = {
  COORDENACAO: "Coordenação",
  ARTE: "Arte",
  MIDIA: "Mídia",
  PROJECAO: "Projeção",
  VIDEO: "Vídeo",
};
