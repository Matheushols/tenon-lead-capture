import type { Piece } from "@tenon/contracts";

const paths: Record<Piece, string> = {
  chair: "M14 6h20v20H14zM10 26h28v6H10zM13 32v10M35 32v10",
  sofa: "M10 22v-8q0-4 4-4h20q4 0 4 4v8M4 22h6v8h28v-8h6v14H4zM9 36v5M39 36v5",
  table: "M4 14h40v6H4zM9 20v22M39 20v22M9 28h30",
  cabinet: "M8 6h32v34H8zM24 6v34M20 20v6M28 20v6M12 40v4M36 40v4",
  bed: "M5 8v34M5 34h38v8M5 26h38v8M43 26q0-6-6-6H20v6M9 20h7",
  other: "M8 40l18-18M22 12l14 14 5-5-14-14zM30 8l-5-3-6 6 3 4",
};

export function PieceIcon({ piece, className = "size-10" }: { piece: Piece; className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.75"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={paths[piece]} />
    </svg>
  );
}
