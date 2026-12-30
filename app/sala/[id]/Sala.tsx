"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { criarClienteNavegador } from "@/lib/supabase/client";

// ---------------------------------------------------------------------------
// Sala de vídeo 1:1 direto entre os navegadores (WebRTC).
// - O Supabase Realtime só repassa os sinais de conexão (canal privado da consulta).
// - Áudio, vídeo, legendas e chat vão direto de um navegador ao outro e não são gravados.
// - Legenda ao vivo: o navegador de quem fala transcreve a própria voz (Web Speech API,
//   gratuita no Chrome/Edge/Safari) e envia o texto para a outra pessoa.
// ---------------------------------------------------------------------------

type Prefs = { precisaLegenda: boolean; prefereChat: boolean; baixaVisao: boolean; lerEmVoz: boolean; usaLibras: boolean };
type Props = { consultaId: string; souAdmin: boolean; nomeOutro: string; fim: string; voltar: string; prefs: Prefs };

type Sinal =
  | { type: "pronto"; resposta: boolean; de: string }
  | { type: "oferta"; sdp: RTCSessionDescriptionInit; chamada: string; de: string }
  | { type: "resposta"; sdp: RTCSessionDescriptionInit; chamada: string; de: string }
  | { type: "ice"; candidate: RTCIceCandidateInit; chamada: string; de: string }
  | { type: "saiu"; de: string };

type Dados =
  | { t: "legenda"; id: number; texto: string; final: boolean }
  | { t: "chat"; id: string; texto: string; em: number }
  | { t: "pedir-legenda" };

type Linha = { id: string; texto: string; de: "eu" | "outro"; em: number };

interface ReconhecimentoVoz {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}

function servidoresIce(): RTCIceServer[] {
  try {
    const env = process.env.NEXT_PUBLIC_ICE_SERVERS;
    if (env) return JSON.parse(env);
  } catch {}
  return [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }];
}

function reconhecimentoDisponivel() {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => ReconhecimentoVoz; webkitSpeechRecognition?: new () => ReconhecimentoVoz };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const TAMANHOS_LEGENDA = ["text-xl", "text-2xl", "text-3xl", "text-4xl", "text-5xl"];

