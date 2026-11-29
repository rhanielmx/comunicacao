import { Lock } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

/** Estado de permissão: somente ADMIN cadastra ou edita a equipe. */
export function TeamAccessDenied() {
  return (
    <StateScreen
      icon={Lock}
      tone="warn"
      title="Você não pode alterar a equipe"
      description="A consulta está liberada, mas cadastrar pessoas, mudar papéis ou redefinir senhas é exclusivo da administração."
      primary={
        <Button asChild>
          <Link href="/equipe">Voltar para equipe</Link>
        </Button>
      }
      secondary={{ href: "/dashboard", label: "Voltar ao dashboard" }}
    />
  );
}
