import { Reveal } from "./reveal";

export function SectionHead({ label, index, light = false }: { label: string; index?: string; light?: boolean }) {
  return (
    <Reveal>
      <div className="divider" aria-hidden="true" />
      <div className="section-head">
        <span className="label">{label}</span>
        {index && (
          <span className="section-head__index mono latin" style={light ? { color: "#52525b" } : undefined}>
            {index}
          </span>
        )}
      </div>
    </Reveal>
  );
}
