import { NextResponse, type NextRequest } from "next/server";
import { usuarioAtual } from "@/lib/auth";
import { ESCOPOS, googleConfigurado, urlRetorno } from "@/lib/google";

export async function GET(request: NextRequest) {
  const u = await usuarioAtual();
  if (!u || u.papel !== "admin") return NextResponse.redirect(new URL("/entrar", request.url));
  if (!googleConfigurado()) return NextResponse.redirect(new URL("/admin/configuracoes?google=sem-chaves", request.url));

  const estado = crypto.randomUUID();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: urlRetorno(request.nextUrl.origin),
    response_type: "code",
    scope: ESCOPOS,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state: estado,
  }).toString();

  const res = NextResponse.redirect(url);
  res.cookies.set("google_estado", estado, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/" });
  return res;
}
