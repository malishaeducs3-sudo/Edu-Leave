import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Flower2,
  Globe2,
  Hammer,
  MoonStar,
  Plus,
  Search,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { HolidayCategory, PublicHoliday } from '../types/leave';
import { TODAY_ISO } from '../data/seedData';
import heroBannerImg from '../assets/images/holiday_hero_banner_1796180015309.jpg';
import nationalImg from '../assets/images/holiday_cat_national_1796180016422.jpg';
import islamicImg from '../assets/images/holiday_cat_islamic_1796180016466.jpg';
import culturalImg from '../assets/images/holiday_cat_cultural_1796180017158.jpg';
import spiritualImg from '../assets/images/holiday_cat_spiritual_1796180017144.jpg';
import winterImg from '../assets/images/holiday_cat_winter_1796180017457.jpg';
import victoryRunImg from '../assets/images/holiday_victory_run_1796180550867.jpg';
import bdFlagImg from '../assets/images/holiday_bd_flag_1796180550133.jpg';
import pantaIlishImg from '../assets/images/holiday_panta_ilish_1796180550826.jpg';
import mayDayWorkersImg from '../assets/images/holiday_mayday_workers_1796180551712.jpg';
import durgaPujaImg from '../assets/images/holiday_durga_puja_1796180551541.jpg';
import krishnaImg from '../assets/images/holiday_krishna_1796180554243.jpg';

interface PublicHolidaysShowcaseProps {
  holidays: PublicHoliday[];
  onAddHoliday?: (holiday: PublicHoliday) => void;
  onRemoveHoliday?: (date: string) => void;
  onToggleApproveHoliday?: (date: string) => void;
  readOnly?: boolean;
}

const MONTHS_UPPER = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

const MONTHS_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

interface HolidayVisualTheme {
  category: HolidayCategory;
  categoryLabel: string;
  image?: string;
  renderCustomBackdrop?: (isModal?: boolean) => React.ReactNode;
  fallbackGradient: string;
  accentHex: string;
  renderEmblem: (className?: string) => React.ReactNode;
  defaultNote: string;
}

function ShaheedMinarEmblem({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="11" r="4.5" opacity="0.55" />
      <path d="M4 20h16" />
      <path d="M7.5 20V9.5" />
      <path d="M16.5 20V9.5" />
      <path d="M10.2 20V6.5l1.8-2 1.8 2V20" />
    </svg>
  );
}

function CrescentLanternEmblem({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2v3" />
      <path d="M9 5h6l1.5 3.5-1.5 9.5H9L7.5 8.5 9 5Z" />
      <path d="M9 18h6" />
      <circle cx="12" cy="11.5" r="1.4" fill="currentColor" />
    </svg>
  );
}

function LotusDiyaEmblem({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 4.5c1.6 2 2.2 3.5 1.2 5.2a1.5 1.5 0 0 1-2.4 0c-1-1.7-.4-3.2 1.2-5.2Z" />
      <path d="M4.5 13.5c0 3.3 3.4 5.5 7.5 5.5s7.5-2.2 7.5-5.5H4.5Z" />
      <path d="M8.5 19h7" />
    </svg>
  );
}

function BlackBadgeEmblem({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 4h6l-1.5 7 3.5 8.5-5-3-5 3L10.5 11 9 4Z" />
      <circle cx="12" cy="8.5" r="1.2" fill="currentColor" />
    </svg>
  );
}

/* Custom Cinematic Scene 1: New Year's Day Animated Fireworks */
function FireworksBackdrop({ isModal = false }: { isModal?: boolean }) {
  const bursts = [
    { cx: 115, cy: 58, r: 42, color: '#FDE047', delay: 0 },
    { cx: 245, cy: 48, r: 52, color: '#FB7185', delay: 0.45 },
    { cx: 345, cy: 70, r: 36, color: '#38BDF8', delay: 0.9 },
  ];

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-[#040B20] via-[#091A42] to-[#0D2357] overflow-hidden">
      <svg
        viewBox="0 0 420 200"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
        aria-hidden="true"
      >
        {/* Starry sky */}
        {[
          [32, 24],
          [78, 36],
          [164, 22],
          [204, 40],
          [295, 20],
          [384, 34],
          [55, 86],
          [190, 92],
          [320, 102],
        ].map(([sx, sy], i) => (
          <circle key={i} cx={sx} cy={sy} r="1.2" fill="#E2E8F0" opacity="0.65" />
        ))}

        {/* Animated Firework Bursts */}
        {bursts.map((b, bIdx) => (
          <motion.g
            key={bIdx}
            initial={{ opacity: 0.4, scale: 0.75 }}
            animate={{ opacity: [0.35, 1, 0.35], scale: [0.8, 1.08, 0.8] }}
            transition={{
              duration: 3.4,
              delay: b.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{ transformOrigin: `${b.cx}px ${b.cy}px` }}
          >
            <circle cx={b.cx} cy={b.cy} r={b.r * 0.45} fill={b.color} opacity="0.16" />
            {Array.from({ length: 14 }).map((_, rIdx) => {
              const angle = (rIdx * Math.PI * 2) / 14;
              const x1 = b.cx + Math.cos(angle) * 6;
              const y1 = b.cy + Math.sin(angle) * 6;
              const x2 = b.cx + Math.cos(angle) * b.r;
              const y2 = b.cy + Math.sin(angle) * b.r;
              return (
                <g key={rIdx}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={b.color}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    opacity="0.88"
                  />
                  <circle cx={x2} cy={y2} r="1.8" fill="#FFFFFF" />
                </g>
              );
            })}
          </motion.g>
        ))}

        {/* City Skyline Silhouette at Bottom */}
        <path
          d="M0 200V162h24v-14h18v14h16v-26h26v26h14v-18h20v18h22v-34h28v34h18v-16h24v16h18v-28h30v28h22v-20h26v20h20v-32h28v32h22v-14h44v52H0Z"
          fill="#040D22"
          opacity="0.92"
        />
      </svg>
      {isModal && (
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_55%_35%,rgba(253,224,71,0.16),transparent_60%)]" />
      )}
    </div>
  );
}

