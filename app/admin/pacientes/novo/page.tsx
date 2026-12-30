import type { Metadata } from "next";
import Link from "next/link";
import CamposPaciente from "@/components/CamposPaciente";
import FormAcao from "@/components/FormAcao";
import { criarPaciente } from "../../actions";

export const metadata: Metadata = { title: "Novo paciente" };

export default function NovoPaciente() {
  return (
    <div className="space-y-6">
      <Link href="/admin/pacientes" className="font-bold text-azul-escuro underline">← Voltar para pacientes</Link>
      <h1 className="titulo-pagina">Novo paciente</h1>
      <div className="cartao">
        <FormAcao acao={criarPaciente} botao="Cadastrar paciente" className="space-y-8">
          <CamposPaciente />
        </FormAcao>
      </div>
    </div>
  );
}
