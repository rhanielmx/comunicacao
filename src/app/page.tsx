import { redirect } from "next/navigation";

// A rota só redireciona: não há shell estático para validar.
export const instant = false;

export default function HomePage() {
  redirect("/dashboard");
}
