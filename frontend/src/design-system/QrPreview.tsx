// Deterministic, stylized QR-pattern preview generated from the table's
// token — visually conveys "this prints to a scannable code" without
// depending on an external QR-rendering service. Swap for a real QR
// renderer fed by the verified backend token when wiring the live API.
function hashToGrid(token: string, size = 9): boolean[] {
  let seed = 0;
  for (let i = 0; i < token.length; i++) seed = (seed * 31 + token.charCodeAt(i)) >>> 0;
  const cells: boolean[] = [];
  for (let i = 0; i < size * size; i++) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    cells.push((seed >>> 16) % 2 === 0);
  }
  return cells;
}

export function QrPreview({ token, size = 120 }: { token: string; size?: number }) {
  const gridSize = 9;
  const cells = hashToGrid(token, gridSize);
  const cell = size / gridSize;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`QR code for table token ${token}`} className="rounded-lg bg-white p-1">
      <rect width={size} height={size} fill="#FFFFFF" />
      {cells.map((on, i) => {
        const x = (i % gridSize) * cell;
        const y = Math.floor(i / gridSize) * cell;
        // Keep the three corner "finder" squares solid, like a real QR code, for visual authenticity.
        const isCorner =
          (x < cell * 2 && y < cell * 2) ||
          (x > size - cell * 3 && y < cell * 2) ||
          (x < cell * 2 && y > size - cell * 3);
        return (on || isCorner) ? <rect key={i} x={x} y={y} width={cell} height={cell} fill="#38251D" /> : null;
      })}
    </svg>
  );
}
