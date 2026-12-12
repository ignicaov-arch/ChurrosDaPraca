import { ChurrosStarIcon } from './icons/ChurrosIcons';
import type { PublicProgramConfig } from './types';

interface BrandMarkProps {
  config: PublicProgramConfig;
  size?: number;
  className?: string;
}

export function BrandMark({ config, size = 22, className = 'text-[#E8A85A]' }: BrandMarkProps) {
  if (config.logoImageKey) {
    return (
      <img
        src={`/cupom/media/${config.logoImageKey}`}
        alt={config.brandName}
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="shrink-0 rounded-lg object-cover"
      />
    );
  }
  return <ChurrosStarIcon size={size} className={className} />;
}
