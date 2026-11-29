import { FileQuestion } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

export default function RequestNotFound() {
  return (
    <StateScreen
      icon={FileQuestion}
      tone="danger"
      title="Solicitação não encontrada"
      description="O código pode ter mudado ou o registro não existe mais."
      primary={
        <Button asChild>
          <Link href="/solicitacoes">Voltar para solicitações</Link>
        </Button>
      }
      secondary={{ href: "/dashboard", label: "Voltar ao dashboard" }}
    />
  );
}
