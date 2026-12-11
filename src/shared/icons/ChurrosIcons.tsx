import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

export function ChurrosStarIcon({ size = 24, className = '', ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`.trim()} {...rest}>
      <circle cx="12" cy="12" r="9" vectorEffect="non-scaling-stroke" />
      <path d="M12 6.5L13.7 10.1L17.6 10.6L14.7 13.3L15.4 17.2L12 15.3L8.6 17.2L9.3 13.3L6.4 10.6L10.3 10.1L12 6.5Z" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function QrCounterIcon({ size = 24, className = '', ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`.trim()} {...rest}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" vectorEffect="non-scaling-stroke" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" vectorEffect="non-scaling-stroke" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" vectorEffect="non-scaling-stroke" />
      <path d="M14 14H17V17H14Z" vectorEffect="non-scaling-stroke" />
      <path d="M18.5 14V20.5H14" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function ShieldLockIcon({ size = 24, className = '', ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`.trim()} {...rest}>
      <rect x="5" y="11" width="14" height="9.5" rx="2.5" vectorEffect="non-scaling-stroke" />
      <path d="M8.5 11V7.5a3.5 3.5 0 0 1 7 0V11" vectorEffect="non-scaling-stroke" />
      <circle cx="12" cy="15.7" r="1.2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function CopyCheckIcon({ size = 24, className = '', ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`.trim()} {...rest}>
      <rect x="9" y="9" width="11" height="11" rx="2" vectorEffect="non-scaling-stroke" />
      <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5V4.5A1.5 1.5 0 0 1 4.5 3H13.5A1.5 1.5 0 0 1 15 4.5V5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function GiftStampIcon({ size = 24, className = '', ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`.trim()} {...rest}>
      <rect x="3.5" y="9" width="17" height="11.5" rx="2" vectorEffect="non-scaling-stroke" />
      <path d="M12 9V20.5" vectorEffect="non-scaling-stroke" />
      <path d="M3.5 13H20.5" vectorEffect="non-scaling-stroke" />
      <path d="M12 9C9.5 9 7.5 7.4 7.5 5.6C7.5 4.4 8.5 3.5 9.7 3.5C11.1 3.5 12 5.2 12 9Z" vectorEffect="non-scaling-stroke" />
      <path d="M12 9C14.5 9 16.5 7.4 16.5 5.6C16.5 4.4 15.5 3.5 14.3 3.5C12.9 3.5 12 5.2 12 9Z" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function SearchUserIcon({ size = 24, className = '', ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`.trim()} {...rest}>
      <circle cx="10.5" cy="10.5" r="6.5" vectorEffect="non-scaling-stroke" />
      <path d="M15.4 15.4L20.5 20.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function PrinterIcon({ size = 24, className = '', ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`.trim()} {...rest}>
      <path d="M6.5 9V4H17.5V9" vectorEffect="non-scaling-stroke" />
      <rect x="3.5" y="9" width="17" height="7.5" rx="2" vectorEffect="non-scaling-stroke" />
      <rect x="6.5" y="14" width="11" height="6" rx="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function DownloadIcon({ size = 24, className = '', ...rest }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`.trim()} {...rest}>
      <path d="M12 4V15.5" vectorEffect="non-scaling-stroke" />
      <path d="M7.5 11.5L12 16L16.5 11.5" vectorEffect="non-scaling-stroke" />
      <path d="M4.5 19.5H19.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