/* Custom Cinematic Scene 2: Language Martyrs' Day (অ আ ই + Shaheed Minar) */
function LanguageLettersBackdrop({ isModal = false }: { isModal?: boolean }) {
  return (
    <div className="relative w-full h-full bg-gradient-to-br from-[#2B0912] via-[#5C1222] to-[#081C3E] overflow-hidden flex items-center justify-center">
      {/* Subtle Crimson Sunrise & Shaheed Minar Silhouette */}
      <svg
        viewBox="0 0 420 200"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-55"
        aria-hidden="true"
      >
        <circle cx="210" cy="118" r="76" fill="#DC2626" opacity="0.32" />
        <g stroke="#F8FAFC" strokeWidth="2.5" fill="none" opacity="0.28">
          <path d="M120 178h180" />
          <path d="M158 178V98M174 178V86" />
          <path d="M196 178V58l14-12 14 12v120" />
          <path d="M246 178V86M262 178V98" />
        </g>
      </svg>

      {/* Prominent Bengali 3 Letters: অ আ ই */}
      <div className="relative z-10 flex items-center justify-center gap-4 sm:gap-7 pb-4">
        {[
          { char: 'অ', delay: 0, rotate: -3 },
          { char: 'আ', delay: 0.12, rotate: 0 },
          { char: 'ই', delay: 0.24, rotate: 3 },
        ].map((item, idx) => (
          <motion.span
            key={item.char}
            animate={{ y: [0, -4, 0] }}
            transition={{
              duration: 3.2,
              delay: item.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{ rotate: `${item.rotate}deg` }}
            className={`font-bold text-[#FAF8F2] drop-shadow-[0_4px_14px_rgba(0,0,0,0.6)] select-none ${
              isModal ? 'text-[52px] sm:text-[64px]' : 'text-[34px] sm:text-[38px]'
            } ${idx === 1 ? 'text-[#FDE047]' : 'text-[#FAF8F2]'}`}
          >
            {item.char}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

/* Custom Cinematic Scene 3: Mujib's Birthday & Children's Day */
function MujibHeritageBackdrop({ isModal = false }: { isModal?: boolean }) {
  return (
    <div className="relative w-full h-full bg-gradient-to-br from-[#063B2B] via-[#071A3C] to-[#1D2D50] overflow-hidden flex items-center justify-center">
      <svg
        viewBox="0 0 420 200"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
        aria-hidden="true"
      >
        {/* Warm ceremonial rising sun behind portrait medallion */}
        <circle cx="210" cy="100" r="88" fill="#C8A04B" opacity="0.14" />
        <circle cx="210" cy="96" r="64" fill="#DC2626" opacity="0.22" />
        <circle
          cx="210"
          cy="94"
          r="52"
          fill="#061A3A"
          stroke="#E5B95B"
          strokeWidth="2.5"
        />

        {/* Dignified Portrait Silhouette (Swept hair, iconic glasses, Mujib coat & collar) */}
        <g transform="translate(210, 96)">
          {/* Shoulders / Mujib coat */}
          <path
            d="M-38 44 C-34 22, -16 14, 0 14 C16 14, 34 22, 38 44 Z"
            fill="#0F172A"
            stroke="#94A3B8"
            strokeWidth="0.9"
          />
          {/* White Panjabi collar */}
          <path d="M-11 14 L0 28 L11 14 Z" fill="#FAF8F2" />
          {/* Neck & Head */}
          <rect x="-7" y="4" width="14" height="12" rx="4" fill="#E2C7A7" />
          <path
            d="M-17 -14 C-17 -32, 17 -32, 17 -14 C17 2, 10 10, 0 10 C-10 10, -17 2, -17 -14 Z"
            fill="#EED4B7"
          />
          {/* Swept back hair */}
          <path
            d="M-18 -13 C-20 -30, -8 -38, 4 -37 C16 -36, 20 -26, 17 -13 C14 -23, 5 -27, -6 -25 C-13 -24, -16 -19, -18 -13 Z"
            fill="#1E293B"
          />
          {/* Iconic black-rimmed glasses */}
          <rect x="-13" y="-14" width="10" height="7" rx="1.5" fill="none" stroke="#0F172A" strokeWidth="2.1" />
          <rect x="3" y="-14" width="10" height="7" rx="1.5" fill="none" stroke="#0F172A" strokeWidth="2.1" />
          <line x1="-3" y1="-11" x2="3" y2="-11" stroke="#0F172A" strokeWidth="2" />
          {/* Mustache & calm expression */}
          <path d="M-7 -2 Q0 -5 7 -2" stroke="#1E293B" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>

        {/* Joyful Children Silhouettes on sides for Children's Day */}
        <g fill="#E5B95B" opacity="0.55">
          <circle cx="88" cy="118" r="7" />
          <path d="M78 156 c0-16 20-16 20 0 Z" />
          <circle cx="116" cy="126" r="5.5" />
          <path d="M108 156 c0-13 16-13 16 0 Z" />

          <circle cx="304" cy="126" r="5.5" />
          <path d="M296 156 c0-13 16-13 16 0 Z" />
          <circle cx="332" cy="118" r="7" />
          <path d="M322 156 c0-16 20-16 20 0 Z" />
        </g>
      </svg>
      {isModal && (
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(229,185,91,0.14),transparent_65%)]" />
      )}
    </div>
  );
}

/* Custom Cinematic Scene 4: National Mourning Day (Black Mourning Badge / কালো ব্যাজ) */
function BlackBadgeBackdrop({ isModal = false }: { isModal?: boolean }) {
  return (
    <div className="relative w-full h-full bg-gradient-to-br from-[#0B0F19] via-[#171E2E] to-[#111827] overflow-hidden flex items-center justify-center">
      <svg
        viewBox="0 0 420 200"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
        aria-hidden="true"
      >
        {/* Subtle textured memorial rays */}
        <circle cx="210" cy="96" r="85" fill="#FFFFFF" opacity="0.035" />
        <circle cx="210" cy="96" r="54" fill="#FFFFFF" opacity="0.04" />

        {/* Black Mourning Ribbon Badge (কালো ব্যাজ) */}
        <g transform="translate(210, 92)">
          {/* Left & Right folded ribbon tails */}
          <path
            d="M-24 -36 L24 -36 L14 8 L34 62 L0 44 L-34 62 L-14 8 Z"
            fill="#030712"
            stroke="#475569"
            strokeWidth="1.4"
          />
          {/* Center folded black ribbon loop */}
          <rect
            x="-26"
            y="-44"
            width="52"
            height="34"
            rx="4"
            fill="#090D16"
            stroke="#64748B"
            strokeWidth="1.4"
          />
          <line x1="-26" y1="-27" x2="26" y2="-27" stroke="#334155" strokeWidth="1" />
          {/* Metallic safety pin / badge clasp */}
          <line x1="-11" y1="-28" x2="11" y2="-28" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="-11" cy="-28" r="2.2" fill="#E5B95B" />
          <circle cx="11" cy="-28" r="2.2" fill="#E5B95B" />
        </g>

        {/* Soft memorial candle glow at bottom corner */}
        <g transform="translate(345, 134)" opacity="0.75">
          <circle cx="0" cy="-14" r="16" fill="#F59E0B" opacity="0.16" />
          <path d="M0 -22 C3 -16, 4 -11, 0 -9 C-4 -11, -3 -16, 0 -22 Z" fill="#FDE047" />
          <rect x="-4" y="-8" width="8" height="22" rx="1.5" fill="#E2E8F0" opacity="0.85" />
        </g>
      </svg>
      {isModal && (
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,255,255,0.05),transparent_60%)]" />
      )}
    </div>
  );
}

function inferCategory(name: string, explicit?: HolidayCategory): HolidayCategory {
  if (explicit) return explicit;
  const n = name.toLowerCase();
  if (
    n.includes('eid') ||
    n.includes('ramadan') ||
    n.includes('ashura') ||
    n.includes('mawlid') ||
    n.includes('muhammad') ||
    n.includes('shab')
  ) {
    return 'islamic';
  }
  if (
    n.includes('language') ||
    n.includes('mujib') ||
    n.includes('genocide') ||
    n.includes('independence') ||
    n.includes('mourning') ||
    n.includes('armed forces') ||
    n.includes('intellectuals') ||
    n.includes('victory')
  ) {
    return 'national';
  }
  if (n.includes('bengali') || n.includes('boishakh') || n.includes('may day')) {
    return 'cultural';
  }
  if (
    n.includes('buddha') ||
    n.includes('janmashtami') ||
    n.includes('puja') ||
    n.includes('diwali')
  ) {
    return 'spiritual';
  }
  return 'global';
}

function getHolidayVisuals(holiday: PublicHoliday): HolidayVisualTheme {
  const category = inferCategory(holiday.name, holiday.category);
  const n = holiday.name.toLowerCase();

  // 1. Victory Day -> Youth running joyfully holding Bangladesh flag after liberation
  if (n.includes('victory')) {
    return {
      category: 'national',
      categoryLabel: 'National Victory',
      image: victoryRunImg,
      fallbackGradient: 'from-[#064E3B] via-[#061A3A] to-[#7F1D1D]',
      accentHex: '#34D399',
      renderEmblem: (cls) => <Award className={cls} />,
      defaultNote: 'Commemorating the historic triumph and liberation of 1971.',
    };
  }

  // 2. Independence Day -> Bangladesh National Flag waving proudly
  if (n.includes('independence')) {
    return {
      category: 'national',
      categoryLabel: 'Independence Day',
      image: bdFlagImg,
      fallbackGradient: 'from-[#064E3B] via-[#065F46] to-[#7F1D1D]',
      accentHex: '#34D399',
      renderEmblem: (cls) => <Award className={cls} />,
      defaultNote: 'Celebrating the 1971 proclamation of national independence.',
    };
  }

  // 3. Language Martyrs' Day -> Bangla 3 letters অ আ ই
  if (n.includes('language')) {
    return {
      category: 'national',
      categoryLabel: 'Mother Language Day',
      renderCustomBackdrop: (isModal) => <LanguageLettersBackdrop isModal={isModal} />,
      fallbackGradient: 'from-[#2B0912] via-[#5C1222] to-[#081C3E]',
      accentHex: '#FDE047',
      renderEmblem: (cls) => <ShaheedMinarEmblem className={cls} />,
      defaultNote: 'International Mother Language Day honoring the 1952 Language Movement.',
    };
  }

  // 4. Mujib's Birthday & Children's Day -> Sheikh Mujibur Rahman portrait illustration
  if (n.includes('mujib')) {
    return {
      category: 'national',
      categoryLabel: 'National Heritage',
      renderCustomBackdrop: (isModal) => <MujibHeritageBackdrop isModal={isModal} />,
      fallbackGradient: 'from-[#063B2B] via-[#071A3C] to-[#1D2D50]',
      accentHex: '#E5B95B',
      renderEmblem: (cls) => <Award className={cls} />,
      defaultNote: 'Observance celebrating national heritage and the welfare of children.',
    };
  }

  // 5. National Mourning Day -> Black Mourning Badge (কালো ব্যাজ)
  if (n.includes('mourning')) {
    return {
      category: 'national',
      categoryLabel: 'National Mourning',
      renderCustomBackdrop: (isModal) => <BlackBadgeBackdrop isModal={isModal} />,
      fallbackGradient: 'from-[#0B0F19] via-[#171E2E] to-[#111827]',
      accentHex: '#CBD5E1',
      renderEmblem: (cls) => <BlackBadgeEmblem className={cls} />,
      defaultNote: 'Solemn day of national tribute and remembrance.',
    };
  }

  // 6. New Year's Day -> Animated Fireworks Burst
  if (n.includes('new year') && !n.includes('bengali')) {
    return {
      category: 'global',
      categoryLabel: 'New Year Celebration',
      renderCustomBackdrop: (isModal) => <FireworksBackdrop isModal={isModal} />,
      fallbackGradient: 'from-[#040B20] via-[#091A42] to-[#0D2357]',
      accentHex: '#FDE047',
      renderEmblem: (cls) => <Sparkles className={cls} />,
      defaultNote: 'Welcoming the start of the new calendar year with fireworks and celebration.',
    };
  }

  // 7. Bengali New Year's Day -> Panta Bhat & Fried Hilsa Fish
  if (n.includes('bengali') || n.includes('boishakh')) {
    return {
      category: 'cultural',
      categoryLabel: 'Pohela Boishakh',
      image: pantaIlishImg,
      fallbackGradient: 'from-[#9A3412] via-[#C2410C] to-[#78350F]',
      accentHex: '#FDE047',
      renderEmblem: (cls) => <Sun className={cls} />,
      defaultNote: 'Pohela Boishakh — welcoming the Bengali New Year with traditional Panta Ilish.',
    };
  }

  // 8. May Day -> Workers standing proudly
  if (n.includes('may day')) {
    return {
      category: 'cultural',
      categoryLabel: 'International Workers’ Day',
      image: mayDayWorkersImg,
      fallbackGradient: 'from-[#7C2D12] via-[#9A6B16] to-[#061A3A]',
      accentHex: '#FCD34D',
      renderEmblem: (cls) => <Hammer className={cls} />,
      defaultNote: 'International Workers’ Day honoring dedication, craftsmanship, and labor.',
    };
  }

  // 9. Krishna Janmashtami -> Lord Krishna illustration
  if (n.includes('janmashtami') || n.includes('krishna')) {
    return {
      category: 'spiritual',
      categoryLabel: 'Spiritual Festival',
      image: krishnaImg,
      fallbackGradient: 'from-[#1E1B4B] via-[#312E81] to-[#061A3A]',
      accentHex: '#FDE047',
      renderEmblem: (cls) => <LotusDiyaEmblem className={cls} />,
      defaultNote: 'Festive celebration of devotion, music, and sacred tradition.',
    };
  }

  // 10. Durga Puja -> Maa Durga Protima (Idol)
  if (n.includes('puja') || n.includes('durga')) {
    return {
      category: 'spiritual',
      categoryLabel: 'Autumnal Festival',
      image: durgaPujaImg,
      fallbackGradient: 'from-[#581C87] via-[#831843] to-[#3B0764]',
      accentHex: '#FBBF24',
      renderEmblem: (cls) => <LotusDiyaEmblem className={cls} />,
      defaultNote: 'Autumnal festival celebrating renewal, harmony, and light over darkness.',
    };
  }

  if (n.includes('genocide') || n.includes('intellectuals')) {
    return {
      category: 'national',
      categoryLabel: 'National Remembrance',
      image: nationalImg,
      fallbackGradient: 'from-[#0F172A] via-[#334155] to-[#061A3A]',
      accentHex: '#F59E0B',
      renderEmblem: (cls) => <Flame className={cls} />,
      defaultNote: 'Solemn day of national tribute, reflection, and historical remembrance.',
    };
  }
  if (n.includes('armed forces')) {
    return {
      category: 'national',
      categoryLabel: 'National Honor',
      image: nationalImg,
      fallbackGradient: 'from-[#061A3A] via-[#1E3A63] to-[#0F172A]',
      accentHex: '#E5B95B',
      renderEmblem: (cls) => <Shield className={cls} />,
      defaultNote: 'Honoring the dedication, readiness, and service of the armed forces.',
    };
  }
  if (n.includes('eid') || n.includes('ramadan') || n.includes('mawlid')) {
    return {
      category: 'islamic',
      categoryLabel: 'Islamic Observance',
      image: islamicImg,
      fallbackGradient: 'from-[#0B1D42] via-[#1E3A63] to-[#312E81]',
      accentHex: '#FBBF24',
      renderEmblem: (cls) => <MoonStar className={cls} />,
      defaultNote: 'Sacred celebration of faith, gratitude, generosity, and community.',
    };
  }
  if (n.includes('ashura')) {
    return {
      category: 'islamic',
      categoryLabel: 'Islamic Observance',
      image: islamicImg,
      fallbackGradient: 'from-[#172554] via-[#1E293B] to-[#061A3A]',
      accentHex: '#F59E0B',
      renderEmblem: (cls) => <CrescentLanternEmblem className={cls} />,
      defaultNote: 'Day of reflection, remembrance, and spiritual devotion.',
    };
  }
  if (n.includes('buddha') || n.includes('purnima')) {
    return {
      category: 'spiritual',
      categoryLabel: 'Spiritual Festival',
      image: spiritualImg,
      fallbackGradient: 'from-[#4C1D95] via-[#6D28D9] to-[#1E1B4B]',
      accentHex: '#F9A8D4',
      renderEmblem: (cls) => <Flower2 className={cls} />,
      defaultNote: 'Celebrating peace, mindfulness, and universal compassion.',
    };
  }
  if (n.includes('christmas')) {
    return {
      category: 'global',
      categoryLabel: 'Winter & Global',
      image: winterImg,
      fallbackGradient: 'from-[#061A3A] via-[#0F2A56] to-[#1E3A63]',
      accentHex: '#FDE68A',
      renderEmblem: (cls) => <Sparkles className={cls} />,
      defaultNote: 'Festive season of peace, goodwill, and family gatherings.',
    };
  }

  // Fallback by explicit category
  switch (category) {
    case 'national':
      return {
        category,
        categoryLabel: 'National Heritage',
        image: nationalImg,
        fallbackGradient: 'from-[#061A3A] via-[#1E3A63] to-[#7F1D1D]',
        accentHex: '#E5B95B',
        renderEmblem: (cls) => <Award className={cls} />,
        defaultNote: 'Official national public holiday observance.',
      };
    case 'islamic':
      return {
        category,
        categoryLabel: 'Islamic Observance',
        image: islamicImg,
        fallbackGradient: 'from-[#0B1D42] via-[#1E3A63] to-[#312E81]',
        accentHex: '#FBBF24',
        renderEmblem: (cls) => <MoonStar className={cls} />,
        defaultNote: 'Official Islamic religious public holiday.',
      };
    case 'cultural':
      return {
        category,
        categoryLabel: 'Cultural Festival',
        image: culturalImg,
        fallbackGradient: 'from-[#9A3412] via-[#B45309] to-[#061A3A]',
        accentHex: '#FCD34D',
        renderEmblem: (cls) => <Sun className={cls} />,
        defaultNote: 'Official cultural celebration and company holiday.',
      };
    case 'spiritual':
      return {
        category,
        categoryLabel: 'Spiritual Festival',
        image: spiritualImg,
        fallbackGradient: 'from-[#581C87] via-[#701A75] to-[#1E1B4B]',
        accentHex: '#F9A8D4',
        renderEmblem: (cls) => <LotusDiyaEmblem className={cls} />,
        defaultNote: 'Official spiritual festival and public holiday.',
      };
    default:
      return {
        category: 'global',
        categoryLabel: 'Company Observance',
        image: winterImg,
        fallbackGradient: 'from-[#061A3A] via-[#1E3A63] to-[#0F172A]',
        accentHex: '#E5B95B',
        renderEmblem: (cls) => <Globe2 className={cls} />,
        defaultNote: 'Official company-wide public holiday.',
      };
  }
}

function parseIsoParts(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return {
    year: y,
    monthIdx: (m || 1) - 1,
    day: d || 1,
    monthUpper: MONTHS_UPPER[(m || 1) - 1] || 'JAN',
    monthFull: MONTHS_FULL[(m || 1) - 1] || 'January',
    weekdayFull: WEEKDAYS_FULL[dt.getDay()] || '',
  };
}

function diffDaysFromToday(iso: string): number {
  const [ty, tm, td] = TODAY_ISO.split('-').map(Number);
  const [hy, hm, hd] = iso.split('-').map(Number);
  const todayUtc = Date.UTC(ty, tm - 1, td);
  const holidayUtc = Date.UTC(hy, hm - 1, hd);
  return Math.round((holidayUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

export const PublicHolidaysShowcase: React.FC<PublicHolidaysShowcaseProps> = ({
  holidays,
  onAddHoliday,
  onRemoveHoliday,
  onToggleApproveHoliday,
  readOnly = false,
}) => {
  const [yearFilter, setYearFilter] = useState<'all' | '2026' | '2027'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | HolidayCategory>('all');
  const [approvalFilter, setApprovalFilter] = useState<'all' | 'approved' | 'pending'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddPanel, setShowAddPanel] = useState(false);

  // Add holiday form state
  const [newName, setNewName] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newCategory, setNewCategory] = useState<'auto' | HolidayCategory>('auto');
  const [newNote, setNewNote] = useState('');
  const [newApproved, setNewApproved] = useState(false);

  // Spotlight modal state
  const [spotlightDate, setSpotlightDate] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const sortedHolidays = useMemo(
    () => holidays.slice().sort((a, b) => a.date.localeCompare(b.date)),
    [holidays]
  );

  const approvalCounts = useMemo(() => {
    let approved = 0;
    let pending = 0;
    for (const h of sortedHolidays) {
      if (h.approved === false) pending++;
      else approved++;
    }
    return { approved, pending };
  }, [sortedHolidays]);

  const nextUpcomingHoliday = useMemo(() => {
    const upcoming = sortedHolidays.find((h) => h.date >= TODAY_ISO);
    return upcoming || sortedHolidays[0] || null;
  }, [sortedHolidays]);

  const filteredHolidays = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedHolidays.filter((h) => {
      if (yearFilter !== 'all' && !h.date.startsWith(yearFilter)) return false;
      if (!readOnly && approvalFilter !== 'all') {
        const isApproved = h.approved !== false;
        if (approvalFilter === 'approved' && !isApproved) return false;
        if (approvalFilter === 'pending' && isApproved) return false;
      }
      const theme = getHolidayVisuals(h);
      if (categoryFilter !== 'all' && theme.category !== categoryFilter) return false;
      if (q) {
        const parts = parseIsoParts(h.date);
        const match =
          h.name.toLowerCase().includes(q) ||
          parts.monthFull.toLowerCase().includes(q) ||
          parts.weekdayFull.toLowerCase().includes(q) ||
          theme.categoryLabel.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [sortedHolidays, yearFilter, approvalFilter, readOnly, categoryFilter, searchQuery]);

  const yearCounts = useMemo(() => {
    let y2026 = 0;
    let y2027 = 0;
    for (const h of sortedHolidays) {
      if (h.date.startsWith('2026')) y2026++;
      else if (h.date.startsWith('2027')) y2027++;
    }
    return { all: sortedHolidays.length, y2026, y2027 };
  }, [sortedHolidays]);

  const spotlightIndex = useMemo(
    () => (spotlightDate ? filteredHolidays.findIndex((h) => h.date === spotlightDate) : -1),
    [filteredHolidays, spotlightDate]
  );

  const spotlightHoliday =
    spotlightDate && spotlightIndex >= 0
      ? filteredHolidays[spotlightIndex]
      : spotlightDate
      ? sortedHolidays.find((h) => h.date === spotlightDate) || null
      : null;

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || !onAddHoliday || !newName.trim() || !newDate) return;
    const resolvedCategory =
      newCategory === 'auto' ? inferCategory(newName.trim()) : newCategory;
    onAddHoliday({
      date: newDate,
      name: newName.trim(),
      category: resolvedCategory,
      note: newNote.trim() || undefined,
      approved: newApproved,
    });
    setNewName('');
    setNewDate('');
    setNewCategory('auto');
    setNewNote('');
    setNewApproved(false);
    setShowAddPanel(false);
  };

  const nextVisuals = nextUpcomingHoliday ? getHolidayVisuals(nextUpcomingHoliday) : null;
  const nextParts = nextUpcomingHoliday ? parseIsoParts(nextUpcomingHoliday.date) : null;
  const nextDelta = nextUpcomingHoliday ? diffDaysFromToday(nextUpcomingHoliday.date) : 0;

  return (
    <div className="mt-5 space-y-6">
      {/* CINEMATIC OBSERVATORY HERO */}
      <section className="relative rounded-2xl overflow-hidden bg-[#061A3A] border border-[#142B52] text-white shadow-lg">
        {/* Animated Cinematic Backdrop Picture */}
        <motion.div
          aria-hidden="true"
          animate={{ scale: [1, 1.045, 1] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0"
        >
          {!brokenImages[heroBannerImg] && (
            <img
              src={heroBannerImg}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBrokenImages((prev) => ({ ...prev, [heroBannerImg]: true }))}
              className="w-full h-full object-cover opacity-55"
            />
          )}
        </motion.div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#061A3A]/95 via-[#061A3A]/80 to-[#061A3A]/55"
        />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl space-y-3">
            <div className="text-[11px] font-semibold tracking-[0.14em] text-[#E5B95B] uppercase">
              2026–2027 Holiday Observatory
            </div>
            <h2 className="font-display font-bold text-[26px] sm:text-[32px] leading-tight text-white [text-wrap:balance]">
              Company holidays &amp; cultural observances
            </h2>
            <p className="text-[13.5px] leading-relaxed text-[#CBD5E1]">
              Every configured holiday automatically unlocks non-working protection across leave
              balances, team calendars, and replace-duty workflows.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              {!readOnly && (
                <motion.button
                  type="button"
                  whileHover={{ y: -1, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setShowAddPanel((prev) => !prev)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C49635] hover:bg-[#D4A745] text-[#061A3A] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-sm"
                >
                  {showAddPanel ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>{showAddPanel ? 'Close form' : 'Add public holiday'}</span>
                </motion.button>
              )}
              <span className="text-[12.5px] text-[#A8B7CE] tabular-nums">
                {sortedHolidays.length} total dates · {yearCounts.y2027} in 2027
              </span>
            </div>
          </div>

          {/* Next Upcoming Holiday Spotlight Card */}
          {nextUpcomingHoliday && nextVisuals && nextParts && (
            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setSpotlightDate(nextUpcomingHoliday.date)}
              className="text-left w-full lg:w-[320px] shrink-0 rounded-2xl bg-[#071A3C]/80 backdrop-blur-md border border-white/15 hover:border-[#C8A04B]/60 p-4 sm:p-5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-[0.08em] text-[#E5B95B] uppercase">
                <span>Next Upcoming Holiday</span>
                <span className="tabular-nums text-[#CBD5E1] font-medium normal-case tracking-normal">
                  {nextDelta === 0
                    ? 'Today'
                    : nextDelta > 0
                    ? `In ${nextDelta} ${nextDelta === 1 ? 'day' : 'days'}`
                    : `${Math.abs(nextDelta)}d ago`}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-3.5">
                <div
                  className="w-11 h-11 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0"
                  style={{ color: nextVisuals.accentHex }}
                >
                  {nextVisuals.renderEmblem('w-5 h-5')}
                </div>
                <div className="min-w-0">
                  <div className="font-display font-bold text-[17px] text-white leading-snug truncate">
                    {nextUpcomingHoliday.name}
                  </div>
                  <div className="text-[12px] text-[#A8B7CE] mt-0.5 tabular-nums">
                    {nextParts.weekdayFull} · {nextParts.monthFull} {nextParts.day}, {nextParts.year}
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11.5px] text-[#CBD5E1]">
                <span>{nextVisuals.categoryLabel}</span>
                <span className="inline-flex items-center gap-1 text-[#E5B95B] font-semibold group-hover:translate-x-0.5 transition-transform">
                  Open spotlight
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </motion.button>
          )}
        </div>
      </section>

      {/* COLLAPSIBLE ADD HOLIDAY DRAWER */}
      <AnimatePresence>
        {showAddPanel && (
          <motion.form
            initial={{ opacity: 0, y: -10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={handleAddSubmit}
            className="bg-[#FAF8F2] border border-[#E2DDD1] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-[17px] text-[#071A3C]">
                  Add a new public holiday
                </h3>
                <p className="text-[12.5px] text-[#64748B]">
                  Choose a theme or keep Auto-Detect to pair it with custom artwork and an icon.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPanel(false)}
                aria-label="Close add holiday panel"
                className="p-2 rounded-lg text-[#64748B] hover:text-[#071A3C] hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              <div className="md:col-span-4">
                <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                  Holiday name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Shab-e-Barat"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2DDD1] text-[13px] text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2DDD1] text-[13px] text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                  Theme
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as 'auto' | HolidayCategory)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E2DDD1] text-[13px] text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
                >
                  <option value="auto">Auto-detect</option>
                  <option value="national">National</option>
                  <option value="islamic">Islamic</option>
                  <option value="cultural">Cultural</option>
                  <option value="spiritual">Spiritual</option>
                  <option value="global">Global</option>
                </select>
              </div>

              <div className="md:col-span-3 flex items-end">
                <motion.button
                  type="submit"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#081C3E] hover:bg-[#0F2A56] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#C8A04B]" />
                  Save holiday
                </motion.button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="flex-1">
                <label className="block text-[12px] font-semibold text-[#334155] mb-1">
                  Short observance description (optional)
                </label>
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Brief cultural or company note shown on the holiday card..."
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E2DDD1] text-[13px] text-[#0F1E36] focus:outline-none focus:border-[#C49E48]"
                />
              </div>

              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E2DDD1] text-[12.5px] font-semibold text-[#0F1E36] cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={newApproved}
                  onChange={(e) => setNewApproved(e.target.checked)}
                  className="rounded border-[#CBD5E1]"
                />
                <span>Approve for Employee section</span>
              </label>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* FILTER & SEARCH TOOLBAR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#FAF8F2] border border-[#EAE5D9] rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Year Segmented Buttons */}
          <div
            role="group"
            aria-label="Filter by year"
            className="inline-flex items-center bg-white border border-[#E2DDD1] rounded-xl p-1 gap-0.5"
          >
            {(
              [
                { id: 'all', label: `All (${yearCounts.all})` },
                { id: '2026', label: `2026 (${yearCounts.y2026})` },
                { id: '2027', label: `2027 (${yearCounts.y2027})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setYearFilter(item.id)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                  yearFilter === item.id
                    ? 'bg-[#081C3E] text-white'
                    : 'text-[#556378] hover:text-[#081C3E]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Category Filter Buttons */}
          <div
            role="group"
            aria-label="Filter by theme"
            className="flex flex-wrap items-center gap-1"
          >
            {(
              [
                { id: 'all', label: 'All themes' },
                { id: 'national', label: 'National' },
                { id: 'islamic', label: 'Islamic' },
                { id: 'cultural', label: 'Cultural' },
                { id: 'spiritual', label: 'Festivals' },
                { id: 'global', label: 'Global' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-[#C49635] text-white font-semibold'
                    : 'bg-white border border-[#E2DDD1] text-[#556378] hover:text-[#081C3E]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {!readOnly && onToggleApproveHoliday && (
            <div
              role="group"
              aria-label="Filter by employee approval status"
              className="inline-flex items-center bg-white border border-[#E2DDD1] rounded-xl p-1 gap-0.5"
            >
              {(
                [
                  { id: 'all', label: `All (${sortedHolidays.length})` },
                  { id: 'approved', label: `Approved (${approvalCounts.approved})` },
                  { id: 'pending', label: `Pending (${approvalCounts.pending})` },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setApprovalFilter(st.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                    approvalFilter === st.id
                      ? 'bg-[#0E7C5B] text-white'
                      : 'text-[#556378] hover:text-[#081C3E]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Search Input */}
        <div className="relative w-full lg:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search holiday, month, day..."
            className="w-full pl-8 pr-8 py-2 rounded-xl bg-white border border-[#E2DDD1] text-[12.5px] text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#C49E48]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F1E36] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ANIMATED CINEMATIC HOLIDAY GALLERY GRID */}
      {filteredHolidays.length === 0 ? (
        <div className="rounded-2xl bg-[#FAF8F2] border border-[#EAE5D9] p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-white border border-[#E2DDD1] text-[#C49E48] flex items-center justify-center mx-auto">
            <Calendar className="w-5 h-5" />
          </div>
          <div className="text-[14px] font-semibold text-[#071A3C]">
            No holidays match your current filter
          </div>
          <p className="text-[12.5px] text-[#64748B]">
            Try clearing your search or switching back to all years and themes.
          </p>
          <button
            type="button"
            onClick={() => {
              setYearFilter('all');
              setCategoryFilter('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-xl bg-[#081C3E] text-white text-[12.5px] font-semibold cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <motion.div
          layout
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
        >
          <AnimatePresence mode="popLayout">
            {filteredHolidays.map((holiday, idx) => {
              const visuals = getHolidayVisuals(holiday);
              const parts = parseIsoParts(holiday.date);
              const delta = diffDaysFromToday(holiday.date);
              const isNext = nextUpcomingHoliday?.date === holiday.date;
              const imgBroken = visuals.image ? Boolean(brokenImages[visuals.image]) : true;

              return (
                <motion.article
                  key={holiday.date}
                  layout
                  initial={{ opacity: 0, y: 16, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{
                    duration: 0.28,
                    delay: Math.min(idx * 0.03, 0.3),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{ y: -4 }}
                  className={`group relative rounded-2xl overflow-hidden bg-white border transition-colors flex flex-col justify-between shadow-[0_2px_8px_rgba(6,26,58,0.04)] hover:shadow-xl ${
                    isNext
                      ? 'border-[#C49635] ring-1 ring-[#C49635]/30'
                      : 'border-[#E5E0D5] hover:border-[#C49635]/80'
                  }`}
                >
                  {/* Visual Picture Header */}
                  <div
                    onClick={() => setSpotlightDate(holiday.date)}
                    className={`relative h-40 overflow-hidden cursor-pointer bg-gradient-to-br ${visuals.fallbackGradient}`}
                  >
                    {visuals.renderCustomBackdrop ? (
                      <div className="w-full h-full transition-transform duration-500 ease-out group-hover:scale-105">
                        {visuals.renderCustomBackdrop(false)}
                      </div>
                    ) : (
                      !imgBroken &&
                      visuals.image && (
                        <img
                          src={visuals.image}
                          alt={holiday.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [visuals.image as string]: true,
                            }))
                          }
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                      )
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#061A3A]/90 via-[#061A3A]/25 to-[#061A3A]/15"
                    />

                    {/* Top Row: Calendar Tear-Off Tile + Bespoke Emblem */}
                    <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
                      <div className="w-12 rounded-xl overflow-hidden bg-[#FAF8F2] shadow-md border border-white/60 text-center shrink-0">
                        <div className="bg-[#061A3A] text-[#E5B95B] text-[9.5px] font-bold tracking-[0.1em] py-0.5 uppercase">
                          {parts.monthUpper}
                        </div>
                        <div className="font-display font-bold text-[19px] leading-tight text-[#061A3A] py-0.5 tabular-nums">
                          {parts.day}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div
                          className="w-9 h-9 rounded-xl bg-[#061A3A]/75 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-110"
                          style={{ color: visuals.accentHex }}
                          title={visuals.categoryLabel}
                        >
                          {visuals.renderEmblem('w-4.5 h-4.5')}
                        </div>
                        {!readOnly && onRemoveHoliday && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveHoliday(holiday.date);
                            }}
                            title={`Remove ${holiday.name}`}
                            aria-label={`Remove ${holiday.name}`}
                            className="w-9 h-9 rounded-xl bg-[#061A3A]/70 backdrop-blur-md border border-white/15 text-white/75 hover:text-[#FCA5A5] hover:bg-[#7F1D1D]/85 flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Bottom Scrim Metadata (Unboxed, Zero-Pill) */}
                    <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between gap-2 text-[11.5px] font-medium text-[#E2E8F0]">
                      <span className="truncate">
                        {visuals.categoryLabel} · {parts.weekdayFull}
                      </span>
                      <span className="tabular-nums text-[#E5B95B] font-semibold shrink-0">
                        {isNext ? 'Next up' : `${parts.year}`}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div
                    onClick={() => setSpotlightDate(holiday.date)}
                    className="p-4.5 flex-1 flex flex-col justify-between cursor-pointer"
                  >
                    <div>
                      <h3 className="font-display font-bold text-[17.5px] leading-snug text-[#071A3C] group-hover:text-[#0F2A56]">
                        {holiday.name}
                      </h3>
                      <p className="text-[12.5px] leading-relaxed text-[#526075] mt-1.5 line-clamp-2">
                        {holiday.note || visuals.defaultNote}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#F1EDE4] flex items-center justify-between gap-2 text-[12px]">
                      <span className="text-[#64748B] font-medium tabular-nums inline-flex items-center gap-1.5 min-w-0 truncate">
                        <Clock className="w-3.5 h-3.5 text-[#C49E48] shrink-0" />
                        <span className="truncate">
                          {parts.monthFull} {parts.day}, {parts.year}
                          {delta > 0 && delta <= 60 ? ` · ${delta}d` : ''}
                        </span>
                      </span>

                      <div className="flex items-center gap-2 shrink-0">
                        {!readOnly && onToggleApproveHoliday && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleApproveHoliday(holiday.date);
                            }}
                            title={
                              holiday.approved !== false
                                ? 'Approved for Employee section (click to hide)'
                                : 'Approve so everyone can see in Employee section'
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                              holiday.approved !== false
                                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#0E7C5B] hover:bg-[#D1FAE5]'
                                : 'bg-[#FFFBEB] border-[#FCD34D] text-[#9A6B16] hover:bg-[#FEF3C7]'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{holiday.approved !== false ? 'Approved' : 'Approve'}</span>
                          </button>
                        )}

                        <span className="inline-flex items-center gap-1 font-semibold text-[#081C3E] group-hover:text-[#B38628] transition-colors">
                          Spotlight
                          <ChevronRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* CINEMATIC HOLIDAY SPOTLIGHT MODAL */}
      <AnimatePresence>
        {spotlightHoliday && (
          <motion.div
            key="holiday-spotlight-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setSpotlightDate(null)}
            className="fixed inset-0 z-50 bg-[#061A3A]/70 backdrop-blur-[4px] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={spotlightHoliday.name}
          >
            {(() => {
              const visuals = getHolidayVisuals(spotlightHoliday);
              const parts = parseIsoParts(spotlightHoliday.date);
              const delta = diffDaysFromToday(spotlightHoliday.date);
              const imgBroken = visuals.image ? Boolean(brokenImages[visuals.image]) : true;
              const canPrev = spotlightIndex > 0;
              const canNext = spotlightIndex >= 0 && spotlightIndex < filteredHolidays.length - 1;

              return (
                <motion.div
                  key={spotlightHoliday.date}
                  initial={{ opacity: 0, scale: 0.94, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 12 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-2xl rounded-2xl overflow-hidden bg-white border border-[#E2DDD1] shadow-2xl"
                >
                  {/* Large Cinematic Artwork Header */}
                  <div
                    className={`relative h-56 sm:h-68 overflow-hidden bg-gradient-to-br ${visuals.fallbackGradient}`}
                  >
                    {visuals.renderCustomBackdrop ? (
                      <div className="w-full h-full">
                        {visuals.renderCustomBackdrop(true)}
                      </div>
                    ) : (
                      !imgBroken &&
                      visuals.image && (
                        <motion.img
                          initial={{ scale: 1.06 }}
                          animate={{ scale: 1 }}
                          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                          src={visuals.image}
                          alt={spotlightHoliday.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [visuals.image as string]: true,
                            }))
                          }
                          className="w-full h-full object-cover"
                        />
                      )
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#061A3A] via-[#061A3A]/35 to-transparent"
                    />

                    <button
                      type="button"
                      onClick={() => setSpotlightDate(null)}
                      aria-label="Close holiday spotlight"
                      className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-[#061A3A]/75 hover:bg-[#061A3A] text-white border border-white/20 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>

                    <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div
                          className="w-13 h-13 rounded-2xl bg-[#061A3A]/85 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0"
                          style={{ color: visuals.accentHex }}
                        >
                          {visuals.renderEmblem('w-6 h-6')}
                        </div>
                        <div>
                          <div className="text-[11px] font-semibold tracking-[0.12em] text-[#E5B95B] uppercase">
                            {visuals.categoryLabel} · {parts.weekdayFull}
                          </div>
                          <h3 className="font-display font-bold text-[24px] sm:text-[28px] leading-tight text-white mt-0.5">
                            {spotlightHoliday.name}
                          </h3>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Modal Details */}
                  <div className="p-6 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-xl bg-[#FAF8F2] border border-[#EAE5D9] px-4 py-3">
                        <div className="text-[11px] font-medium text-[#64748B]">Calendar Date</div>
                        <div className="text-[14px] font-bold text-[#071A3C] mt-0.5 tabular-nums">
                          {parts.monthFull} {parts.day}, {parts.year}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#FAF8F2] border border-[#EAE5D9] px-4 py-3">
                        <div className="text-[11px] font-medium text-[#64748B]">Day of Week</div>
                        <div className="text-[14px] font-bold text-[#071A3C] mt-0.5">
                          {parts.weekdayFull}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#FAF8F2] border border-[#EAE5D9] px-4 py-3">
                        <div className="text-[11px] font-medium text-[#64748B]">Schedule Status</div>
                        <div className="text-[14px] font-bold text-[#0E7C5B] mt-0.5 tabular-nums">
                          {delta === 0
                            ? 'Today'
                            : delta > 0
                            ? `In ${delta} ${delta === 1 ? 'day' : 'days'}`
                            : `${Math.abs(delta)} days ago`}
                        </div>
                      </div>
                    </div>

                    <p className="text-[14px] leading-relaxed text-[#334155]">
                      {spotlightHoliday.note || visuals.defaultNote}
                    </p>

                    <div className="pt-3 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!canPrev}
                          onClick={() =>
                            canPrev && setSpotlightDate(filteredHolidays[spotlightIndex - 1].date)
                          }
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] text-[12.5px] font-semibold text-[#081C3E] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ChevronLeft className="w-4 h-4" />
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={!canNext}
                          onClick={() =>
                            canNext && setSpotlightDate(filteredHolidays[spotlightIndex + 1].date)
                          }
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FAF8F2] border border-[#E2DDD1] text-[12.5px] font-semibold text-[#081C3E] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                          Next
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!readOnly && onToggleApproveHoliday && (
                          <button
                            type="button"
                            onClick={() => onToggleApproveHoliday(spotlightHoliday.date)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-[12.5px] font-semibold transition-colors cursor-pointer ${
                              spotlightHoliday.approved !== false
                                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#0E7C5B] hover:bg-[#D1FAE5]'
                                : 'bg-[#081C3E] border-[#081C3E] text-white hover:bg-[#0F2A56]'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {spotlightHoliday.approved !== false
                                ? 'Approved for Employees'
                                : 'Approve for Employees'}
                            </span>
                          </button>
                        )}

                        {!readOnly && onRemoveHoliday && (
                          <button
                            type="button"
                            onClick={() => {
                              onRemoveHoliday(spotlightHoliday.date);
                              setSpotlightDate(null);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E5D3D3] hover:bg-[#FEF2F2] text-[#B91C1C] text-[12.5px] font-semibold transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove holiday
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
