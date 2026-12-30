import type { Metadata } from "next";
import FormPaciente from "@/components/FormPaciente";
import { exigirPaciente } from "@/lib/auth";
import type { Paciente } from "@/lib/tipos";
import { salvarPreferencias } from "../actions";

export const metadata: Metadata = { title: "Minhas preferências" };

export default async function Preferencias() {
  const { paciente: p } = await exigirPaciente();
  if (!p) return <p className="aviso-erro">Cadastro não encontrado. Fale com o consultório.</p>;

  const caixa = (nome: keyof Paciente, rotulo: string, ajuda: string) => (
    <label className="flex items-start gap-3 rounded-xl border-2 border-borda p-4">
      <input type="checkbox" name={nome} defaultChecked={!!p[nome]} className="mt-1 h-6 w-6" />
      <span>
        <span className="block text-lg font-bold">{rotulo}</span>
        <span className="block text-texto-suave">{ajuda}</span>
      </span>
    </label>
  );

  return (
    <div className="space-y-6">
      <h1 className="titulo-pagina">Minhas preferências</h1>
      <p className="text-texto-suave">Conte como podemos deixar o atendimento mais confortável para você. Pode mudar quando quiser.</p>
      <div className="cartao">
        <FormPaciente acao={salvarPreferencias} botao="Salvar preferências" className="space-y-6">
          <fieldset className="space-y-3">
            <legend className="mb-2 text-xl font-bold">Na sessão por vídeo</legend>
            {caixa("precisa_legenda", "Quero legenda ao vivo", "O que for falado aparece escrito na tela. Bom para pessoas surdas ou com deficiência auditiva.")}
            {caixa("prefere_chat", "Prefiro conversar por texto", "O chat já abre quando você entra na sala.")}
            {caixa("usa_libras", "Uso Libras", "O consultório fica sabendo e se prepara para isso.")}
            {caixa("baixa_visao", "Tenho baixa visão", "Legendas e botões maiores na sala.")}
            {caixa("ler_mensagens_em_voz", "Ler as mensagens em voz alta", "As mensagens do chat são lidas para você.")}
          </fieldset>
          <div>
            <label htmlFor="outras_necessidades" className="rotulo">Algo mais que devemos saber?</label>
            <textarea id="outras_necessidades" name="outras_necessidades" rows={3} defaultValue={p.outras_necessidades} className="campo" />
          </div>
          <fieldset className="grid gap-4 md:grid-cols-2">
            <legend className="mb-2 text-xl font-bold">Como chamar você</legend>
            <div>
              <label htmlFor="nome_social" className="rotulo">Nome social</label>
              <span id="ns-ajuda" className="ajuda">Se preenchido, é o nome usado em todo o atendimento.</span>
              <input id="nome_social" name="nome_social" defaultValue={p.nome_social} aria-describedby="ns-ajuda" className="campo" />
            </div>
            <div>
              <label htmlFor="pronomes" className="rotulo">Pronomes</label>
              <span id="pr-ajuda" className="ajuda">ex.: ela/dela, ele/dele, elu/delu</span>
              <input id="pronomes" name="pronomes" defaultValue={p.pronomes} aria-describedby="pr-ajuda" className="campo" />
            </div>
            <div>
              <label htmlFor="telefone" className="rotulo">Telefone / WhatsApp</label>
              <input id="telefone" name="telefone" type="tel" defaultValue={p.telefone} className="campo" />
            </div>
          </fieldset>
        </FormPaciente>
      </div>
      <p className="text-texto-suave">
        Dica: o botão <strong>Acessibilidade</strong>, no topo, aumenta as letras, liga o alto contraste e lê a página em voz alta.
        O botão azul do <strong>VLibras</strong> traduz o site para Libras.
      </p>
    </div>
  );
}
