// "Modo vitrine": prévia online só das páginas iniciais, sem banco de dados.
// Ligue com a variável MODO_VITRINE=1 (usado na prévia da Vercel para o Talis escolher a página).
// Com ele ligado, login, admin e sala mostram "indisponível na prévia".

export const MODO_VITRINE = process.env.MODO_VITRINE?.trim() === "1";

/** Caminhos que funcionam no modo vitrine. O resto mostra /vitrine. */
export const CAMINHOS_VITRINE = ["/", "/novo", "/vitrine"];

/** Apresentação do Talis usada no modo vitrine (no sistema de verdade vem do banco). */
export const APRESENTACAO_VITRINE = {
  nome: "Talis Kylian Teixeira",
  crp: "06/164015",
  foto_url: "/talis.jpg" as string | null,
  foto_descricao: "Talis sorrindo, de chapéu preto, óculos e camisa preta, na frente de uma bandeira trans.",
  sobre:
    "Meu nome é Talis Kylian Teixeira de Souza (CRP 06/164015). Minha trajetória profissional tem sido dedicada ao cuidado de pessoas em situação de vulnerabilidade, especialmente populações LGBTQIA+, e à construção de práticas de acolhimento, manejo de crise e clínica ampliada nos territórios onde atuo.\n\n" +
    "Atuo desde 2020 no Projeto Cores, realizando atendimentos psicológicos para pessoas LGBTQIA+ em sofrimento psíquico e vulnerabilidade social, com foco em identidade de gênero, diversidade sexual, relações afetivas não convencionais e situações de crise. Também integro a equipe da Casa 1 desde 2019, onde desenvolvo ações comunitárias, apoio psicossocial e articulação com a rede de saúde e assistência social.\n\n" +
    "Minha formação e experiência incluem plantão psicológico, condução de grupos, oficinas terapêuticas, psicodiagnóstico, intervenções fenomenológicas, além de vivência em hospitais psiquiátricos e em Psicologia Social. Trabalhar com populações minorizadas fortaleceu minha compreensão sobre cuidado intersetorial, redução de danos, direitos humanos e a importância de práticas que respeitam singularidades e trajetórias.",
  metodologia:
    "Meu trabalho se orienta pela Fenomenologia Existencial: parto de como você vive e sente a sua própria história, sem rótulos prontos e sem julgamentos. A sessão é um espaço de acolhimento e escuta ativa, em que construímos juntos o cuidado de que você precisa.\n\n" +
    "Atendo especialmente questões ligadas a identidade de gênero, diversidade sexual, não monogamia e sexualidades, relações afetivas e momentos de crise, sempre respeitando seu nome social, seus pronomes e a sua trajetória.",
};

/** Dados da página inicial: do banco, ou os fixos acima no modo vitrine. */
export async function carregarApresentacao() {
  if (MODO_VITRINE) return APRESENTACAO_VITRINE;
  const { criarClienteServidor } = await import("@/lib/supabase/server");
  const supabase = await criarClienteServidor();
  const { data } = await supabase.rpc("pagina_inicial").maybeSingle<typeof APRESENTACAO_VITRINE>();
  return data;
}
