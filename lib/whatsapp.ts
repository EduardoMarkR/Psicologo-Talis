/** Link gratuito do WhatsApp com a mensagem pronta (abre o app; nada é enviado automaticamente). */
export function linkWhatsApp(telefone: string | null | undefined, mensagem: string) {
  let n = (telefone ?? "").replace(/\D/g, "");
  if (!n) return null;
  if (n.length <= 11) n = `55${n}`;
  return `https://wa.me/${n}?text=${encodeURIComponent(mensagem)}`;
}
