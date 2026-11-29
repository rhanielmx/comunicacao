import { FileKind, MaterialType } from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  blobPathnameSchema,
  buildUploadPathname,
  formatFileSize,
  isAllowedFileMimeType,
  isPathnameForRegistration,
  isPathnameForUpload,
  listFilesSchema,
  MAX_FILE_SIZE_BYTES,
  registerFileSchema,
  type UploadClientPayload,
} from "@/lib/schemas/files";

import { canDownloadFiles, canMutateFiles } from "./files-rules";

const validPayload: UploadClientPayload = {
  requestId: "request-1",
  kind: FileKind.ANEXO,
  filename: "Vídeo da cultura.pdf",
  mimeType: "application/pdf",
  size: 1024,
};

describe("regras de arquivos", () => {
  it("só ADMIN e EDITOR podem enviar ou excluir", () => {
    expect(canMutateFiles("ADMIN")).toBe(true);
    expect(canMutateFiles("EDITOR")).toBe(true);
    expect(canMutateFiles("VIEWER")).toBe(false);
  });

  it("qualquer papel autenticado pode baixar", () => {
    expect(canDownloadFiles("ADMIN")).toBe(true);
    expect(canDownloadFiles("EDITOR")).toBe(true);
    expect(canDownloadFiles("VIEWER")).toBe(true);
  });

  it("aceita apenas tipos de arquivo previstos", () => {
    expect(isAllowedFileMimeType("video/mp4")).toBe(true);
    expect(isAllowedFileMimeType("application/pdf")).toBe(true);
    expect(isAllowedFileMimeType("application/x-msdownload")).toBe(false);
  });

  it("monta um pathname estável por solicitação e tipo", () => {
    expect(buildUploadPathname("request-1", FileKind.FINAL, "Vídeo.mp4")).toBe(
      "requests/request-1/FINAL/Video.mp4",
    );
  });

  it("rejeita pathname de outro pedido ou tipo", () => {
    const pathname = buildUploadPathname(
      validPayload.requestId,
      validPayload.kind,
      validPayload.filename,
    );
    expect(isPathnameForUpload(pathname, validPayload)).toBe(true);
    expect(
      isPathnameForUpload(pathname, { ...validPayload, kind: FileKind.FINAL }),
    ).toBe(false);
    expect(
      isPathnameForUpload(pathname, { ...validPayload, requestId: "request-2" }),
    ).toBe(false);
    expect(isPathnameForUpload("outro/arquivo.pdf", validPayload)).toBe(false);
  });

  it("o pathname final com sufixo do Blob continua válido", () => {
    expect(
      blobPathnameSchema.safeParse("requests/request-1/ANEXO/arte-a1b2.pdf").success,
    ).toBe(true);
  });

  it("só aceita no registro arquivos do pedido, tipo e nome esperados", () => {
    const pathname = buildUploadPathname(
      validPayload.requestId,
      validPayload.kind,
      validPayload.filename,
    );
    const registration = {
      requestId: validPayload.requestId,
      kind: validPayload.kind,
      filename: validPayload.filename,
    };
    expect(isPathnameForRegistration({ ...registration, pathname })).toBe(true);
    expect(
      isPathnameForRegistration({
        ...registration,
        pathname: "requests/request-1/ANEXO/Video_da_cultura-a1b2.pdf",
      }),
    ).toBe(true);
    expect(
      isPathnameForRegistration({ ...registration, pathname: "anexos/arte.pdf" }),
    ).toBe(false);
    expect(
      isPathnameForRegistration({
        ...registration,
        pathname: "requests/request-1/FINAL/Video_da_cultura.pdf",
      }),
    ).toBe(false);
    expect(
      isPathnameForRegistration({
        ...registration,
        pathname: "requests/request-2/ANEXO/Video_da_cultura.pdf",
      }),
    ).toBe(false);
  });

  it("valida registro com tipo, tamanho e caminho corretos", () => {
    const input = {
      ...validPayload,
      pathname: buildUploadPathname(
        validPayload.requestId,
        validPayload.kind,
        validPayload.filename,
      ),
    };
    expect(registerFileSchema.safeParse(input).success).toBe(true);
    expect(
      registerFileSchema.safeParse({ ...input, size: MAX_FILE_SIZE_BYTES + 1 }).success,
    ).toBe(false);
    expect(
      registerFileSchema.safeParse({ ...input, mimeType: "text/html" }).success,
    ).toBe(false);
    expect(
      registerFileSchema.safeParse({ ...input, pathname: "anexos/arte.pdf" }).success,
    ).toBe(false);
  });

  it("filtros inválidos na URL são ignorados", () => {
    expect(
      listFilesSchema.parse({
        kind: "INVALIDO",
        materialType: "INVALIDO",
        ministryId: "",
      }),
    ).toEqual({});
    expect(
      listFilesSchema.parse({ kind: FileKind.FINAL, materialType: MaterialType.VIDEO }),
    ).toMatchObject({ kind: FileKind.FINAL, materialType: MaterialType.VIDEO });
  });

  it("formata tamanho em unidades legíveis", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2 KB");
    expect(formatFileSize(5 * 1024 * 1024)).toBe("5 MB");
  });
});
