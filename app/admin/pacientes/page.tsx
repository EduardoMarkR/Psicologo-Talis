import type { Metadata } from "next";
import Link from "next/link";
import { SelosAcessibilidade } from "@/components/Selos";
import { exigirAdmin } from "@/lib/auth";
import { moeda } from "@/lib/datas";
import { nomeExibicao, type Paciente } from "@/lib/tipos";

export const metadata: Metadata = { title: "Pacientes" };

export default async function Pacientes(props: PageProps<"/admin/pacientes">) {
  const { supabase } = await exigirAdmin();
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const inativos = sp.inativos === "1";

  let consulta = supabase.from("pacientes").select("*").eq("ativo", !inativos).order("nome");
  if (q) {
    const termo = q.replace(/[%,()]/g, " ");
    consulta = consulta.or(`nome.ilike.%${termo}%,nome_social.ilike.%${termo}%,email.ilike.%${termo}%,telefone.ilike.%${termo}%`);
  }
  const [{ data: pacientes }, { data: pendentes }] = await Promise.all([
    consulta,
    supabase.from("consultas").select("paciente_id, valor").eq("pagamento_status", "pendente").in("status", ["realizada", "falta"]),
  ]);

  const devendo = new Map<string, number>();
  for (const c of pendentes ?? []) devendo.set(c.paciente_id, (devendo.get(c.paciente_id) ?? 0) + Number(c.valor));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="titulo-pagina">Pacientes</h1>
        <Link href="/admin/pacientes/novo" className="btn-primario">Novo paciente</Link>
      </div>

      <form role="search" className="flex flex-wrap items-end gap-2">
        <div className="min-w-64 flex-1">
          <label htmlFor="q" className="rotulo">Buscar paciente</label>
          <input id="q" name="q" type="search" defaultValue={q} placeholder="Nome, e-mail ou telefone" className="campo" />
        </div>
        {inativos && <input type="hidden" name="inativos" value="1" />}
        <button className="btn-contorno">Buscar</button>
        <Link href={inativos ? "/admin/pacientes" : "/admin/pacientes?inativos=1"} className="btn-contorno">
          {inativos ? "Ver ativos" : "Ver inativos"}
        </Link>
      </form>

      <div className="cartao overflow-x-auto">
        <table className="tabela">
          <caption className="sr-only">Lista de pacientes {inativos ? "inativos" : "ativos"}</caption>
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col">Contato</th>
              <th scope="col">Valor da sessão</th>
              <th scope="col">Acessibilidade</th>
              <th scope="col">Portal</th>
              <th scope="col">A pagar</th>
            </tr>
          </thead>
          <tbody>
            {((pacientes ?? []) as Paciente[]).map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/admin/pacientes/${p.id}`} className="font-bold text-azul-escuro hover:underline">{nomeExibicao(p)}</Link>
                  {p.pronomes && <span className="block text-sm text-texto-suave">{p.pronomes}</span>}
                </td>
                <td className="text-sm">{p.telefone}<br />{p.email}</td>
                <td>{p.valor_sessao === null ? <span className="selo-amarelo">Definir valor</span> : Number(p.valor_sessao) === 0 ? "Gratuito" : moeda(p.valor_sessao)}</td>
                <td><SelosAcessibilidade p={p} /></td>
                <td>{p.user_id ? <span className="selo-verde">Com acesso</span> : <span className="selo-cinza">Sem acesso</span>}</td>
                <td>{devendo.get(p.id) ? <span className="selo-amarelo">{devendo.get(p.id)!.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span> : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!pacientes?.length && <p className="p-3 text-texto-suave">Nenhum paciente encontrado.</p>}
      </div>
    </div>
  );
}
