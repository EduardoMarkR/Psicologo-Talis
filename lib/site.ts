// Textos públicos do site. Altere aqui sem mexer no resto do código.
// A foto e os textos "Sobre mim" e "Como eu trabalho" o Talis edita no admin (Configurações).
export const SITE = {
  nome: "Talis",
  titulo: "Psicólogo",
  instagram: "psitalis.tx",
  chamada: "Psicoterapia online, acessível e acolhedora.",
  descricao:
    "Atendimento psicológico por vídeo, com legenda ao vivo, chat por texto e espaço para Libras. Um lugar seguro para todas as pessoas, inclusive LGBTQIA+ e pessoas com deficiência.",
  whatsapp: "5511993298896", // aparece o botão "Falar no WhatsApp"; deixe "" para esconder
  telefone: "(11) 99329-8896",
};

/** Textos do cartão de divulgação do Talis, usados na página nova (/novo). */
export const CARTAO = {
  frase: "Cuidar da sua história também é um ato de resistência.",
  slogan: "Um espaço seguro para ser quem você é.",
  valores: ["Escuta", "Respeito", "Autenticidade", "Bem-estar"],
  areas: [
    { icone: "cerebro", titulo: "Fenomenologia Existencial", texto: "Partimos de como você vive e sente a sua própria história." },
    { icone: "coracao", titulo: "Diversidade e Inclusão", texto: "Identidade de gênero, diversidade sexual e pessoas com deficiência." },
    { icone: "acolhimento", titulo: "Acolhimento e Escuta Ativa", texto: "Um espaço sem julgamentos, no seu tempo." },
    { icone: "infinito", titulo: "Não Monogamia e Sexualidades", texto: "Relações afetivas não convencionais e sexualidades." },
  ],
} as const;

/** Perguntas frequentes da página inicial. */
export const FAQ: { pergunta: string; resposta: string }[] = [
  {
    pergunta: "Como faço para começar?",
    resposta:
      "Entre em contato pelo Instagram (ou WhatsApp, quando disponível). Depois da conversa inicial, você recebe um login para a sua área no site, onde ficam suas consultas e recibos.",
  },
  {
    pergunta: "Como funciona a sessão online?",
    resposta:
      "No horário marcado, entre na sua área e clique em “Entrar na sessão”. A chamada de vídeo acontece aqui mesmo no site, sem instalar nenhum programa. A sala abre 15 minutos antes.",
  },
  {
    pergunta: "Do que eu preciso para a sessão?",
    resposta:
      "Um celular ou computador com internet e um lugar reservado, onde você se sinta à vontade para falar. Recomendamos o Chrome ou o Edge: a legenda ao vivo funciona nesses navegadores.",
  },
  {
    pergunta: "Sou surdo ou tenho deficiência auditiva. Consigo ser atendido?",
    resposta:
      "Sim. A sessão tem legenda ao vivo do que é falado, chat por texto e tradutor VLibras no site. Se você se comunica em Libras, avise no primeiro contato para combinarmos a melhor forma de atendimento.",
  },
  {
    pergunta: "Tenho outra deficiência ou necessidade. O site é acessível?",
    resposta:
      "No botão “Acessibilidade” você aumenta o texto, ativa o alto contraste, aumenta o espaçamento e ouve a página em voz alta. O site funciona pelo teclado e com leitores de tela. Na sua área, em “Minhas preferências”, você conta o que precisa para as sessões.",
  },
  {
    pergunta: "A sessão é gravada?",
    resposta: "Não. Nada é gravado: nem vídeo, nem áudio, nem a legenda, nem o chat. Tudo some quando a sessão termina.",
  },
  {
    pergunta: "O atendimento é sigiloso?",
    resposta:
      "Sim. O sigilo segue o Código de Ética Profissional do Psicólogo. Seus dados ficam protegidos e só você e o psicólogo têm acesso às informações das suas consultas.",
  },
  {
    pergunta: "Quanto custa?",
    resposta: "O valor é combinado individualmente com cada pessoa, de acordo com a sua realidade. Fale com a gente para conversarmos.",
  },
  {
    pergunta: "Posso desmarcar ou mudar o horário?",
    resposta:
      "Sim, pela sua área no site, com pelo menos 24 horas de antecedência. Com menos de 24 horas não é mais possível. Se você não entrar na sessão, ela conta como falta e é cobrada.",
  },
  {
    pergunta: "Como recebo o recibo?",
    resposta:
      "Assim que o pagamento é registrado, o recibo aparece em “Recibos”, na sua área. Você pode imprimir ou salvar em PDF, para Imposto de Renda ou reembolso do plano de saúde.",
  },
  {
    pergunta: "Posso usar meu nome social?",
    resposta: "Sim. Seu nome social e seus pronomes são usados em todo o atendimento, inclusive no site e nos recibos.",
  },
  {
    pergunta: "Estou em crise. O que faço?",
    resposta:
      "Este não é um serviço de emergência. Se você está em crise ou pensando em se machucar, ligue 188 (CVV, gratuito, 24 horas) ou 192 (SAMU), ou vá ao pronto-socorro mais próximo.",
  },
];
