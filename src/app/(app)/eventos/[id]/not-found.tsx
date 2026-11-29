import { FileQuestion } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

export default function EventNotFound() {
  return (
    <StateScreen
      icon={FileQuestion}
      tone="danger"
      title="Evento não encontrado"
      description="O evento pode ter sido excluído ou o endereço mudou."
      primary={
        <Button asChild>
          <Link href="/eventos">Voltar para eventos</Link>
        </Button>
      }
      secondary={{ href: "/dashboard", label: "Voltar ao dashboard" }}
    />
  );
}
