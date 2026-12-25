import ThemedScreenshot from '@/app/components/ThemedScreenshot';
import { phoneScreenshots, wallScreenshots } from './screenshots';

// The kitchen display with a phone standing at its corner
export default function HubDevices({
  wallSizes,
  phoneSizes,
}: {
  wallSizes: string;
  phoneSizes: string;
}) {
  const wall = wallScreenshots[0];
  const phone = phoneScreenshots[1];
  return (
    <div className="relative w-full pr-[16%] pb-[4%]">
      <div className="overflow-hidden rounded-lg border-4 border-gray-900 bg-gray-900 shadow-xl sm:rounded-2xl sm:border-8 dark:border-gray-700">
        <ThemedScreenshot
          basePath="/family-hub/wall"
          file={wall.file}
          alt={wall.alt}
          sizes={wallSizes}
          shape="wide"
          themed={false}
        />
      </div>
      <div className="absolute right-0 bottom-0 w-[19%] overflow-hidden rounded-lg border-2 border-gray-900 bg-gray-900 shadow-2xl transition-transform duration-300 group-hover:-translate-y-1 sm:rounded-[1.25rem] sm:border-4 dark:border-gray-700">
        <ThemedScreenshot
          basePath="/family-hub/phone"
          file={phone.file}
          alt={phone.alt}
          sizes={phoneSizes}
          themed={false}
        />
      </div>
    </div>
  );
}
