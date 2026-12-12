import React from 'react';

/**
 * 胖菜店長（主視覺可愛圓潤日系動漫風柴柴/米克斯小店長）與貓咪夥伴
 */
export function PetPairEmblem({ className = 'w-10 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 72 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* 胖菜店長 Tiny Chef Beret */}
      <ellipse
        cx="24"
        cy="9.5"
        rx="8.5"
        ry="4.2"
        fill="#FFFDF9"
        stroke="#4A3B32"
        strokeWidth="1.8"
      />
      <circle cx="24" cy="5.5" r="2.2" fill="#F4A261" stroke="#4A3B32" strokeWidth="1.5" />

      {/* 胖菜店長 Chubby Dog Face */}
      <path
        d="M8 17L12.5 8.5L19.5 14C22 13.3 26 13.3 28.5 14L35.5 8.5L40 17C42.5 20.8 43.2 25.5 41.8 30C40 36 33.5 40 24 40C14.5 40 8 36 6.2 30C4.8 25.5 5.5 20.8 8 17Z"
        fill="#F4B886"
        stroke="#4A3B32"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Chubby cream cheeks */}
      <ellipse cx="24" cy="30.5" rx="12.5" ry="8" fill="#FFF9F0" />
      <circle cx="17.8" cy="23.5" r="2" fill="#4A3B32" />
      <circle cx="17.2" cy="22.8" r="0.7" fill="#FFFFFF" />
      <circle cx="30.2" cy="23.5" r="2" fill="#4A3B32" />
      <circle cx="29.6" cy="22.8" r="0.7" fill="#FFFFFF" />
      {/* Rosy blush */}
      <ellipse cx="14" cy="27.5" rx="2.6" ry="1.5" fill="#F4978E" opacity="0.75" />
      <ellipse cx="34" cy="27.5" rx="2.6" ry="1.5" fill="#F4978E" opacity="0.75" />
      {/* Nose & smile */}
      <ellipse cx="24" cy="28" rx="2.6" ry="1.7" fill="#4A3B32" />
      <path
        d="M21 31.5C22.2 33 23.5 33 24 31.3C24.5 33 25.8 33 27 31.5"
        stroke="#4A3B32"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Sage green bandana */}
      <path
        d="M15 38.2C18.5 39.8 29.5 39.8 33 38.2L24 44.5L15 38.2Z"
        fill="#8AB17D"
        stroke="#4A3B32"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Cute Calico Kitty Buddy (Right) */}
      <path
        d="M40 23L42.5 14L48.5 19.5C50.5 19 53.5 19 55.5 19.5L61.5 14L64 23C65.5 26 65.8 30 64.5 33.5C62.8 38 57.8 41 52 41C46.2 41 41.2 38 39.5 33.5C38.2 30 38.5 26 40 23Z"
        fill="#FFFDF9"
        stroke="#4A3B32"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M42.5 15L47.5 19.5C45.5 20.8 43.2 21.5 41.2 21.2L42.5 15Z" fill="#F4A261" />
      <path d="M61.5 15L56.5 19.5C58.5 20.8 60.8 21.5 62.8 21.2L61.5 15Z" fill="#8AB17D" opacity="0.85" />
      <circle cx="47.5" cy="28" r="1.8" fill="#4A3B32" />
      <circle cx="56.5" cy="28" r="1.8" fill="#4A3B32" />
      <ellipse cx="52" cy="30.5" rx="1.6" ry="1.1" fill="#F4978E" />
      <path
        d="M49.5 32.8C50.4 33.8 51.6 33.8 52 32.7C52.4 33.8 53.6 33.8 54.5 32.8"
        stroke="#4A3B32"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M37 29.5H41.5M37.5 32H41.5M62.5 29.5H67M62.5 32H66.5"
        stroke="#4A3B32"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 商品卡試吃推薦小圖示（胖菜店長＋小貓試吃推薦）
 */
export function MicroPetTagIcon({ className = 'w-6 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Tiny 胖菜店長 */}
      <path
        d="M4 9L7 4L11 7.5C12.5 7 14.5 7 16 7.5L20 4L23 9C24.2 11.5 24.4 14.5 23.2 17C21.8 20.2 18 22 13.5 22C9 22 5.2 20.2 3.8 17C2.6 14.5 2.8 11.5 4 9Z"
        fill="#F4B886"
        stroke="#4A3B32"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <ellipse cx="13.5" cy="16.5" rx="6.5" ry="4.2" fill="#FFF9F0" />
      <circle cx="10" cy="12.5" r="1.2" fill="#4A3B32" />
      <circle cx="17" cy="12.5" r="1.2" fill="#4A3B32" />
      <ellipse cx="13.5" cy="15.2" rx="1.4" ry="1" fill="#4A3B32" />

      {/* Tiny Kitty */}
      <path
        d="M21 12.5L22.5 8L25.5 10.5C26.5 10.2 28 10.2 29 10.5L32 8L33.5 12.5C34.2 14.2 34.4 16.5 33.5 18.2C32.4 20.5 29.8 22 27.2 22C24.6 22 22 20.5 20.9 18.2C20 16.5 20.2 14.2 21 12.5Z"
        fill="#FFFDF9"
        stroke="#4A3B32"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M22.5 8.5L25 10.5C24 11.2 22.8 11.5 21.8 11.4L22.5 8.5Z" fill="#8AB17D" />
      <circle cx="25.2" cy="15" r="1" fill="#4A3B32" />
      <circle cx="29.4" cy="15" r="1" fill="#4A3B32" />
      <ellipse cx="27.3" cy="16.6" rx="1" ry="0.7" fill="#F4978E" />
    </svg>
  );
}

