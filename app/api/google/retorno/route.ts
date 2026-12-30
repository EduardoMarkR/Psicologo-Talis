import { NextResponse, type NextRequest } from "next/server";
import { usuarioAtual } from "@/lib/auth";
import { urlRetorno } from "@/lib/google";
import { criarClienteAdmin } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const voltar = (status: string) => {
    const res = NextResponse.redirect(new URL(`/admin/configuracoes?google=${status}`, request.url));
    res.cookies.delete("google_estado");
    return res;
  };

  const u = await usuarioAtual();
  if (!u || u.papel !== "admin") return NextResponse.redirect(new URL("/entrar", request.url));

  const code = request.nextUrl.searchParams.get("code");
  const estado = request.nextUrl.searchParams.get("state");
  if (!code || !estado || estado !== request.cookies.get("google_estado")?.value) return voltar("erro");

  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: urlRetorno(request.nextUrl.origin),
      grant_type: "authorization_code",
    }),
  });
  if (!r.ok) return voltar("erro");
  const tokens = (await r.json()) as { refresh_token?: string; id_token?: string };
  if (!tokens.refresh_token) return voltar("sem-token");

  let email = "";
  try {
    const payload = JSON.parse(Buffer.from(tokens.id_token!.split(".")[1], "base64url").toString());
    email = payload.email ?? "";
  } catch {}

  await criarClienteAdmin()
    .from("integracao_google")
    .upsert({ id: 1, refresh_token: tokens.refresh_token, email, calendario_id: "primary", conectado_em: new Date().toISOString() });

  return voltar("ok");
}
