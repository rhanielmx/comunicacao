import type { Metadata } from "next";
import { connection } from "next/server";

import { auth } from "@/auth";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata: Metadata = { title: "Entrar" };

// A página lê a sessão e searchParams; não pode ser pré-renderizada.
export const instant = false;

type LoginPageProps = {
  searchParams: Promise<{ etapa?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  // auth() gera valores aleatórios (CSRF); isso precisa acontecer por requisição.
  await connection();
  const [{ etapa }, session] = await Promise.all([searchParams, auth()]);
  const isPasswordStep = etapa === "senha" && Boolean(session?.user);

  const selo = isPasswordStep ? "TROCA DE SENHA" : "ACESSO INTERNO";
  const title = isPasswordStep ? "Definir senha" : "Central de Comunicação";
  const description = isPasswordStep
    ? "Atualize sua senha antes de acessar o painel."
    : "Acesso restrito à equipe de comunicação.";

  return (
    <div className="flex min-h-dvh flex-col px-4 py-10 sm:px-8 lg:px-16 lg:py-12">
      <header className="flex h-12 shrink-0 items-center gap-4 border-b border-divider">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-md bg-primary font-display text-subtitle font-bold text-on-dark">
          1I
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-caption font-semibold tracking-caption text-focus">
            PRIMEIRA IGREJA PRESBITERIANA DE ITAPIPOCA
          </p>
          <p className="text-small text-text-muted">Sistema interno da equipe</p>
        </div>
        <p className="hidden text-caption font-medium tracking-caption text-text-muted sm:block">
          {selo}
        </p>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center gap-8 py-10">
        <div className="w-full max-w-[520px] text-center">
          <h1 className="font-display text-headline font-bold leading-headline tracking-headline text-primary">
            {title}
          </h1>
          <p className="mt-2 text-subtitle leading-subtitle text-text-muted">
            {description}
          </p>
        </div>

        <div className="w-full max-w-[440px] rounded-lg border border-divider bg-surface p-8">
          <div className="mb-5 h-[3px] w-10 rounded-full bg-warn" />
          {isPasswordStep ? (
            <>
              <p className="mb-5 text-small leading-small text-text-muted">
                Por segurança, defina uma nova senha para continuar.
              </p>
              <ChangePasswordForm />
            </>
          ) : (
            <SignInForm />
          )}
        </div>

        <footer className="flex flex-col items-center gap-2 text-center">
          <div className="h-px w-12 bg-divider" />
          <p className="text-caption font-medium tracking-caption text-text-muted">
            USO INTERNO · EQUIPE DE COMUNICAÇÃO
          </p>
        </footer>
      </div>
    </div>
  );
}
