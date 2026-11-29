import { NextResponse } from "next/server";

import { auth } from "@/auth";

export const proxy = auth((request) => {
  const { pathname } = request.nextUrl;
  const isLoggedIn = Boolean(request.auth?.user);
  const mustChangePassword = Boolean(
    request.auth?.user?.mustChangePassword,
  );
  const isLoginPage = pathname === "/login";

  if (!isLoggedIn && !isLoginPage) {
    return NextResponse.redirect(new URL("/login", request.nextUrl));
  }

  if (isLoggedIn && !isLoginPage && mustChangePassword) {
    return NextResponse.redirect(
      new URL("/login?etapa=senha", request.nextUrl),
    );
  }

  if (isLoggedIn && isLoginPage && !mustChangePassword) {
    return NextResponse.redirect(new URL("/dashboard", request.nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
