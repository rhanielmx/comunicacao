import { NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  ALLOWED_FILE_MIME_TYPES,
  isPathnameForUpload,
  MAX_FILE_SIZE_BYTES,
  uploadClientPayloadSchema,
  uploadEventSchema,
} from "@/lib/schemas/files";
import { canMutateFiles } from "@/lib/services/permissions";
import { handleClientUpload, type HandleUploadBody } from "@/lib/storage";

function tokenConstraints() {
  return {
    allowedContentTypes: [...ALLOWED_FILE_MIME_TYPES],
    maximumSizeInBytes: MAX_FILE_SIZE_BYTES,
    validUntil: Date.now() + 60 * 60 * 1000,
    addRandomSuffix: true,
  };
}

/** Apenas emite token de cliente; o arquivo vai direto do navegador ao Blob. */
export async function POST(request: Request) {
  let event;
  try {
    event = uploadEventSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }

  // O callback é verificado por assinatura pelo SDK; não altera o banco (D15).
  if (event.type === "blob.upload-completed") {
    try {
      const result = await handleClientUpload({
        request,
        body: event as unknown as HandleUploadBody,
        constraints: tokenConstraints(),
      });
      return NextResponse.json(result);
    } catch (error) {
      console.error("Falha no callback de upload", error);
      return NextResponse.json({ error: "Callback inválido." }, { status: 400 });
    }
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Entre novamente." }, { status: 401 });
  }
  if (!canMutateFiles(session.user.role)) {
    return NextResponse.json(
      { error: "Você não tem permissão para enviar arquivos." },
      { status: 403 },
    );
  }

  let clientPayload;
  try {
    clientPayload = uploadClientPayloadSchema.parse(
      JSON.parse(event.payload.clientPayload ?? ""),
    );
  } catch {
    return NextResponse.json({ error: "Dados do arquivo inválidos." }, { status: 400 });
  }

  if (!isPathnameForUpload(event.payload.pathname, clientPayload)) {
    return NextResponse.json({ error: "Destino do arquivo inválido." }, { status: 400 });
  }

  try {
    const result = await handleClientUpload({
      request,
      body: event as unknown as HandleUploadBody,
      constraints: tokenConstraints(),
      hooks: {
        onBeforeGenerateToken: async () => ({
          tokenPayload: JSON.stringify(clientPayload),
        }),
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error("Falha ao gerar token de upload", error);
    return NextResponse.json(
      { error: "Não foi possível iniciar o envio." },
      { status: 500 },
    );
  }
}
