import { FileKind } from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  sanitizeFilename,
  uploadClientPayloadSchema,
} from "./files";

const validPayload = {
  requestId: "request-1",
  kind: FileKind.ANEXO,
  filename: "Vídeo da cultura.pdf",
  mimeType: "application/pdf",
  size: 1024,
};

describe("validações de upload", () => {
  it("aceita o payload completo", () => {
    expect(uploadClientPayloadSchema.safeParse(validPayload).success).toBe(true);
  });

  it("recusa tipo de arquivo fora da lista", () => {
    expect(
      uploadClientPayloadSchema.safeParse({
        ...validPayload,
        mimeType: "application/x-msdownload",
      }).success,
    ).toBe(false);
  });

  it("recusa tamanho zero, fracionado ou acima do limite", () => {
    expect(
      uploadClientPayloadSchema.safeParse({ ...validPayload, size: 0 }).success,
    ).toBe(false);
    expect(
      uploadClientPayloadSchema.safeParse({ ...validPayload, size: 10.5 }).success,
    ).toBe(false);
    expect(
      uploadClientPayloadSchema.safeParse({ ...validPayload, size: 101 * 1024 * 1024 })
        .success,
    ).toBe(false);
  });

  it("recusa pedido, nome ou tipo de arquivo vazios", () => {
    expect(
      uploadClientPayloadSchema.safeParse({ ...validPayload, requestId: "" }).success,
    ).toBe(false);
    expect(
      uploadClientPayloadSchema.safeParse({ ...validPayload, filename: "   " }).success,
    ).toBe(false);
    expect(
      uploadClientPayloadSchema.safeParse({ ...validPayload, kind: "OUTRO" }).success,
    ).toBe(false);
  });
});

describe("sanitização do nome", () => {
  it("remove acentos, separadores de caminho e caracteres especiais", () => {
    expect(sanitizeFilename("Vídeo da cultura.pdf")).toBe("Video_da_cultura.pdf");
    expect(sanitizeFilename("../../etc/passwd")).toBe("passwd");
  });

  it("mantém um nome seguro quando nada sobra", () => {
    expect(sanitizeFilename("...")).toBe("arquivo");
    expect(sanitizeFilename("")).toBe("arquivo");
  });
});
