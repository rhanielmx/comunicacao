import { UserRoundX } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

export default function TeamMemberNotFound() {
  return (
    <StateScreen
      icon={UserRoundX}
      tone="danger"
      title="Pessoa não encontrada"
      description="Este cadastro pode ter sido removido ou o endereço está incorreto."
      primary={
        <Button asChild>
          <Link href="/equipe">Voltar para equipe</Link>
        </Button>
      }
      secondary={{ href: "/dashboard", label: "Voltar ao dashboard" }}
    />
  );
}
