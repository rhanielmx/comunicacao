import { FileQuestion } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

export default function NotFound() {
  return (
    <StateScreen
      icon={FileQuestion}
      tone="danger"
      title="Página não encontrada"
      description="O endereço pode ter mudado ou não existe mais."
      primary={
        <Button asChild>
          <Link href="/dashboard">Ir para o dashboard</Link>
        </Button>
      }
      secondary={{ href: "/solicitacoes", label: "Ver solicitações" }}
    />
  );
}
