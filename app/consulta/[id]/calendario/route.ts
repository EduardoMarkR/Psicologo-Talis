import { NextResponse } from "next/server";
import { criarClienteServidor } from "@/lib/supabase/server";

// Arquivo .ics: o paciente salva a consulta no calendário do celular (gratuito, sem integração).
const ics = (d: string) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export async function GET(request: Request, ctx: RouteContext<"/consulta/[id]/calendario">) {
  const { id } = await ctx.params;
  const supabase = await criarClienteServidor();
  const { data: c } = await supabase.from("consultas").select("id, inicio, fim").eq("id", id).single();
  if (!c) return new NextResponse("Consulta não encontrada", { status: 404 });

  const origem = new URL(request.url).origin;
  const corpo = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Consultorio Talis//PT-BR",
    "BEGIN:VEVENT",
    `UID:${c.id}@consultorio`,
    `DTSTAMP:${ics(new Date().toISOString())}`,
    `DTSTART:${ics(c.inicio)}`,
    `DTEND:${ics(c.fim)}`,
    "SUMMARY:Sessão de psicoterapia online",
    `DESCRIPTION:Entre pela sua área: ${origem}/paciente`,
    `URL:${origem}/sala/${c.id}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Sua sessão começa em 30 minutos",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  return new NextResponse(corpo, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="sessao-${c.inicio.slice(0, 10)}.ics"`,
    },
  });
}
