import { CAR_BRANDS } from "@/components/public/homeLogos"

const brands = Object.entries(CAR_BRANDS)

function BrandGroup({ hidden = false }: { hidden?: boolean }) {
  return (
    <div className="brand-group" aria-hidden={hidden || undefined}>
      {brands.map(([name, path]) => (
        <div className="brand-item" key={`${name}-${hidden ? "copy" : "main"}`}>
          <svg viewBox="0 0 24 24" role="img" aria-label={name}>
            <path d={path} />
          </svg>
          <span>{name}</span>
        </div>
      ))}
    </div>
  )
}

export function BrandMarquee() {
  return (
    <section className="brand-strip" aria-label="Vehicle brands we support">
      <div className="brand-track">
        <BrandGroup />
        <BrandGroup hidden />
      </div>
    </section>
  )
}
