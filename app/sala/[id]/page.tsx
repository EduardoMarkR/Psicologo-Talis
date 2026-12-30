import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { dataHoraPorExtenso } from "@/lib/datas";
import { nomeExibicao, type Consulta, type Paciente } from "@/lib/tipos";
import Sala from "./Sala";

export const metadata: Metadata = { title: "Sala da sessão" };

export default async function PaginaSala(props: PageProps<"/sala/[id]">) {
  const { id } = await props.params;
  const u = await usuarioAtual();
  if (!u) redirect("/entrar");

  const { data: c } = await u.supabase
    .from("consultas")
    .select("*, pacientes(*)")
    .eq("id", id)
    .single<Consulta & { pacientes: Paciente }>();
  if (!c) notFound();

  const { data: prof } = await u.supabase.from("profissional").select("nome").eq("id", 1).single();
  const souAdmin = u.papel === "admin";
  const voltar = souAdmin ? `/admin/consultas/${c.id}` : "/paciente";
  // eslint-disable-next-line react-hooks/purity -- página gerada a cada acesso; a hora atual é o que se quer
  const agora = Date.now();
  const abre = new Date(c.inicio).getTime() - 15 * 60_000;
  const fecha = new Date(c.fim).getTime();

  if (c.status !== "agendada" || agora < abre || agora > fecha) {
    return (
      <main id="conteudo" className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 px-4 py-12">
        <h1 className="titulo-pagina">Sala fechada</h1>
        <p className="cartao text-lg">
          {c.status !== "agendada"
            ? "Esta sessão não está mais disponível."
            : agora < abre
              ? <>A sala abre 15 minutos antes da sessão de <strong className="capitalize">{dataHoraPorExtenso(c.inicio)}</strong>.</>
              : "O horário desta sessão já terminou."}
        </p>
        <Link href={voltar} className="btn-primario self-start">Voltar</Link>
      </main>
    );
  }

  const p = c.pacientes;
  return (
    <Sala
      consultaId={c.id}
      souAdmin={souAdmin}
      nomeOutro={souAdmin ? nomeExibicao(p) : prof?.nome || "Talis"}
      fim={c.fim}
      voltar={voltar}
      prefs={{
        precisaLegenda: p.precisa_legenda,
        prefereChat: p.prefere_chat,
        baixaVisao: p.baixa_visao,
        lerEmVoz: p.ler_mensagens_em_voz,
        usaLibras: p.usa_libras,
      }}
    />
  );
}
