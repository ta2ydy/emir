import React from 'react';
import { DessertMotif } from '../types/game';

interface EmblemProps {
  motif: DessertMotif;
  className?: string;
}

export const WaferIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="6" width="24" height="20" rx="3" fill="#E59A45" stroke="#FFF3D6" strokeWidth="1.6" />
    <rect x="6" y="13" width="20" height="6" fill="#FDF2E3" />
    <path d="M9 6V26M16 6V26M23 6V26M4 11H28M4 21H28" stroke="#9A5314" strokeWidth="1.4" opacity="0.7" />
    <path d="M23 5L29 10L26 12L21 7Z" fill="#B45309" />
  </svg>
);

export const GoldChocolateIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="goldChocGrad" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="50%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    <rect x="5" y="4" width="22" height="24" rx="4" fill="url(#goldChocGrad)" stroke="#FFFBEB" strokeWidth="1.5" />
    <rect x="8.5" y="7.5" width="6.5" height="7" rx="1.2" fill="#FDE047" stroke="#92400E" strokeWidth="1.2" />
    <rect x="17" y="7.5" width="6.5" height="7" rx="1.2" fill="#FBBF24" stroke="#92400E" strokeWidth="1.2" />
    <rect x="8.5" y="17.5" width="6.5" height="7" rx="1.2" fill="#FBBF24" stroke="#92400E" strokeWidth="1.2" />
    <rect x="17" y="17.5" width="6.5" height="7" rx="1.2" fill="#D97706" stroke="#92400E" strokeWidth="1.2" />
    <path d="M9 8L12 11" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
  </svg>
);

