import { FileText } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@/auth";
import { RequestDetail } from "@/components/requests/request-detail";
import type { RequestFormValues } from "@/components/requests/request-form";
import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";
import { canMutateRequests } from "@/lib/services/permissions";
import {
  getRequest,
  isRequestOverdue,
  isRequestOnlyTitle,
  listRequestFormOptions,
} from "@/lib/services/requests";
import { listTemplateSuggestions } from "@/lib/services/templates";

// Cálculo de atraso usa new Date(): renderização por requisição.
export const instant = false;

type SearchParams = Record<string, string | string[] | undefined>;

export default async function RequestDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  await connection();

  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;
  const [request, options] = await Promise.all([
    getRequest(id),
    listRequestFormOptions(),
  ]);
  if (!request) notFound();

  const templateSuggestions = await listTemplateSuggestions({
    title: request.title,
    materialType: request.materialType,
  });
  const canMutate = canMutateRequests(session.user.role);
  const query = await searchParams;
  const openEdit = (
    Array.isArray(query.editar) ? query.editar[0] : query.editar
  ) === "1";

  if (isRequestOnlyTitle(request) && !openEdit) {
    return (
      <StateScreen
        icon={FileText}
        tone="empty"
        meta={request.code}
        title={request.title}
        description="Só o título foi preenchido. Tipo de material, prazo, responsável e observações continuam em branco e podem ser completados depois."
        primary={
          canMutate ? (
            <Button asChild>
              <Link href={`/solicitacoes/${id}?editar=1`}>
                Completar solicitação
              </Link>
            </Button>
          ) : undefined
        }
        secondary={{ href: "/solicitacoes", label: "Voltar para solicitações" }}
      />
    );
  }

  const values: RequestFormValues = {
    id: request.id,
    title: request.title,
    description: request.description ?? "",
    requesterName: request.requesterName,
    requesterContact: request.requesterContact ?? "",
    originChannel: request.originChannel,
    ministryId: request.ministryId ?? "",
    eventId: request.eventId ?? "",
    materialType: request.materialType,
    priority: request.priority,
    dueDate: request.dueDate ? request.dueDate.toISOString().slice(0, 10) : "",
    notes: request.notes ?? "",
    assigneeId: request.assigneeId ?? "",
    status: request.status,
  };

  return (
    <RequestDetail
      request={request}
      options={options}
      values={values}
      canMutate={canMutate}
      overdue={isRequestOverdue(request)}
      openEdit={openEdit}
      templateSuggestions={templateSuggestions}
    />
  );
}
