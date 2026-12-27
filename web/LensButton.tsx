import lensIcon from "./lens.png";
import "./LensButton.css";

export function LensButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      className="lens-button"
      aria-label="Lens menu"
      title="Lens menu"
      onClick={onClick}
    >
      <img src={lensIcon} width={26} height={26} alt="" draggable={false} />
      Lens
    </button>
  );
}
