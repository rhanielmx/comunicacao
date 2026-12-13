import { NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  DOWNLOAD_URL_EXPIRATION_SECONDS,
  fileIdSchema,
} from "@/lib/schemas/files";
import { downloadUrlForFile } from "@/lib/services/files";
import { canDownloadFiles } from "@/lib/services/permissions";

/** Nunca devolve a URL privada: apenas redireciona para um link assinado curto. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Entre novamente." }, { status: 401 });
  }
  if (!canDownloadFiles(session.user.role)) {
    return NextResponse.json(
      { error: "Você não tem permissão para baixar arquivos." },
      { status: 403 },
    );
  }

  const { id } = await params;
  const parsed = fileIdSchema.safeParse({ id });
  if (!parsed.success) {
    return NextResponse.json({ error: "Arquivo inválido." }, { status: 400 });
  }

  try {
    const url = await downloadUrlForFile(
      parsed.data.id,
      DOWNLOAD_URL_EXPIRATION_SECONDS,
    );
    if (!url) {
      return NextResponse.json(
        { error: "Arquivo não encontrado." },
        { status: 404 },
      );
    }
    return NextResponse.redirect(url, {
      status: 302,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Falha ao gerar download assinado", error);
    return NextResponse.json(
      { error: "Não foi possível abrir o arquivo." },
      { status: 500 },
    );
  }
}
