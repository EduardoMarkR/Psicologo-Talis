/** Texto do admin em parágrafos (linha em branco separa parágrafos). */
export default function Paragrafos({ texto, className = "mt-3 whitespace-pre-line text-lg leading-relaxed" }: { texto: string; className?: string }) {
  return (
    <>
      {texto.split(/\n\s*\n/).map((p, i) => (
        <p key={i} className={className}>{p.trim()}</p>
      ))}
    </>
  );
}
