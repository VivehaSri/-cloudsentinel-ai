import React from 'react';

interface LogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const CloudSentinelLogo: React.FC<LogoProps> = ({
  compact = false,
  size = 'md',
  loading = false,
}) => {
  const iconDims = size === 'sm' ? 28 : size === 'lg' ? 44 : 34;

  return (
    <div className="flex items-center gap-2.5 min-w-0 select-none">
      <div
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: iconDims, height: iconDims }}
      >
        <svg
          width={iconDims}
          height={iconDims}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className={loading ? 'animate-pulse' : ''}
        >
          <defs>
            <linearGradient id="cs-shield-stroke" x1="8" y1="4" x2="32" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#398BFF" />
              <stop offset="60%" stopColor="#28D9E8" />
              <stop offset="100%" stopColor="#9275FF" />
            </linearGradient>
            <linearGradient id="cs-shield-fill" x1="20" y1="4" x2="20" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#17253A" />
              <stop offset="100%" stopColor="#0D1525" />
            </linearGradient>
          </defs>
          {/* Minimal geometric shield */}
          <path
            d="M20 3.5L6.5 8.9V19.2C6.5 27.6 12.1 33.8 20 36.8C27.9 33.8 33.5 27.6 33.5 19.2V8.9L20 3.5Z"
            fill="url(#cs-shield-fill)"
            stroke="url(#cs-shield-stroke)"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Subtle inner circuit horizon */}
          <path
            d="M12.2 21.8H27.8"
            stroke="#398BFF"
            strokeOpacity="0.28"
            strokeWidth="1"
            strokeLinecap="round"
          />
          {/* Cloud silhouette inside shield */}
          <path
            d="M14.4 23.2H25.7C27.5 23.2 28.9 21.8 28.9 20.05C28.9 18.42 27.66 17.08 26.07 16.92C25.56 14.35 23.3 12.4 20.58 12.4C17.87 12.4 15.63 14.31 15.1 16.86C13.38 17.05 12.05 18.5 12.05 20.26C12.05 21.9 13.1 23.2 14.4 23.2Z"
            stroke="#28D9E8"
            strokeWidth="1.55"
            strokeLinejoin="round"
            fill="rgba(40, 217, 232, 0.08)"
          />
          {/* Minimal AI network node triad */}
          <line x1="17.2" y1="19.6" x2="20" y2="16.4" stroke="#F4F7FC" strokeOpacity="0.7" strokeWidth="1" />
          <line x1="22.8" y1="19.6" x2="20" y2="16.4" stroke="#F4F7FC" strokeOpacity="0.7" strokeWidth="1" />
          <line x1="17.2" y1="19.6" x2="22.8" y2="19.6" stroke="#398BFF" strokeOpacity="0.7" strokeWidth="1" />
          <circle cx="20" cy="16.4" r="1.45" fill="#F4F7FC" />
          <circle cx="17.2" cy="19.6" r="1.15" fill="#398BFF" />
          <circle cx="22.8" cy="19.6" r="1.15" fill="#28D9E8" />
        </svg>
        {loading && (
          <svg
            width={iconDims + 12}
            height={iconDims + 12}
            viewBox="0 0 52 52"
            fill="none"
            className="absolute animate-sentinel-spin pointer-events-none"
            aria-hidden="true"
          >
            <circle
              cx="26"
              cy="26"
              r="24"
              stroke="url(#cs-shield-stroke)"
              strokeWidth="1.4"
              strokeDasharray="36 115"
              strokeLinecap="round"
              opacity="0.7"
            />
          </svg>
        )}
      </div>

      {!compact && (
        <span
          className={`font-[var(--font-display)] font-semibold tracking-tight whitespace-nowrap shrink-0 text-primary ${
            size === 'lg' ? 'text-xl' : 'text-[15.5px]'
          }`}
        >
          CloudSentinel <span className="text-[#398BFF]">AI</span>
        </span>
      )}
    </div>
  );
};