/**
 * 頁首橫幅與預購完成感謝卡插畫（胖菜店長戴小廚師帽＋小貓咪一起拿著骨頭點心）
 */
export function ConfirmationPetDuo({ className = 'w-40 h-28' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 124"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Soft warm backdrop */}
      <circle cx="90" cy="66" r="52" fill="#F3EFE8" />
      <circle cx="90" cy="66" r="46" stroke="#E6DFD3" strokeWidth="1.5" strokeDasharray="4 4" />

      {/* 胖菜店長 Chef Hat */}
      <path
        d="M52 24C50 18 55 12 61 13C63 9.5 70 9.5 72 13C78 12 83 18 81 24H52Z"
        fill="#FFFFFF"
        stroke="#4A3B32"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect x="53" y="23" width="27" height="6" rx="2" fill="#8AB17D" stroke="#4A3B32" strokeWidth="2" />

      {/* 胖菜店長 Chubby Happy Shiba */}
      <path
        d="M36 40L44 24L56 35C61 33.8 70 33.8 75 35L87 24L95 40C99 46 100.5 54 98 63C95 74.5 82.5 82 65.5 82C48.5 82 36 74.5 33 63C30.5 54 32 46 36 40Z"
        fill="#F4B886"
        stroke="#4A3B32"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <ellipse cx="65.5" cy="65.5" rx="21" ry="13.5" fill="#FFFDF9" />
      {/* Happy smiling eyes */}
      <path d="M51 50C53 47.5 56.5 47.5 58.5 50" stroke="#4A3B32" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M72.5 50C74.5 47.5 78 47.5 80 50" stroke="#4A3B32" strokeWidth="2.3" strokeLinecap="round" />
      <ellipse cx="47.5" cy="57.5" rx="4" ry="2.2" fill="#F4978E" opacity="0.7" />
      <ellipse cx="83.5" cy="57.5" rx="4" ry="2.2" fill="#F4978E" opacity="0.7" />
      <ellipse cx="65.5" cy="59.5" rx="3.8" ry="2.5" fill="#4A3B32" />
      <path
        d="M60.5 64.5C62.2 67.2 64.3 67.2 65.5 64.5C66.7 67.2 68.8 67.2 70.5 64.5"
        stroke="#4A3B32"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* 胖菜店長 Sage Neckerchief */}
      <path
        d="M49 79.5C57 82.5 74 82.5 82 79.5L65.5 91L49 79.5Z"
        fill="#8AB17D"
        stroke="#4A3B32"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Happy Kitten Assistant */}
      <path
        d="M95 50L100 34L110 44C114 43 119 43 123 44L133 34L138 50C140.5 55.5 141 62 138.5 68C135.5 76 127 81 116.5 81C106 81 97.5 76 94.5 68C92 62 92.5 55.5 95 50Z"
        fill="#FFFDF9"
        stroke="#4A3B32"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M100.5 36.5L108 43.5C105 45.5 101.5 46.5 98 46L100.5 36.5Z" fill="#F4A261" />
      <path d="M132.5 36.5L125 43.5C128 45.5 131.5 46.5 135 46L132.5 36.5Z" fill="#8AB17D" />
      <path d="M106 57.5C107.5 55.5 110 55.5 111.5 57.5" stroke="#4A3B32" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M121.5 57.5C123 55.5 125.5 55.5 127 57.5" stroke="#4A3B32" strokeWidth="2.1" strokeLinecap="round" />
      <ellipse cx="116.5" cy="62" rx="2.4" ry="1.7" fill="#F4978E" />
      <path
        d="M112.5 66C113.8 68 115.5 68 116.5 65.8C117.5 68 119.2 68 120.5 66"
        stroke="#4A3B32"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path d="M88 60H94M89 64H94M139 60H145M139 64H144" stroke="#4A3B32" strokeWidth="1.6" strokeLinecap="round" />

      {/* Crisp Treat Bone Cookie */}
      <rect
        x="73"
        y="91"
        width="36"
        height="14"
        rx="7"
        fill="#F4A261"
        stroke="#4A3B32"
        strokeWidth="2"
      />
      <circle cx="74" cy="93" r="4.5" fill="#F4A261" stroke="#4A3B32" strokeWidth="2" />
      <circle cx="74" cy="103" r="4.5" fill="#F4A261" stroke="#4A3B32" strokeWidth="2" />
      <circle cx="108" cy="93" r="4.5" fill="#F4A261" stroke="#4A3B32" strokeWidth="2" />
      <circle cx="108" cy="103" r="4.5" fill="#F4A261" stroke="#4A3B32" strokeWidth="2" />
      <rect x="75" y="93" width="32" height="10" fill="#F4A261" />
    </svg>
  );
}
