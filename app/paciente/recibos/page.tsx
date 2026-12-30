import type { Metadata } from "next";
import Link from "next/link";
import { exigirPaciente } from "@/lib/auth";
import { data, dataCurta, moeda } from "@/lib/datas";
import type { Consulta } from "@/lib/tipos";

export const metadata: Metadata = { title: "Recibos" };

export default async function Recibos() {
  const { supabase } = await exigirPaciente();
  const { data: pagos } = await supabase
    .from("consultas")
    .select("*")
    .eq("pagamento_status", "pago")
    .order("pago_em", { ascending: false });
  const lista = (pagos ?? []) as Consulta[];

  return (
    <div className="space-y-6">
      <h1 className="titulo-pagina">Recibos</h1>
      <p className="text-texto-suave">Abra o recibo para imprimir ou salvar em PDF. Serve para Imposto de Renda e reembolso.</p>
      {lista.length ? (
        <ul className="space-y-3">
          {lista.map((c) => (
            <li key={c.id} className="cartao flex flex-wrap items-center justify-between gap-3">
              <span>
                <strong>Recibo nº {c.recibo_numero}</strong>
                <span className="block capitalize text-texto-suave">
                  Sessão de {dataCurta(c.inicio)} · {moeda(c.valor)} · pago em {c.pago_em ? data(c.pago_em) : "—"}
                </span>
              </span>
              <Link href={`/recibo/${c.id}`} className="btn-primario btn-pequeno">Abrir recibo</Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="cartao text-texto-suave">Nenhum recibo ainda. Ele aparece aqui assim que o pagamento é registrado.</p>
      )}
    </div>
  );
}
