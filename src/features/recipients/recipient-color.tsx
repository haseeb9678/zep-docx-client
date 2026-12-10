export const recipientPalette = [
  { name: "Blue", hex: "#2563EB" },
  { name: "Green", hex: "#16A34A" },
  { name: "Purple", hex: "#9333EA" },
  { name: "Orange", hex: "#EA580C" },
  { name: "Pink", hex: "#DB2777" },
  { name: "Teal", hex: "#0D9488" },
  { name: "Indigo", hex: "#4F46E5" },
  { name: "Amber", hex: "#D97706" },
] as const;

export function recipientColor({ id, colorIndex }: { id: string; colorIndex?: number | null }) {
  const index = colorIndex ?? Number.parseInt(id.slice(-2), 16) % recipientPalette.length;
  return recipientPalette[index] ?? recipientPalette[0];
}

export function RecipientDot({ recipient }: { recipient: Parameters<typeof recipientColor>[0] }) {
  const color = recipientColor(recipient);
  return <span aria-hidden="true" className="inline-block size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color.hex }} />;
}
