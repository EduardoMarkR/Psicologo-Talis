import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BotaoConfirmar from "@/components/BotaoConfirmar";
import CamposPaciente from "@/components/CamposPaciente";
import FormAcao from "@/components/FormAcao";
import { SeloPagamento, SeloStatus } from "@/components/Selos";
import { exigirAdmin } from "@/lib/auth";
import { dataCurta, hora, moeda } from "@/lib/datas";
import { nomeExibicao, type Consulta, type Paciente } from "@/lib/tipos";
import { adicionarAnotacao, atualizarPaciente, excluirAnotacao, gerarAcesso } from "../../actions";
import GerarAcesso from "./GerarAcesso";

export const metadata: Metadata = { title: "Paciente" };

const fmtAnot = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

export default async function DetalhePaciente(props: PageProps<"/admin/pacientes/[id]">) {
  const { id } = await props.params;
  const sp = await props.searchParams;
  const { supabase } = await exigirAdmin();

  const [{ data: p }, { data: consultas }, { data: anotacoes }] = await Promise.all([
    supabase.from("pacientes").select("*").eq("id", id).single<Paciente>(),
    supabase.from("consultas").select("*").eq("paciente_id", id).order("inicio", { ascending: false }).limit(200),
    supabase.from("anotacoes").select("*").eq("paciente_id", id).order("criado_em", { ascending: false }),
  ]);
  if (!p) notFound();

  const lista = (consultas ?? []) as Consulta[];
  const resumo = {
    realizadas: lista.filter((c) => c.status === "realizada").length,
    faltas: lista.filter((c) => c.status === "falta").length,
    desmarcadas: lista.filter((c) => c.status.startsWith("cancelada")).length,
    aPagar: lista.filter((c) => c.pagamento_status === "pendente" && (c.status === "realizada" || c.status === "falta")).reduce((s, c) => s + Number(c.valor), 0),
  };

  return (
    <div className="space-y-6">
      <Link href="/admin/pacientes" className="font-bold text-azul-escuro underline">← Voltar para pacientes</Link>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="titulo-pagina">{nomeExibicao(p)}</h1>
          <p className="text-texto-suave">
            {p.pronomes && `${p.pronomes} · `}
            {p.nome_social && `Nome civil: ${p.nome} · `}
            {p.ativo ? "Ativo" : "Inativo"} ·{" "}
            {p.valor_sessao === null ? "valor da sessão não definido" : Number(p.valor_sessao) === 0 ? "atendimento gratuito" : `sessão ${moeda(p.valor_sessao)}`}
          </p>
        </div>
        <Link href="/admin/agenda#nova" className="btn-primario">Agendar consulta</Link>
      </div>

      {sp.novo === "1" && (
        <p className="aviso-ok" role="status">Paciente cadastrado. Agora crie o acesso ao portal (opcional) e agende a primeira consulta.</p>
      )}

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <li className="cartao"><span className="block text-sm text-texto-suave">Realizadas</span><span className="text-2xl font-bold">{resumo.realizadas}</span></li>
        <li className="cartao"><span className="block text-sm text-texto-suave">Faltas não justificadas</span><span className="text-2xl font-bold">{resumo.faltas}</span></li>
        <li className="cartao"><span className="block text-sm text-texto-suave">Desmarcadas</span><span className="text-2xl font-bold">{resumo.desmarcadas}</span></li>
        <li className="cartao"><span className="block text-sm text-texto-suave">A pagar</span><span className="text-2xl font-bold">{moeda(resumo.aPagar)}</span></li>
      </ul>

      <section className="cartao" aria-labelledby="t-acesso">
        <h2 id="t-acesso" className="mb-2 text-xl font-bold">Acesso à área do paciente</h2>
        <GerarAcesso acao={gerarAcesso.bind(null, p.id)} temAcesso={!!p.user_id} telefone={p.telefone} nome={nomeExibicao(p)} />
      </section>

      <section className="cartao" aria-labelledby="t-consultas">
        <h2 id="t-consultas" className="text-xl font-bold">Consultas</h2>
        {lista.length ? (
          <div className="overflow-x-auto">
            <table className="tabela mt-2">
              <thead>
                <tr><th scope="col">Data</th><th scope="col">Situação</th><th scope="col">Valor</th><th scope="col">Pagamento</th></tr>
              </thead>
              <tbody>
                {lista.map((c) => (
                  <tr key={c.id}>
                    <td><Link href={`/admin/consultas/${c.id}`} className="font-bold text-azul-escuro hover:underline">{dataCurta(c.inicio)} {hora(c.inicio)}</Link></td>
                    <td><SeloStatus status={c.status} /></td>
                    <td>{moeda(c.valor)}</td>
                    <td>{c.status === "agendada" ? "—" : <SeloPagamento status={c.pagamento_status} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-texto-suave">Nenhuma consulta ainda.</p>
        )}
      </section>

      <section className="cartao space-y-4" aria-labelledby="t-anot">
        <div>
          <h2 id="t-anot" className="text-xl font-bold">Anotações</h2>
          <p className="text-sm text-texto-suave">Só você vê. O paciente nunca tem acesso a este campo.</p>
        </div>
        <form action={adicionarAnotacao.bind(null, p.id)} className="space-y-2">
          <label htmlFor="texto" className="sr-only">Nova anotação</label>
          <textarea id="texto" name="texto" rows={3} required className="campo" placeholder="Escreva uma anotação…" />
          <button className="btn-primario">Salvar anotação</button>
        </form>
        <ul className="space-y-3">
          {(anotacoes ?? []).map((a) => (
            <li key={a.id} className="rounded-xl border border-borda p-3">
              <p className="text-sm text-texto-suave">{fmtAnot.format(new Date(a.criado_em))}</p>
              <p className="whitespace-pre-wrap">{a.texto}</p>
              <form action={excluirAnotacao.bind(null, a.id, p.id)} className="mt-2">
                <BotaoConfirmar mensagem="Apagar esta anotação?" className="btn-perigo btn-pequeno">Apagar</BotaoConfirmar>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className="cartao" aria-labelledby="t-dados">
        <h2 id="t-dados" className="mb-4 text-xl font-bold">Cadastro</h2>
        <FormAcao acao={atualizarPaciente.bind(null, p.id)} botao="Salvar cadastro" className="space-y-8">
          <CamposPaciente p={p} />
          <label className="flex items-center gap-3 font-bold">
            <input type="checkbox" name="ativo" defaultChecked={p.ativo} className="h-5 w-5" /> Paciente ativo
          </label>
        </FormAcao>
      </section>
    </div>
  );
}