export const DessertEmblem: React.FC<EmblemProps> = ({ motif, className = 'w-12 h-12' }) => {
  switch (motif) {
    case 'baklava':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <polygon points="32,8 56,28 32,48 8,28" fill="#F59E0B" stroke="#FDE68A" strokeWidth="2.5" />
          <polygon points="32,14 48,28 32,42 16,28" fill="#D97706" />
          <polygon points="32,48 56,28 56,37 32,56 8,37 8,28" fill="#92400E" />
          <circle cx="32" cy="27" r="6" fill="#65A30D" />
          <circle cx="30" cy="25" r="2.2" fill="#BEF264" />
        </svg>
      );
    case 'lokum':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="18" width="26" height="26" rx="5" fill="#F43F5E" stroke="#FFE4E6" strokeWidth="2.2" />
          <rect x="26" y="24" width="24" height="24" rx="5" fill="#FB7185" stroke="#FFF1F2" strokeWidth="2.2" />
          <circle cx="34" cy="32" r="2" fill="#FFFFFF" opacity="0.85" />
          <circle cx="41" cy="38" r="1.8" fill="#FFFFFF" opacity="0.85" />
          <circle cx="22" cy="26" r="1.6" fill="#FFFFFF" opacity="0.7" />
        </svg>
      );
    case 'sutlac':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M14 32H50C48 45 41 52 32 52C23 52 16 45 14 32Z" fill="#78350F" stroke="#FDE68A" strokeWidth="2" />
          <ellipse cx="32" cy="31" rx="18" ry="8" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="2" />
          <ellipse cx="32" cy="30" rx="11" ry="4.5" fill="#D97706" opacity="0.75" />
          <ellipse cx="29" cy="29" rx="5" ry="2" fill="#92400E" opacity="0.7" />
        </svg>
      );
    case 'kunefe':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="33" r="21" fill="#9A3412" stroke="#FCD34D" strokeWidth="2.5" />
          <circle cx="32" cy="33" r="16" fill="#F59E0B" />
          <path d="M20 28C26 24 38 24 44 28M18 34C26 30 38 30 46 34M21 40C27 37 37 37 43 40" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
          <circle cx="32" cy="33" r="6" fill="#84CC16" />
          <circle cx="31" cy="31" r="2" fill="#ECFCCB" />
        </svg>
      );
    case 'kazandibi':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M16 42L24 20H48L40 42H16Z" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="2" />
          <path d="M16 42C24 48 36 48 44 42L48 20C43 17 29 17 24 20L16 42Z" fill="#FEF3C7" />
          <path d="M23 21C29 17 42 17 47 21L45 27C37 24 28 24 21 27L23 21Z" fill="#78350F" />
        </svg>
      );
    case 'revani':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M12 28L32 16L52 28L32 40L12 28Z" fill="#FBBF24" stroke="#FEF3C7" strokeWidth="2" />
          <path d="M12 28V40L32 52V40L12 28Z" fill="#D97706" />
          <path d="M52 28V40L32 52V40L52 28Z" fill="#B45309" />
          <circle cx="32" cy="28" r="4" fill="#FFFBEB" />
        </svg>
      );
    case 'sekerpare':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <ellipse cx="32" cy="34" rx="20" ry="14" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2.5" />
          <ellipse cx="32" cy="32" rx="16" ry="10" fill="#FBBF24" />
          <ellipse cx="32" cy="31" rx="6" ry="5" fill="#78350F" />
          <ellipse cx="30" cy="29.5" rx="2" ry="1.5" fill="#D97706" />
        </svg>
      );
    case 'tulumba':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="16" y="22" width="32" height="16" rx="8" transform="rotate(-18 32 32)" fill="#F59E0B" stroke="#FDE68A" strokeWidth="2.2" />
          <path d="M20 35L44 26M23 40L47 31" stroke="#92400E" strokeWidth="2" strokeLinecap="round" />
          <circle cx="48" cy="24" r="3" fill="#FBBF24" />
        </svg>
      );
    case 'asure':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M12 31H52C50 45 42 52 32 52C22 52 14 45 12 31Z" fill="#B45309" stroke="#FDE68A" strokeWidth="2" />
          <ellipse cx="32" cy="31" rx="20" ry="8" fill="#FEF3C7" />
          <circle cx="25" cy="30" r="2.6" fill="#E11D48" />
          <circle cx="33" cy="28" r="2.6" fill="#E11D48" />
          <circle cx="38" cy="32" r="2.5" fill="#65A30D" />
          <circle cx="29" cy="34" r="2.4" fill="#92400E" />
        </svg>
      );
    case 'gullac':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="24" width="36" height="22" rx="4" fill="#FFF1F2" stroke="#FDA4AF" strokeWidth="2" />
          <path d="M14 31H50M14 38H50" stroke="#FECDD3" strokeWidth="2" />
          <circle cx="32" cy="24" r="6" fill="#E11D48" />
          <circle cx="29" cy="22" r="2" fill="#FDA4AF" />
        </svg>
      );
    case 'helva':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="18" width="36" height="28" rx="6" fill="#FDE68A" stroke="#F59E0B" strokeWidth="2.5" />
          <path d="M20 26H44M20 33H40M20 40H36" stroke="#B45309" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
          <ellipse cx="42" cy="24" rx="4" ry="2.5" fill="#FEF9C3" />
        </svg>
      );
    case 'karamel':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="16" y="16" width="32" height="32" rx="7" fill="#D97706" stroke="#FDE68A" strokeWidth="2.5" />
          <path d="M16 26C22 29 25 38 30 33C35 28 40 37 48 31V18C48 17 47 16 46 16H18C17 16 16 17 16 18V26Z" fill="#FBBF24" />
          <circle cx="25" cy="23" r="2.5" fill="#FFFBEB" opacity="0.8" />
        </svg>
      );
    case 'fistik':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <ellipse cx="32" cy="32" rx="16" ry="21" fill="#84CC16" stroke="#ECFCCB" strokeWidth="2.5" />
          <path d="M20 18C14 26 14 40 24 49" stroke="#D97706" strokeWidth="4" strokeLinecap="round" />
          <path d="M44 18C50 26 50 40 40 49" stroke="#D97706" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="29" cy="27" rx="4" ry="8" fill="#BEF264" opacity="0.7" />
        </svg>
      );
    case 'gofret':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="16" width="36" height="32" rx="5" fill="#EA580C" stroke="#FED7AA" strokeWidth="2.5" />
          <rect x="16" y="28" width="32" height="8" fill="#FFF7ED" />
          <path d="M24 16V48M32 16V48M40 16V48" stroke="#7C2D12" strokeWidth="2" opacity="0.55" />
        </svg>
      );
    case 'dondurma':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <polygon points="22,32 42,32 32,56" fill="#D97706" stroke="#FDE68A" strokeWidth="2" />
          <circle cx="32" cy="24" r="13" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="2" />
          <circle cx="24" cy="28" r="8" fill="#BAE6FD" />
          <circle cx="40" cy="28" r="8" fill="#F0F9FF" />
          <circle cx="32" cy="14" r="4" fill="#F43F5E" />
        </svg>
      );
    case 'bonibon':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="26" r="10" fill="#EC4899" stroke="#FCE7F3" strokeWidth="2" />
          <circle cx="42" cy="26" r="10" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="2" />
          <circle cx="33" cy="40" r="10" fill="#FACC15" stroke="#FEF9C3" strokeWidth="2" />
          <circle cx="21" cy="23" r="2.5" fill="#FFFFFF" opacity="0.7" />
          <circle cx="39" cy="23" r="2.5" fill="#FFFFFF" opacity="0.7" />
          <circle cx="30" cy="37" r="2.5" fill="#FFFFFF" opacity="0.7" />
        </svg>
      );
    case 'krokan':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <polygon points="18,16 46,14 54,32 44,50 18,48 10,32" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2.5" />
          <circle cx="26" cy="26" r="4" fill="#78350F" />
          <circle cx="38" cy="24" r="3.5" fill="#92400E" />
          <circle cx="32" cy="38" r="4.5" fill="#78350F" />
          <circle cx="42" cy="36" r="3" fill="#B45309" />
          <path d="M22 10L26 16L32 8L38 16L42 10" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'kakao':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <ellipse cx="32" cy="32" rx="18" ry="14" fill="#451A03" stroke="#F59E0B" strokeWidth="2.5" />
          <path d="M18 32H46M22 24C28 28 36 28 42 24M22 40C28 36 36 36 42 40" stroke="#D97706" strokeWidth="2" />
          <circle cx="32" cy="32" r="4" fill="#FDE047" />
        </svg>
      );
    case 'vanilya':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="18" fill="#FEF9C3" stroke="#FACC15" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="11" fill="#FEF08A" />
          <path d="M26 24L32 32L38 24M26 40L32 32L38 40" stroke="#B45309" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'sufle':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M16 32H48L44 50H20L16 32Z" fill="#9A3412" stroke="#FED7AA" strokeWidth="2" />
          <path d="M17 32C17 21 24 16 32 16C40 16 47 21 47 32H17Z" fill="#451A03" stroke="#FDBA74" strokeWidth="2" />
          <path d="M28 20C30 26 36 27 38 34" stroke="#F97316" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'puding':
    default:
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M16 46L22 22H42L48 46H16Z" fill="#E11D48" stroke="#FFE4E6" strokeWidth="2.2" />
          <path d="M21 22C24 27 28 27 32 23C36 27 40 27 43 22C41 18 23 18 21 22Z" fill="#451A03" />
          <circle cx="32" cy="17" r="4" fill="#FB7185" />
        </svg>
      );
  }
};
