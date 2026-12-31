import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { CAMINHOS_VITRINE, MODO_VITRINE } from "@/lib/vitrine";

// Renova a sessão do Supabase a cada requisição e protege as áreas logadas.
export async function proxy(request: NextRequest) {
  // Prévia sem banco: só as páginas iniciais; o resto mostra o aviso de /vitrine.
  if (MODO_VITRINE) {
    const caminho = request.nextUrl.pathname;
    const resposta = CAMINHOS_VITRINE.includes(caminho)
      ? NextResponse.next()
      : NextResponse.rewrite(new URL("/vitrine", request.url));
    resposta.headers.set("X-Robots-Tag", "noindex, nofollow");
    return resposta;
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(lista) {
          lista.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          lista.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const caminho = request.nextUrl.pathname;
  const protegido = ["/admin", "/paciente", "/sala", "/recibo", "/trocar-senha", "/consulta"].some((p) =>
    caminho.startsWith(p),
  );

  if (protegido && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico|webp)$).*)"],
};
