const THEMES = ['dark', 'light'] as const;

// Pixel widths each screenshot is saved at, and the shape it was captured in
export const SCREENSHOT_SHAPES = {
  phone: { widths: [480, 960], width: 1320, height: 2868 },
  wide: { widths: [960, 1920], width: 1920, height: 1080 },
} as const;

export type ScreenshotShape = keyof typeof SCREENSHOT_SHAPES;

interface ThemedScreenshotProps {
  // Folder holding dark/ and light/ subfolders of <file>-<width>.<avif|webp>,
  // or the files themselves when themed is false
  basePath: string;
  file: string;
  alt: string;
  sizes: string;
  shape?: ScreenshotShape;
  // False for an app with a single look, shown the same in both site themes
  themed?: boolean;
}

// Renders both theme variants and hides one with CSS, so the right set is
// chosen before hydration. Lazy images that are display:none are never
// fetched (eager ones would be, so this is always lazy; lazy images already
// in view still load right away).
export default function ThemedScreenshot({
  basePath,
  file,
  alt,
  sizes,
  shape = 'phone',
  themed = true,
}: ThemedScreenshotProps) {
  const { widths, width, height } = SCREENSHOT_SHAPES[shape];

  const picture = (folder: string, className?: string) => {
    const src = (w: number, ext: string) => `${folder}/${file}-${w}.${ext}`;
    const srcSet = (ext: string) =>
      widths.map((w) => `${src(w, ext)} ${w}w`).join(', ');
    return (
      <picture key={folder} className={className}>
        <source type="image/avif" srcSet={srcSet('avif')} sizes={sizes} />
        <img
          src={src(widths[1], 'webp')}
          srcSet={srcSet('webp')}
          sizes={sizes}
          alt={alt}
          width={width}
          height={height}
          loading="lazy"
          decoding="async"
          className="h-auto w-full"
        />
      </picture>
    );
  };

  if (!themed) return picture(basePath);

  return THEMES.map((theme) =>
    picture(
      `${basePath}/${theme}`,
      theme === 'dark' ? 'hidden dark:block' : 'dark:hidden'
    )
  );
}
