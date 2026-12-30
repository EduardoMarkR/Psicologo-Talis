import Topo from "@/components/Topo";
import { exigirAdmin } from "@/lib/auth";

const LINKS = [
  { href: "/admin", rotulo: "Painel" },
  { href: "/admin/agenda", rotulo: "Agenda" },
  { href: "/admin/pacientes", rotulo: "Pacientes" },
  { href: "/admin/financeiro", rotulo: "Financeiro" },
  { href: "/admin/configuracoes", rotulo: "Configurações" },
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const { supabase } = await exigirAdmin();
  // Marca faltas/realizadas das consultas que já terminaram (o pg_cron também faz isso).
  await supabase.rpc("finalizar_consultas");

  return (
    <>
      <Topo links={LINKS} sair inicio="/admin" />
      <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {children}
      </main>
    </>
  );
}
