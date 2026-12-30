import type { Paciente } from "@/lib/tipos";

/** Campos do cadastro do paciente (usado em "novo" e "editar"). */
export default function CamposPaciente({ p }: { p?: Partial<Paciente> }) {
  const caixa = (nome: keyof Paciente, rotulo: string, ajuda?: string) => (
    <label className="flex items-start gap-3 rounded-xl border-2 border-borda p-3">
      <input type="checkbox" name={nome} defaultChecked={!!p?.[nome]} className="mt-1 h-5 w-5 accent-[var(--azul-escuro)]" />
      <span>
        <span className="block font-bold">{rotulo}</span>
        {ajuda && <span className="block text-sm text-texto-suave">{ajuda}</span>}
      </span>
    </label>
  );

  return (
    <>
      <fieldset className="grid gap-4 md:grid-cols-2">
        <legend className="mb-2 text-lg font-bold">Dados pessoais</legend>
        <div>
          <label htmlFor="nome" className="rotulo">Nome civil *</label>
          <input id="nome" name="nome" required defaultValue={p?.nome} className="campo" />
        </div>
        <div>
          <label htmlFor="nome_social" className="rotulo">Nome social</label>
          <span id="ns-ajuda" className="ajuda">Se preenchido, é este o nome usado em todo o sistema.</span>
          <input id="nome_social" name="nome_social" defaultValue={p?.nome_social} aria-describedby="ns-ajuda" className="campo" />
        </div>
        <div>
          <label htmlFor="pronomes" className="rotulo">Pronomes</label>
          <input id="pronomes" name="pronomes" placeholder="ex.: ela/dela, ele/dele, elu/delu" defaultValue={p?.pronomes} className="campo" />
        </div>
        <div>
          <label htmlFor="data_nascimento" className="rotulo">Data de nascimento</label>
          <input id="data_nascimento" name="data_nascimento" type="date" defaultValue={p?.data_nascimento ?? ""} className="campo" />
        </div>
        <div>
          <label htmlFor="email" className="rotulo">E-mail</label>
          <span id="email-ajuda" className="ajuda">Necessário para o paciente acessar a área dele.</span>
          <input id="email" name="email" type="email" defaultValue={p?.email} aria-describedby="email-ajuda" className="campo" />
        </div>
        <div>
          <label htmlFor="telefone" className="rotulo">Telefone / WhatsApp</label>
          <input id="telefone" name="telefone" type="tel" placeholder="(11) 99999-9999" defaultValue={p?.telefone} className="campo" />
        </div>
        <div>
          <label htmlFor="cpf" className="rotulo">CPF</label>
          <span id="cpf-ajuda" className="ajuda">Opcional. Aparece no recibo.</span>
          <input id="cpf" name="cpf" inputMode="numeric" defaultValue={p?.cpf} aria-describedby="cpf-ajuda" className="campo" />
        </div>
        <div>
          <label htmlFor="valor_sessao" className="rotulo">Valor da sessão deste paciente (R$) *</label>
          <span id="vs-ajuda" className="ajuda">Cada paciente tem o seu valor. Use 0 para atendimento gratuito.</span>
          <input
            id="valor_sessao"
            name="valor_sessao"
            inputMode="decimal"
            required
            pattern="[0-9]+([,.][0-9]{1,2})?"
            placeholder="ex.: 60 ou 0"
            defaultValue={p?.valor_sessao ?? ""}
            aria-describedby="vs-ajuda"
            className="campo"
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="contato_emergencia" className="rotulo">Contato de emergência</label>
          <input id="contato_emergencia" name="contato_emergencia" placeholder="Nome e telefone" defaultValue={p?.contato_emergencia} className="campo" />
        </div>
      </fieldset>

      <fieldset className="grid gap-3 md:grid-cols-2">
        <legend className="mb-2 text-lg font-bold">Acessibilidade</legend>
        {caixa("precisa_legenda", "Precisa de legenda", "Deficiência auditiva: a legenda da sua fala liga sozinha na sala.")}
        {caixa("usa_libras", "Usa Libras", "Lembre de deixar o VLibras ou intérprete disponível.")}
        {caixa("prefere_chat", "Prefere conversar por texto", "O chat abre automaticamente na sala.")}
        {caixa("baixa_visao", "Baixa visão", "Legendas e textos maiores na sala.")}
        {caixa("ler_mensagens_em_voz", "Ler mensagens do chat em voz alta", "Para quem tem dificuldade de leitura.")}
        <div className="md:col-span-2">
          <label htmlFor="outras_necessidades" className="rotulo">Outras necessidades</label>
          <textarea id="outras_necessidades" name="outras_necessidades" rows={2} defaultValue={p?.outras_necessidades} className="campo" />
        </div>
      </fieldset>
    </>
  );
}
