// Cohesive, restrained-color SVG illustration system — outlines in espresso,
// fills from the brand palette only. Used for branding, greetings, empty/
// loading/success states rather than ad-hoc emoji or clip art.

export function Mascot({ size = 64, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="22" fill="#F5CB70" stroke="#38251D" strokeWidth="2" />
      <ellipse cx="24" cy="31" rx="2.6" ry="3.2" fill="#38251D" />
      <ellipse cx="40" cy="31" rx="2.6" ry="3.2" fill="#38251D" />
      <path d="M22 41 Q32 49 42 41" stroke="#38251D" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <ellipse cx="20" cy="38" rx="3" ry="2" fill="#EFA9A0" opacity="0.6" />
      <ellipse cx="44" cy="38" rx="3" ry="2" fill="#EFA9A0" opacity="0.6" />
      <path d="M14 18c2-6 10-8 10-8" stroke="#38251D" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M50 18c-2-6-10-8-10-8" stroke="#38251D" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function SteamDoodle({ className }: { className?: string }) {
  return (
    <svg width="28" height="36" viewBox="0 0 28 36" className={className} aria-hidden="true">
      <path d="M8 34c-4-4-4-8 0-12s4-8 0-12" stroke="#D96843" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.5" className="animate-steam-rise" />
      <path d="M20 34c-4-4-4-8 0-12s4-8 0-12" stroke="#D96843" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.35" className="animate-steam-rise" style={{ animationDelay: "0.4s" }} />
    </svg>
  );
}

export function SparkleDoodle({ className, color = "#F5CB70" }: { className?: string; color?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" className={className} aria-hidden="true">
      <path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z" fill={color} />
    </svg>
  );
}

export function EmptyPlateIllustration({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="46" fill="#FFFCF7" stroke="#E8DCCF" strokeWidth="2" />
      <circle cx="60" cy="60" r="30" fill="none" stroke="#E8DCCF" strokeWidth="2" />
      <path d="M44 52 Q60 44 76 52" stroke="#D96843" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.5" />
      <circle cx="48" cy="68" r="3" fill="#A8B995" />
      <circle cx="60" cy="72" r="3" fill="#F5CB70" />
      <circle cx="72" cy="68" r="3" fill="#EFA9A0" />
    </svg>
  );
}

export function SuccessBurstIllustration({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="40" fill="#A8B995" opacity="0.25" />
      <circle cx="60" cy="60" r="28" fill="#A8B995" />
      <path d="M48 60 L57 69 L75 50" stroke="#FFFCF7" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <SparkleDoodle className="absolute" />
    </svg>
  );
}

export function ErrorCloudIllustration({ size = 110 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 110 110" aria-hidden="true">
      <circle cx="55" cy="55" r="38" fill="#EFA9A0" opacity="0.25" />
      <circle cx="55" cy="55" r="26" fill="#EFA9A0" />
      <line x1="46" y1="46" x2="64" y2="64" stroke="#38251D" strokeWidth="4" strokeLinecap="round" />
      <line x1="64" y1="46" x2="46" y2="64" stroke="#38251D" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function WelcomeMascotScene({ size = 160 }: { size?: number }) {
  return (
    <div className="relative inline-block">
      <Mascot size={size} />
      <SteamDoodle className="absolute -top-6 left-1/2 -translate-x-1/2" />
      <SparkleDoodle className="absolute -right-2 top-2" />
      <SparkleDoodle className="absolute -left-3 bottom-6" color="#EFA9A0" />
    </div>
  );
}