export default function Sala({ consultaId, souAdmin, nomeOutro, fim, voltar, prefs }: Props) {
  const papel = souAdmin ? "profissional" : "paciente";

  const [fase, setFase] = useState<"preparar" | "sala" | "encerrada">("preparar");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [micLigado, setMicLigado] = useState(true);
  const [camLigada, setCamLigada] = useState(true);
  const [semMidia, setSemMidia] = useState(false);
  const [conexao, setConexao] = useState<"aguardando" | "conectando" | "conectado" | "instavel">("aguardando");
  const [outroPresente, setOutroPresente] = useState(false);
  const [outroFalando, setOutroFalando] = useState(false);

  const [transcrevendo, setTranscrevendo] = useState(false);
  const [minhaLegenda, setMinhaLegenda] = useState("");
  const [legendaOutro, setLegendaOutro] = useState("");
  const [historico, setHistorico] = useState<Linha[]>([]);
  const [verTranscricao, setVerTranscricao] = useState(prefs.precisaLegenda && !souAdmin);
  const [anunciarLegendas, setAnunciarLegendas] = useState(false);
  const [tamLegenda, setTamLegenda] = useState(prefs.baixaVisao ? 3 : 1);

  const [chatAberto, setChatAberto] = useState(prefs.prefereChat);
  const [mensagens, setMensagens] = useState<Linha[]>([]);
  const [naoLidas, setNaoLidas] = useState(0);
  const [lerEmVoz, setLerEmVoz] = useState(!souAdmin && prefs.lerEmVoz);
  const [texto, setTexto] = useState("");
  const [restante, setRestante] = useState("");

  const videoLocal = useRef<HTMLVideoElement>(null);
  const videoRemoto = useRef<HTMLVideoElement>(null);
  const streamLocal = useRef<MediaStream | null>(null);
  const pc = useRef<RTCPeerConnection | null>(null);
  const dc = useRef<RTCDataChannel | null>(null);
  const canal = useRef<RTCChannelRef>({ atual: null });
  const chamadaAtual = useRef<string>("");
  const iceEspera = useRef<{ chamada: string; c: RTCIceCandidateInit }[]>([]);
  const rec = useRef<ReconhecimentoVoz | null>(null);
  const querTranscrever = useRef(false);
  const seqLegenda = useRef(0);
  const chatAbertoRef = useRef(chatAberto);
  const lerEmVozRef = useRef(lerEmVoz);
  const reconectar = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fimChatRef = useRef<HTMLDivElement>(null);

  const iniciarChamadaRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    chatAbertoRef.current = chatAberto;
    lerEmVozRef.current = lerEmVoz;
  }, [chatAberto, lerEmVoz]);
  // No servidor não existe reconhecimento de voz; no navegador, confere de verdade (evita erro de hidratação).
  const suportaLegenda = useSyncExternalStore(
    () => () => {},
    () => !!reconhecimentoDisponivel(),
    () => true,
  );

  // --------------------------------------------------------------- Câmera e microfone
  useEffect(() => {
    let cancelado = false;
    navigator.mediaDevices
      ?.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: { width: { ideal: 1280 }, height: { ideal: 720 } } })
      .then((s) => {
        if (cancelado) return s.getTracks().forEach((t) => t.stop());
        streamLocal.current = s;
        if (videoLocal.current) videoLocal.current.srcObject = s;
      })
      .catch(() => {
        // Sem câmera/microfone: ainda dá para participar por texto e legenda.
        setSemMidia(true);
        setMicLigado(false);
        setCamLigada(false);
      });
    return () => {
      cancelado = true;
    };
  }, []);

  // Tempo restante da sessão
  useEffect(() => {
    const tick = () => {
      const ms = new Date(fim).getTime() - Date.now();
      if (ms <= 0) return setRestante("Horário encerrado");
      const min = Math.ceil(ms / 60_000);
      setRestante(min >= 60 ? `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")} restantes` : `${min} min restantes`);
    };
    tick();
    const i = setInterval(tick, 15_000);
    return () => clearInterval(i);
  }, [fim]);

  // --------------------------------------------------------------- Envio de sinais e dados
  const enviarSinal = useCallback(
    (msg: Record<string, unknown>) => {
      canal.current.atual?.send({ type: "broadcast", event: "sinal", payload: { ...msg, de: papel } });
    },
    [papel],
  );

  const enviarDados = useCallback((d: Dados) => {
    const json = JSON.stringify(d);
    if (dc.current?.readyState === "open") dc.current.send(json);
    else canal.current.atual?.send({ type: "broadcast", event: "dados", payload: { json } });
  }, []);

  const falar = useCallback((t: string) => {
    if (!("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(t);
    u.lang = "pt-BR";
    speechSynthesis.speak(u);
  }, []);

  // --------------------------------------------------------------- Legenda (transcrever a própria fala)
  const pararTranscricao = useCallback(() => {
    querTranscrever.current = false;
    setTranscrevendo(false);
    setMinhaLegenda("");
    try {
      rec.current?.stop();
    } catch {}
  }, []);

  const iniciarTranscricao = useCallback(() => {
    const SR = reconhecimentoDisponivel();
    if (!SR) {
      setAviso("Este navegador não faz legenda ao vivo. Use Google Chrome ou Microsoft Edge.");
      return;
    }
    if (querTranscrever.current) return;
    querTranscrever.current = true;
    setTranscrevendo(true);

    const r = new SR();
    r.lang = "pt-BR";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const t = res[0].transcript.trim();
        if (!t) continue;
        const id = seqLegenda.current;
        enviarDados({ t: "legenda", id, texto: t, final: res.isFinal });
        setMinhaLegenda(res.isFinal ? "" : t);
        if (res.isFinal) {
          seqLegenda.current++;
          setHistorico((h) => [...h, { id: `eu-${id}-${Date.now()}`, texto: t, de: "eu", em: Date.now() }]);
        }
      }
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setAviso("O navegador bloqueou a legenda. Permita o uso do microfone para este site.");
        pararTranscricao();
      }
    };
    // O reconhecimento para sozinho depois de um tempo de silêncio: religamos.
    r.onend = () => {
      if (querTranscrever.current) setTimeout(() => querTranscrever.current && tryStart(r), 250);
    };
    rec.current = r;
    tryStart(r);

    function tryStart(x: ReconhecimentoVoz) {
      try {
        x.start();
      } catch {}
    }
  }, [enviarDados, pararTranscricao]);

  // --------------------------------------------------------------- Recebimento de dados (legenda/chat)
  const receberDados = useCallback(
    (json: string) => {
      let d: Dados;
      try {
        d = JSON.parse(json);
      } catch {
        return;
      }
      if (d.t === "legenda") {
        if (d.final) {
          setLegendaOutro(d.texto);
          setHistorico((h) => [...h, { id: `o-${d.id}-${Date.now()}`, texto: d.texto, de: "outro", em: Date.now() }]);
        } else {
          setLegendaOutro(d.texto);
        }
      } else if (d.t === "chat") {
        setMensagens((m) => (m.some((x) => x.id === d.id) ? m : [...m, { id: d.id, texto: d.texto, de: "outro", em: d.em }]));
        if (!chatAbertoRef.current) setNaoLidas((n) => n + 1);
        if (lerEmVozRef.current) falar(`${nomeOutro} escreveu: ${d.texto}`);
      } else if (d.t === "pedir-legenda") {
        if (streamLocal.current?.getAudioTracks().length) {
          setAviso(`${nomeOutro} pediu legenda. Sua fala está sendo transcrita.`);
          iniciarTranscricao();
        } else {
          setAviso(`${nomeOutro} pediu legenda, mas seu microfone não está disponível. Use o chat para escrever.`);
        }
      }
    },
    [falar, iniciarTranscricao, nomeOutro],
  );

  const configurarCanalDados = useCallback(
    (canalDados: RTCDataChannel) => {
      dc.current = canalDados;
      canalDados.onmessage = (e) => receberDados(String(e.data));
      canalDados.onopen = () => {
        if (!souAdmin && prefs.precisaLegenda) enviarDados({ t: "pedir-legenda" });
      };
    },
    [enviarDados, prefs.precisaLegenda, receberDados, souAdmin],
  );

  // --------------------------------------------------------------- WebRTC
  const fecharConexao = useCallback(() => {
    dc.current?.close();
    dc.current = null;
    pc.current?.close();
    pc.current = null;
    if (videoRemoto.current) videoRemoto.current.srcObject = null;
  }, []);

  const criarConexao = useCallback(() => {
    fecharConexao();
    const conn = new RTCPeerConnection({ iceServers: servidoresIce() });
    const s = streamLocal.current;
    if (s) s.getTracks().forEach((t) => conn.addTrack(t, s));
    if (!s?.getAudioTracks().length) conn.addTransceiver("audio", { direction: "recvonly" });
    if (!s?.getVideoTracks().length) conn.addTransceiver("video", { direction: "recvonly" });

    conn.ontrack = (e) => {
      const remoto = e.streams[0] ?? new MediaStream([e.track]);
      if (videoRemoto.current && videoRemoto.current.srcObject !== remoto) videoRemoto.current.srcObject = remoto;
    };
    conn.onicecandidate = (e) => {
      if (e.candidate) enviarSinal({ type: "ice", candidate: e.candidate.toJSON(), chamada: chamadaAtual.current });
    };
    conn.onconnectionstatechange = () => {
      const st = conn.connectionState;
      if (st === "connected") setConexao("conectado");
      else if (st === "connecting" || st === "new") setConexao("conectando");
      else if (st === "disconnected") setConexao("instavel");
      else if (st === "failed") {
        setConexao("instavel");
        if (reconectar.current) clearTimeout(reconectar.current);
        reconectar.current = setTimeout(() => {
          if (souAdmin) iniciarChamadaRef.current();
          else enviarSinal({ type: "pronto", resposta: false });
        }, 2000);
      }
    };
    conn.ondatachannel = (e) => configurarCanalDados(e.channel);
    pc.current = conn;
    return conn;
  }, [configurarCanalDados, enviarSinal, fecharConexao, souAdmin]);

  // Só o profissional faz a oferta (evita que os dois liguem ao mesmo tempo).
  const iniciarChamada = useCallback(async () => {
    if (!souAdmin) return;
    chamadaAtual.current = crypto.randomUUID();
    iceEspera.current = [];
    setConexao("conectando");
    const conn = criarConexao();
    configurarCanalDados(conn.createDataChannel("dados"));
    const oferta = await conn.createOffer();
    await conn.setLocalDescription(oferta);
    enviarSinal({ type: "oferta", sdp: conn.localDescription!.toJSON(), chamada: chamadaAtual.current });
  }, [configurarCanalDados, criarConexao, enviarSinal, souAdmin]);

  useEffect(() => {
    iniciarChamadaRef.current = iniciarChamada;
  }, [iniciarChamada]);

  const aplicarIceEmEspera = useCallback(async () => {
    const conn = pc.current;
    if (!conn?.remoteDescription) return;
    const pendentes = iceEspera.current.filter((x) => x.chamada === chamadaAtual.current);
    iceEspera.current = iceEspera.current.filter((x) => x.chamada !== chamadaAtual.current);
    for (const x of pendentes) await conn.addIceCandidate(x.c).catch(() => {});
  }, []);

  const receberSinal = useCallback(
    async (m: Sinal) => {
      if (m.de === papel) return;
      switch (m.type) {
        case "pronto":
          setOutroPresente(true);
          if (souAdmin) await iniciarChamadaRef.current();
          else if (!m.resposta) enviarSinal({ type: "pronto", resposta: true });
          break;
        case "oferta": {
          if (souAdmin) return;
          chamadaAtual.current = m.chamada;
          setConexao("conectando");
          const conn = criarConexao();
          await conn.setRemoteDescription(m.sdp);
          const resposta = await conn.createAnswer();
          await conn.setLocalDescription(resposta);
          enviarSinal({ type: "resposta", sdp: conn.localDescription!.toJSON(), chamada: m.chamada });
          await aplicarIceEmEspera();
          break;
        }
        case "resposta":
          if (!souAdmin || m.chamada !== chamadaAtual.current) return;
          if (pc.current?.signalingState === "have-local-offer") {
            await pc.current.setRemoteDescription(m.sdp);
            await aplicarIceEmEspera();
          }
          break;
        case "ice":
          if (m.chamada === chamadaAtual.current && pc.current?.remoteDescription) {
            await pc.current.addIceCandidate(m.candidate).catch(() => {});
          } else {
            iceEspera.current.push({ chamada: m.chamada, c: m.candidate });
          }
          break;
        case "saiu":
          setOutroPresente(false);
          setConexao("aguardando");
          setOutroFalando(false);
          fecharConexao();
          break;
      }
    },
    [aplicarIceEmEspera, criarConexao, enviarSinal, fecharConexao, papel, souAdmin],
  );

  // --------------------------------------------------------------- Entrar na sala
  async function entrar() {
    setErro("");
    const supabase = criarClienteNavegador();
    const { error } = await supabase.rpc("registrar_entrada", { p_consulta: consultaId });
    if (error) {
      setErro(error.message);
      return;
    }
    await supabase.realtime.setAuth();
    const ch = supabase.channel(`sala:${consultaId}`, {
      config: { private: true, broadcast: { self: false }, presence: { key: papel } },
    });
    ch.on("broadcast", { event: "sinal" }, ({ payload }: { payload: unknown }) => void receberSinal(payload as Sinal));
    ch.on("broadcast", { event: "dados" }, ({ payload }: { payload: unknown }) => receberDados((payload as { json: string }).json));
    ch.on("presence", { event: "sync" }, () => {
      const estado = ch.presenceState();
      const outro = souAdmin ? "paciente" : "profissional";
      setOutroPresente(!!estado[outro]?.length);
    });
    ch.subscribe((status: string) => {
      if (status === "SUBSCRIBED") {
        void ch.track({ papel, em: Date.now() });
        enviarSinal({ type: "pronto", resposta: false });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        setAviso("A conexão com a sala oscilou. Tentando de novo…");
      }
    });
    canal.current.atual = ch;
    setFase("sala");
    if (souAdmin && prefs.precisaLegenda) {
      if (streamLocal.current?.getAudioTracks().length) iniciarTranscricao();
      else setAviso(`${nomeOutro} precisa de legenda, mas seu microfone não está disponível. Use o chat para escrever.`);
    }
  }

  const sair = useCallback(() => {
    enviarSinal({ type: "saiu" });
    pararTranscricao();
    fecharConexao();
    streamLocal.current?.getTracks().forEach((t) => t.stop());
    const ch = canal.current.atual;
    if (ch) criarClienteNavegador().removeChannel(ch);
    canal.current.atual = null;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    setFase("encerrada");
  }, [enviarSinal, fecharConexao, pararTranscricao]);

  // Fecha tudo ao sair da página
  useEffect(() => {
    const holder = canal.current;
    const aoSair = () => enviarSinal({ type: "saiu" });
    window.addEventListener("pagehide", aoSair);
    return () => {
      window.removeEventListener("pagehide", aoSair);
      querTranscrever.current = false;
      try {
        rec.current?.stop();
      } catch {}
      pc.current?.close();
      streamLocal.current?.getTracks().forEach((t) => t.stop());
      if (holder.atual) criarClienteNavegador().removeChannel(holder.atual);
    };
  }, [enviarSinal]);

  // O vídeo local precisa ser religado quando a tela muda de "preparar" para "sala"
  useEffect(() => {
    if (videoLocal.current && streamLocal.current) videoLocal.current.srcObject = streamLocal.current;
  }, [fase]);

  // --------------------------------------------------------------- Indicador visual de quem está falando
  useEffect(() => {
    if (fase !== "sala" || conexao !== "conectado") return;
    const s = videoRemoto.current?.srcObject as MediaStream | null;
    if (!s?.getAudioTracks().length) return;
    const ctx = new AudioContext();
    const analisador = ctx.createAnalyser();
    analisador.fftSize = 512;
    ctx.createMediaStreamSource(s).connect(analisador);
    const buf = new Uint8Array(analisador.frequencyBinCount);
    const i = setInterval(() => {
      analisador.getByteTimeDomainData(buf);
      let soma = 0;
      for (const v of buf) soma += (v - 128) ** 2;
      setOutroFalando(Math.sqrt(soma / buf.length) > 6);
    }, 200);
    return () => {
      clearInterval(i);
      void ctx.close();
    };
  }, [fase, conexao]);

  // Some com a legenda do outro depois de alguns segundos de silêncio
  useEffect(() => {
    if (!legendaOutro) return;
    const t = setTimeout(() => setLegendaOutro(""), 6000);
    return () => clearTimeout(t);
  }, [legendaOutro]);

  useEffect(() => {
    fimChatRef.current?.scrollIntoView({ block: "end" });
  }, [mensagens]);

  // --------------------------------------------------------------- Controles
  function alternarMic() {
    const novo = !micLigado;
    streamLocal.current?.getAudioTracks().forEach((t) => (t.enabled = novo));
    setMicLigado(novo);
    if (!novo && transcrevendo) {
      try {
        rec.current?.stop();
      } catch {}
    }
  }

  function alternarCam() {
    const novo = !camLigada;
    streamLocal.current?.getVideoTracks().forEach((t) => (t.enabled = novo));
    setCamLigada(novo);
  }

  function enviarMensagem(e: React.FormEvent) {
    e.preventDefault();
    const t = texto.trim();
    if (!t) return;
    const msg = { t: "chat" as const, id: crypto.randomUUID(), texto: t, em: Date.now() };
    enviarDados(msg);
    setMensagens((m) => [...m, { id: msg.id, texto: t, de: "eu", em: msg.em }]);
    setTexto("");
  }

  const legendaClasse = TAMANHOS_LEGENDA[tamLegenda];
  const statusTexto =
    conexao === "conectado"
      ? `Conectado com ${nomeOutro}`
      : outroPresente
        ? "Conectando…"
        : `Aguardando ${nomeOutro} entrar…`;

  // =============================================================== Telas
  if (fase === "encerrada") {
    return (
      <main id="conteudo" className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 px-4 py-12">
        <h1 className="titulo-pagina">Você saiu da sessão</h1>
        <p className="cartao">A chamada foi encerrada. A legenda e o chat não foram gravados.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-contorno" onClick={() => window.location.reload()}>Voltar para a sala</button>
          <Link href={voltar} className="btn-primario">Ir para minha área</Link>
        </div>
      </main>
    );
  }

  if (fase === "preparar") {
    return (
      <main id="conteudo" className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <h1 className="titulo-pagina">Antes de entrar</h1>
        <p className="mt-1 text-texto-suave">Confira sua câmera e seu microfone. Sessão com {nomeOutro}.</p>
        <div className="mt-6 grid gap-6 md:grid-cols-[1.4fr_1fr]">
          <div className="relative aspect-video overflow-hidden rounded-2xl bg-slate-900">
            <video ref={videoLocal} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" aria-label="Sua câmera" />
            {semMidia && (
              <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-lg text-white">
                Não conseguimos acessar câmera e microfone. Você ainda pode entrar e conversar por texto.
              </p>
            )}
          </div>
          <div className="space-y-4">
            <ul className="space-y-2">
              <li className="aviso-info">🔒 A chamada vai direto entre você e {nomeOutro}. Nada é gravado.</li>
              <li className="aviso-info">
                💬 Legenda ao vivo:{" "}
                {suportaLegenda ? "disponível neste navegador." : "não funciona neste navegador. Use Chrome ou Edge."}
              </li>
              <li className="aviso-info">⌨️ Você também pode conversar por texto no chat.</li>
              {souAdmin && prefs.precisaLegenda && <li className="aviso-alerta">Paciente precisa de legenda: a transcrição da sua fala vai ligar sozinha.</li>}
              {souAdmin && prefs.usaLibras && <li className="aviso-alerta">Paciente usa Libras.</li>}
            </ul>
            {erro && <p className="aviso-erro" role="alert">{erro}</p>}
            <button type="button" className="btn-secundario w-full text-lg" onClick={entrar}>Entrar na sessão</button>
            <Link href={voltar} className="btn-contorno w-full">Voltar</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main id="conteudo" className="flex flex-1 flex-col bg-slate-950 text-white">
      <h1 className="sr-only">Sessão com {nomeOutro}</h1>

      <div className="flex flex-wrap items-center gap-3 px-4 py-2 text-sm">
        <span role="status" aria-live="polite" className="font-bold">
          <span aria-hidden="true" className={`mr-2 inline-block h-3 w-3 rounded-full ${conexao === "conectado" ? "bg-green-400" : conexao === "instavel" ? "bg-amber-400" : "bg-slate-400"}`} />
          {conexao === "instavel" ? "Conexão instável, reconectando…" : statusTexto}
        </span>
        <span className="text-slate-300">{restante}</span>
        {transcrevendo && <span className="rounded-full bg-pink-200 px-3 py-1 font-bold text-pink-950">Sua fala está sendo legendada</span>}
      </div>

      {aviso && (
        <div role="alert" className="mx-4 mb-2 flex items-start justify-between gap-3 rounded-xl bg-amber-100 px-4 py-3 text-amber-950">
          <span>{aviso}</span>
          <button type="button" className="font-bold underline" onClick={() => setAviso("")}>Fechar</button>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-3 lg:flex-row">
        {/* Vídeo */}
        <div className="relative min-h-[50vh] flex-1 overflow-hidden rounded-2xl bg-slate-900">
          <video
            ref={videoRemoto}
            autoPlay
            playsInline
            className={`h-full w-full object-contain ${outroFalando ? "outline outline-4 -outline-offset-4 outline-sky-300" : ""}`}
            aria-label={`Vídeo de ${nomeOutro}`}
          />
          {conexao !== "conectado" && (
            <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-xl text-slate-200">{statusTexto}</p>
          )}
          {outroFalando && (
            <span className="absolute left-3 top-3 rounded-full bg-sky-300 px-3 py-1 text-sm font-bold text-sky-950">
              🔊 {nomeOutro} está falando
            </span>
          )}

          {/* Legenda ao vivo da outra pessoa */}
          {legendaOutro && (
            <div className="absolute inset-x-0 bottom-4 flex justify-center px-4" aria-hidden={anunciarLegendas ? undefined : true}>
              <p className={`max-w-4xl rounded-xl bg-black/85 px-5 py-3 text-center font-bold leading-snug text-white ${legendaClasse}`}>
                {legendaOutro}
              </p>
            </div>
          )}

          <video
            ref={videoLocal}
            autoPlay
            playsInline
            muted
            className={`absolute bottom-3 right-3 w-32 rounded-xl border-2 border-white/70 -scale-x-100 object-cover sm:w-48 ${camLigada ? "" : "opacity-0"}`}
            aria-label="Sua câmera"
          />
          {minhaLegenda && (
            <p className="absolute right-3 top-3 max-w-xs rounded-lg bg-pink-200/95 px-3 py-1 text-sm text-pink-950">
              Você: {minhaLegenda}
            </p>
          )}
        </div>

        {/* Painel lateral: transcrição e chat */}
        {(verTranscricao || chatAberto) && (
          <aside className="flex w-full flex-col gap-3 lg:w-96">
            {verTranscricao && (
              <section aria-labelledby="t-transc" className="flex max-h-[40vh] min-h-40 flex-1 flex-col rounded-2xl bg-white p-3 text-slate-900 lg:max-h-none">
                <h2 id="t-transc" className="font-bold">Transcrição da sessão <span className="font-normal text-slate-600">(não é salva)</span></h2>
                <ol className="mt-2 flex-1 space-y-2 overflow-y-auto" aria-live={anunciarLegendas ? "polite" : "off"}>
                  {historico.map((l) => (
                    <li key={l.id} className={tamLegenda >= 3 ? "text-xl" : "text-base"}>
                      <strong className={l.de === "eu" ? "text-pink-800" : "text-sky-800"}>{l.de === "eu" ? "Você" : nomeOutro}:</strong> {l.texto}
                    </li>
                  ))}
                  {!historico.length && <li className="text-slate-600">As falas aparecem aqui.</li>}
                </ol>
                <label className="mt-2 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={anunciarLegendas} onChange={(e) => setAnunciarLegendas(e.target.checked)} className="h-5 w-5" />
                  Anunciar no leitor de tela
                </label>
              </section>
            )}

            {chatAberto && (
              <section aria-labelledby="t-chat" className="flex max-h-[50vh] min-h-64 flex-1 flex-col rounded-2xl bg-white p-3 text-slate-900 lg:max-h-none">
                <h2 id="t-chat" className="font-bold">Chat <span className="font-normal text-slate-600">(não é salvo)</span></h2>
                <ol className="mt-2 flex-1 space-y-2 overflow-y-auto" aria-live="polite">
                  {mensagens.map((m) => (
                    <li key={m.id} className={`max-w-[85%] rounded-xl px-3 py-2 ${tamLegenda >= 3 ? "text-xl" : ""} ${m.de === "eu" ? "ml-auto bg-pink-100" : "bg-sky-100"}`}>
                      <span className="sr-only">{m.de === "eu" ? "Você" : nomeOutro}: </span>
                      {m.texto}
                    </li>
                  ))}
                  <div ref={fimChatRef} />
                </ol>
                <form onSubmit={enviarMensagem} className="mt-2 flex gap-2">
                  <label htmlFor="msg" className="sr-only">Escreva uma mensagem</label>
                  <input
                    id="msg"
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    autoComplete="off"
                    placeholder="Escreva aqui…"
                    className="min-h-12 flex-1 rounded-xl border-2 border-slate-300 px-3"
                  />
                  <button type="submit" className="rounded-xl bg-sky-800 px-4 font-bold text-white">Enviar</button>
                </form>
                <label className="mt-2 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={lerEmVoz} onChange={(e) => setLerEmVoz(e.target.checked)} className="h-5 w-5" />
                  Ler mensagens recebidas em voz alta
                </label>
              </section>
            )}
          </aside>
        )}
      </div>

      {/* Barra de controles */}
      <nav aria-label="Controles da chamada" className="flex flex-wrap items-center justify-center gap-2 border-t border-white/10 bg-slate-900 px-3 py-3">
        <BotaoControle ativo={micLigado} onClick={alternarMic} disabled={semMidia} rotuloLigado="🎤 Microfone ligado" rotuloDesligado="🔇 Microfone desligado" />
        <BotaoControle ativo={camLigada} onClick={alternarCam} disabled={semMidia} rotuloLigado="📷 Câmera ligada" rotuloDesligado="🚫 Câmera desligada" />
        <BotaoControle
          ativo={transcrevendo}
          onClick={() => (transcrevendo ? pararTranscricao() : iniciarTranscricao())}
          disabled={!suportaLegenda || semMidia}
          rotuloLigado="💬 Legendando minha fala"
          rotuloDesligado="💬 Legendar minha fala"
        />
        <BotaoControle ativo={verTranscricao} onClick={() => setVerTranscricao((v) => !v)} rotuloLigado="📝 Esconder transcrição" rotuloDesligado="📝 Ver transcrição" />
        <BotaoControle
          ativo={chatAberto}
          onClick={() => {
            setChatAberto((v) => !v);
            setNaoLidas(0);
          }}
          rotuloLigado="⌨️ Fechar chat"
          rotuloDesligado={`⌨️ Chat${naoLidas ? ` (${naoLidas} nova${naoLidas > 1 ? "s" : ""})` : ""}`}
        />
        <div className="flex items-center gap-1" role="group" aria-label="Tamanho da legenda">
          <button type="button" className="min-h-12 rounded-xl bg-slate-700 px-3 font-bold" onClick={() => setTamLegenda((t) => Math.max(0, t - 1))} aria-label="Diminuir legenda">A−</button>
          <button type="button" className="min-h-12 rounded-xl bg-slate-700 px-3 font-bold" onClick={() => setTamLegenda((t) => Math.min(TAMANHOS_LEGENDA.length - 1, t + 1))} aria-label="Aumentar legenda">A+</button>
        </div>
        <button type="button" onClick={sair} className="min-h-12 rounded-xl bg-red-700 px-5 font-bold text-white hover:bg-red-600">
          Sair da sessão
        </button>
      </nav>
    </main>
  );
}

type RTCChannelRef = { atual: RealtimeChannel | null };

function BotaoControle({
  ativo,
  onClick,
  rotuloLigado,
  rotuloDesligado,
  disabled,
}: {
  ativo: boolean;
  onClick: () => void;
  rotuloLigado: string;
  rotuloDesligado: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      disabled={disabled}
      className={`min-h-12 rounded-xl px-4 font-bold disabled:opacity-40 ${ativo ? "bg-sky-200 text-sky-950" : "bg-slate-700 text-white hover:bg-slate-600"}`}
    >
      {ativo ? rotuloLigado : rotuloDesligado}
    </button>
  );
}
