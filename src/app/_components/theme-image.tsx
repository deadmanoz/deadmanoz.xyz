import Image, { type ImageProps } from "next/image";

type Props = Omit<ImageProps, "src"> & { src: string; paperSrc?: string };

/** The root theme CSS selects one image before hydration. Keeping both lazy
 * lets the browser defer the hidden file until the reader changes theme. */
export function ThemeImage({ src, paperSrc, alt, ...props }: Props) {
  if (!paperSrc) return <Image {...props} src={src} alt={alt} />;

  return (
    <>
      <Image {...props} src={src} alt={alt} loading="lazy" data-paper-src={paperSrc} />
      <Image {...props} src={paperSrc} alt={alt} loading="lazy" data-original-src={src} />
    </>
  );
}
