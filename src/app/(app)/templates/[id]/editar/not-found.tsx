import { FileQuestion } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { StateScreen } from "@/components/ui/state-screen";

export default function TemplateNotFound() {
  return (
    <StateScreen
      icon={FileQuestion}
      tone="empty"
      title="Template não encontrado"
      description="Este modelo pode ter sido removido ou o link está desatualizado."
      primary={
        <Button asChild>
          <Link href="/templates">Voltar para templates</Link>
        </Button>
      }
      secondary={{ href: "/dashboard", label: "Voltar ao dashboard" }}
    />
  );
}
