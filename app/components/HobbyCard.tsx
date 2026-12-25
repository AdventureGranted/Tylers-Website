'use client';

import { useRouter } from 'next/navigation';
import Image from 'next/image';
import ImageCarousel from './ImageCarousel';
import BeforeAfterToggle from './BeforeAfterToggle';
import { HiOutlinePhotograph } from 'react-icons/hi';

// Rendered width of the image inside a card: one column below md, then two
// columns capped by the grid's max-w-6xl, minus card and frame padding.
const CARD_IMAGE_SIZES =
  '(min-width: 1184px) 476px, (min-width: 768px) calc(50vw - 116px), calc(100vw - 116px)';

interface HobbyCardProps {
  slug: string;
  title: string;
  description: string | null;
  images: { url: string; alt: string | null; type?: string }[];
  beforeImageIndex?: number | null;
  afterImageIndex?: number | null;
  compareMode?: string | null;
  published?: boolean;
}

export default function HobbyCard({
  slug,
  title,
  description,
  images,
  beforeImageIndex,
  afterImageIndex,
  compareMode,
  published = true,
}: HobbyCardProps) {
  const router = useRouter();

  const handleCardClick = () => {
    router.push(`/hobbies/${slug}`);
  };

  // Filter to only images for before/after comparison (videos don't work well)
  const imageOnlyMedia = images.filter((img) => img.type !== 'video');
  const hasBeforeAfter = imageOnlyMedia.length >= 2 && compareMode !== 'single';

  // For single mode, use the afterImageIndex as the display image (or first image)
  // Must use imageOnlyMedia to match BeforeAfterToggle's filtered array
  const singleImageIndex = afterImageIndex ?? 0;
  const singleImage = imageOnlyMedia[singleImageIndex] || imageOnlyMedia[0];

  return (
    <div
      onClick={handleCardClick}
      className={`group relative flex h-full cursor-pointer flex-col rounded-3xl border bg-white p-6 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:bg-gray-800 dark:shadow-lg ${
        !published
          ? 'border-accent/50 opacity-75'
          : 'hover:border-accent/50 border-gray-300 dark:border-gray-700'
      }`}
    >
      {!published && (
        <span className="bg-accent-fill absolute top-3 right-3 z-10 rounded-full px-2.5 py-0.5 text-xs font-semibold text-gray-900">
          Draft
        </span>
      )}
      {images.length > 0 && (
        <div
          className="mb-4"
          onClick={(e) => e.stopPropagation()}
          onMouseUp={(e) => e.stopPropagation()}
        >
          {compareMode === 'single' && singleImage ? (
            <div className="rounded-2xl bg-white p-4 dark:bg-gray-700">
              <div className="mb-3 flex items-center">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-200">
                  <HiOutlinePhotograph className="text-accent" />
                  Featured Photo
                </h3>
              </div>
              <div className="relative aspect-video overflow-hidden rounded-lg border border-gray-300 bg-white dark:border-gray-700 dark:bg-gray-700">
                {singleImage.type === 'video' ? (
                  <video
                    src={singleImage.url}
                    className="h-full w-full object-cover"
                    controls
                    playsInline
                    preload="metadata"
                  />
                ) : (
                  <Image
                    src={singleImage.url}
                    alt={singleImage.alt || title}
                    fill
                    sizes={CARD_IMAGE_SIZES}
                    className="object-cover"
                  />
                )}
              </div>
            </div>
          ) : hasBeforeAfter ? (
            <BeforeAfterToggle
              images={images.map((img, i) => ({
                id: img.url,
                url: img.url,
                alt: img.alt,
                sortOrder: i,
                type: img.type,
              }))}
              readOnly
              sizes={CARD_IMAGE_SIZES}
              initialBeforeIndex={beforeImageIndex ?? undefined}
              initialAfterIndex={afterImageIndex ?? undefined}
              initialMode={(compareMode as 'toggle' | 'slider') ?? undefined}
            />
          ) : (
            <ImageCarousel images={images} />
          )}
        </div>
      )}
      <h2 className="text-accent group-hover:text-accent-strong dark:group-hover:text-accent-soft mb-1 text-2xl font-semibold transition-colors">
        {title}
      </h2>
      {description && (
        <p className="mb-3 line-clamp-2 text-gray-700 dark:text-gray-400">
          {description}
        </p>
      )}
      <span className="group-hover:text-accent mt-auto text-sm text-gray-500 transition-colors">
        View details →
      </span>
    </div>
  );
}
