import { useEffect, type CSSProperties } from "react";
import { PEN_CAPACITY, PETS, type PetId } from "@/lib/pets";

type PetStyle = CSSProperties & Record<`--${string}`, string>;

export function PetPen({ penNumber, petIds, onClose }: { penNumber: number; petIds: PetId[]; onClose: () => void }) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div
      className="pen-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="pen-modal" role="dialog" aria-modal="true" aria-labelledby="pen-dialog-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 id="pen-dialog-title" className="font-display text-2xl">{penNumber} 号宠物圈</h2>
            <p className="text-sm text-muted-foreground">{petIds.length} / {PEN_CAPACITY} 只宠物</p>
          </div>
          <button type="button" autoFocus onClick={onClose} className="tab" aria-label="关闭宠物圈">关闭</button>
        </div>
        <div className="pen-yard" aria-label={`${penNumber} 号圈里走动的宠物`}>
          {petIds.length === 0 && <p className="pen-empty">这个圈还是空的，去商店买只宠物吧！</p>}
          {petIds.map((id, index) => {
            const pet = PETS.find((item) => item.id === id)!;
            const style: PetStyle = {
              left: `${7 + (index * 29) % 70}%`,
              top: `${9 + (index * 41) % 58}%`,
              animationDelay: `${-index * 0.73}s`,
              animationDuration: `${5.5 + (index % 4) * 0.8}s`,
              "--walk-x": `${index % 2 === 0 ? 34 : -38}px`,
              "--walk-y": `${index % 3 === 0 ? -27 : 25}px`,
            };
            return (
              <img
                key={`${id}-${index}`}
                src={pet.img}
                alt={pet.name}
                title={pet.name}
                className="pen-pet"
                style={style}
              />
            );
          })}
        </div>
        <p className="mt-3 text-center text-sm text-muted-foreground">宠物们正在圈里走来走去，点击圈外或按 Esc 关闭。</p>
      </section>
    </div>
  );
}
