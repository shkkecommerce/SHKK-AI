import React from 'react';

interface BrandMarkProps {
  onClick?: () => void;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ onClick }) => {
  const content = (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span className="w-7 h-7 rounded-lg bg-[#F5F3F0] flex items-center justify-center shadow-xs">
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M15.5 7.2C14.4 6.1 12.8 5.6 11.2 5.8C8.8 6.1 7.5 7.5 7.6 9.3C7.7 11.1 9.5 11.7 12.1 12.2C14.7 12.7 16.5 13.4 16.6 15.5C16.7 17.6 14.8 18.8 12.1 18.8C10 18.8 8.3 18.1 7.2 16.8"
            stroke="#0A0807"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="text-[16px] font-bold tracking-tight text-[#F5F3F0]">
        shkk ai
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2A06B] rounded-lg cursor-pointer"
      >
        {content}
      </button>
    );
  }

  return (
    <a
      href="#home"
      className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2A06B] rounded-lg"
    >
      {content}
    </a>
  );
};
