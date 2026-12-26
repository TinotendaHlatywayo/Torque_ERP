import { ProductVisual } from '@/components/public/ProductVisual'
import { cn } from '@/lib/utils'

type ProductPhotoProps = {
  src: string | null | undefined
  alt: string
  className?: string
  imageClassName?: string
  caption?: string
  eager?: boolean
}

export function ProductPhoto({ src, alt, className, imageClassName, caption = 'Part photo', eager = false }: ProductPhotoProps) {
  return (
    <ProductVisual
      src={src}
      alt={alt}
      caption={caption}
      className={cn('aspect-[4/3]', className)}
      imageClassName={imageClassName}
      eager={eager}
    />
  )
}
