import { piece } from "@tenon/contracts";
import { pieceLabel } from "@/lib/labels";
import { PieceIcon } from "./piece-icon";

export function PiecePicker() {
  return (
    <fieldset>
      <legend className="text-lg font-semibold">What is it?</legend>
      <div className="mt-3 grid grid-cols-2 gap-3 min-[30rem]:grid-cols-3">
        {piece.options.map((option) => (
          <label
            key={option}
            className="flex cursor-pointer flex-col gap-3 rounded-2xl border-2 border-line p-4 font-medium transition hover:border-edge has-checked:border-plum has-checked:bg-marigold-soft has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-plum"
          >
            <input
              type="radio"
              name="piece"
              value={option}
              defaultChecked={option === "chair"}
              className="sr-only"
            />
            <PieceIcon piece={option} />
            {pieceLabel[option]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
