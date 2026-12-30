import Topo from "@/components/Topo";
import { exigirPaciente } from "@/lib/auth";

const LINKS = [
  { href: "/paciente", rotulo: "Minhas consultas" },
  { href: "/paciente/recibos", rotulo: "Recibos" },
  { href: "/paciente/acessibilidade", rotulo: "Minhas preferências" },
];

export default async function PacienteLayout({ children }: LayoutProps<"/paciente">) {
  const { supabase } = await exigirPaciente();
  await supabase.rpc("finalizar_consultas");
  return (
    <>
      <Topo links={LINKS} sair inicio="/paciente" />
      <main id="conteudo" className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        {children}
      </main>
    </>
  );
}
