import "server-only";
import { criarClienteAdmin } from "./supabase/server";

// ---------------------------------------------------------------------------
// Integração com o Google Agenda do profissional (API gratuita do Google).
// - Toda consulta agendada/reagendada aparece na agenda; desmarcada é removida.
// - Os horários ocupados na agenda do Google ficam indisponíveis para o paciente reagendar.
// Funciona só se GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET estiverem configurados.
// ---------------------------------------------------------------------------

const API = "https://www.googleapis.com/calendar/v3";
export const ESCOPOS = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.freebusy",
].join(" ");

export const googleConfigurado = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export function urlRetorno(origem: string) {
  return `${process.env.NEXT_PUBLIC_SITE_URL || origem}/api/google/retorno`;
}

export async function statusGoogle() {
  if (!googleConfigurado()) return { configurado: false, conectado: false, email: "" };
  const { data } = await criarClienteAdmin().from("integracao_google").select("email").eq("id", 1).maybeSingle();
  return { configurado: true, conectado: !!data, email: data?.email ?? "" };
}

let cacheToken: { token: string; expira: number } | null = null;

async function tokenDeAcesso(): Promise<{ token: string; calendario: string } | null> {
  if (!googleConfigurado()) return null;
  const { data } = await criarClienteAdmin().from("integracao_google").select("*").eq("id", 1).maybeSingle();
  if (!data) return null;
  if (cacheToken && cacheToken.expira > Date.now() + 60_000) return { token: cacheToken.token, calendario: data.calendario_id };

  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: data.refresh_token,
      grant_type: "refresh_token",
    }),
  });
  if (!r.ok) {
    console.error("Google: falha ao renovar token", await r.text());
    return null;
  }
  const j = (await r.json()) as { access_token: string; expires_in: number };
  cacheToken = { token: j.access_token, expira: Date.now() + j.expires_in * 1000 };
  return { token: j.access_token, calendario: data.calendario_id };
}

async function chamar(caminho: string, metodo: string, token: string, corpo?: unknown) {
  return fetch(`${API}${caminho}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
}

/** Cria, atualiza ou remove o evento da consulta na agenda do Google. Nunca lança erro. */
export async function sincronizarConsulta(consultaId: string) {
  try {
    const acesso = await tokenDeAcesso();
    if (!acesso) return;
    const db = criarClienteAdmin();
    const { data: c } = await db
      .from("consultas")
      .select("id, inicio, fim, status, google_event_id, pacientes(nome, nome_social, precisa_legenda, usa_libras)")
      .eq("id", consultaId)
      .single();
    if (!c) return;
    const cal = encodeURIComponent(acesso.calendario);
    const ativa = ["agendada", "realizada", "falta"].includes(c.status);

    if (!ativa) {
      if (c.google_event_id) {
        await chamar(`/calendars/${cal}/events/${c.google_event_id}`, "DELETE", acesso.token);
        await db.from("consultas").update({ google_event_id: null }).eq("id", c.id);
      }
      return;
    }

    const p = (Array.isArray(c.pacientes) ? c.pacientes[0] : c.pacientes) as
      | { nome: string; nome_social: string; precisa_legenda: boolean; usa_libras: boolean }
      | null;
    const nome = p?.nome_social || p?.nome || "Paciente";
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
    const extras = [p?.precisa_legenda && "precisa de legenda", p?.usa_libras && "usa Libras"].filter(Boolean).join(", ");
    const evento = {
      summary: `Sessão – ${nome}`,
      description: [
        site && `Sala: ${site}/sala/${c.id}`,
        site && `Detalhes: ${site}/admin/consultas/${c.id}`,
        extras && `Acessibilidade: ${extras}`,
      ]
        .filter(Boolean)
        .join("\n"),
      start: { dateTime: c.inicio, timeZone: "America/Sao_Paulo" },
      end: { dateTime: c.fim, timeZone: "America/Sao_Paulo" },
      visibility: "private",
      extendedProperties: { private: { consultaId: c.id } },
    };

    if (c.google_event_id) {
      const r = await chamar(`/calendars/${cal}/events/${c.google_event_id}`, "PATCH", acesso.token, evento);
      if (r.ok) return;
      // Evento apagado manualmente no Google: cria de novo
    }
    const r = await chamar(`/calendars/${cal}/events`, "POST", acesso.token, evento);
    if (r.ok) {
      const j = (await r.json()) as { id: string };
      await db.from("consultas").update({ google_event_id: j.id }).eq("id", c.id);
    } else {
      console.error("Google: falha ao criar evento", await r.text());
    }
  } catch (e) {
    console.error("Google: erro ao sincronizar", e);
  }
}

/** Remove o evento antes de apagar a consulta do banco. */
export async function removerEvento(googleEventId: string | null) {
  if (!googleEventId) return;
  try {
    const acesso = await tokenDeAcesso();
    if (!acesso) return;
    await chamar(`/calendars/${encodeURIComponent(acesso.calendario)}/events/${googleEventId}`, "DELETE", acesso.token);
  } catch {}
}

/** Intervalos ocupados na agenda do Google (compromissos pessoais do profissional e as próprias sessões). */
export async function ocupadosGoogle(de: Date, ate: Date): Promise<{ inicio: number; fim: number }[]> {
  try {
    const acesso = await tokenDeAcesso();
    if (!acesso) return [];
    const r = await chamar("/freeBusy", "POST", acesso.token, {
      timeMin: de.toISOString(),
      timeMax: ate.toISOString(),
      timeZone: "America/Sao_Paulo",
      items: [{ id: acesso.calendario }],
    });
    if (!r.ok) return [];
    const j = (await r.json()) as { calendars: Record<string, { busy: { start: string; end: string }[] }> };
    const busy = Object.values(j.calendars)[0]?.busy ?? [];
    return busy.map((b) => ({ inicio: new Date(b.start).getTime(), fim: new Date(b.end).getTime() }));
  } catch {
    return [];
  }
}

export const conflita = (ocupados: { inicio: number; fim: number }[], ini: number, fim: number) =>
  ocupados.some((o) => o.inicio < fim && o.fim > ini);
