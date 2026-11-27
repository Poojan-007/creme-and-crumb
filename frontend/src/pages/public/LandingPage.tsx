import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../../design-system/Button";
import { AiBubble, UserBubble } from "../../design-system/ChatBubble";
import { QuickReplyChip } from "../../design-system/Chip";
import { WelcomeMascotScene, SparkleDoodle } from "../../design-system/Illustrations";
import { NutritionPanel } from "../../design-system/NutritionBadge";
import { QrPreview } from "../../design-system/QrPreview";
import { Modal } from "../../design-system/Modal";
import { useAuthStore } from "../../store/authStore";
import { Sparkles, SlidersHorizontal, Salad } from "lucide-react";

const shortcuts = [
  { label: "Something spicy 🌶️", craving: "spicy" },
  { label: "Light & healthy 🥗", craving: "light" },
  { label: "Street food cravings 🥟", craving: "street food" },
  { label: "Surprise me ✨", craving: "surprise" },
];

// Table 1's real, seeded QR token — same table the admin Tables & QR page
// manages. Showing the actual code here (rather than jumping straight past
// it) is what makes this a believable stand-in for a printed table QR code.
const DEMO_TABLE_TOKEN = "qr-t01-9f3a";

export function LandingPage() {
  const customer = useAuthStore((s) => s.customer);
  const navigate = useNavigate();
  const [showQr, setShowQr] = useState(false);

  // The landing page is marketing-only — a signed-in customer coming back to
  // "/" (e.g. clicking the logo) belongs on their own Home, not the pitch.
  useEffect(() => {
    if (customer) navigate("/home", { replace: true });
  }, [customer, navigate]);

  if (customer) return null;

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden px-4 sm:px-6 pt-10 pb-16 sm:pt-16 sm:pb-24">
        <SparkleDoodle className="absolute top-10 left-[8%] hidden sm:block" />
        <SparkleDoodle className="absolute bottom-8 right-[12%] hidden sm:block" color="#EFA9A0" />
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-10 items-center">
          <div className="text-center lg:text-left">
            <h1 className="display-heading text-4xl sm:text-5xl lg:text-[3.25rem]">
              Tell us what<br className="hidden sm:block" /> you're craving.
            </h1>
            <p className="text-muted text-base sm:text-lg mt-4 max-w-md mx-auto lg:mx-0">
              Skip the menu scroll. Tell our AI your budget, mood or a dish name — it'll find exactly what you want from our real, available menu.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mt-7 justify-center lg:justify-start">
              <Link to="/discover"><Button size="lg" icon={<Sparkles size={18} />}>Find My Food</Button></Link>
              <Button size="lg" variant="secondary" onClick={() => setShowQr(true)}>Scan Table QR</Button>
            </div>
            <div className="flex gap-2 flex-wrap justify-center lg:justify-start mt-5">
              {shortcuts.map((s) => (
                <Link key={s.craving} to={`/discover?craving=${encodeURIComponent(s.craving)}`}>
                  <QuickReplyChip label={s.label} onClick={() => {}} />
                </Link>
              ))}
            </div>
          </div>

          <div className="flex justify-center">
            <div className="w-full max-w-sm bg-surface border border-border rounded-xl2 shadow-pop p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2 pb-2 border-b border-border">
                <WelcomeMascotScene size={36} />
                <span className="font-bold text-sm text-espresso">Café Companion</span>
              </div>
              <AiBubble>Hey! 👋 What's your budget for this order?</AiBubble>
              <UserBubble text="Around ₹200, something cheesy" />
              <AiBubble>Perfect — here's a Classic Margherita Pizza, ₹320 for a large, or Paneer Tikka Skewers at ₹220. Want a closer look?</AiBubble>
            </div>
          </div>
        </div>
      </section>

      {/* Why AI ordering */}
      <section className="px-4 sm:px-6 py-14 bg-surface border-y border-border">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-extrabold text-2xl text-espresso text-center mb-10">Discovery, not decision fatigue.</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            <Feature icon={<Sparkles size={22} />} title="Personalized recommendations" desc="Tell us your budget and mood — we recommend real, available dishes that fit, ranked to taste." />
            <Feature icon={<SlidersHorizontal size={22} />} title="Full customization" desc="Spice level, portions, add-ons — priced live from the kitchen's actual configuration, never guessed." />
            <Feature icon={<Salad size={22} />} title="Nutrition, clearly labeled" desc="Estimated vs. verified nutrition shown honestly, with allergens and dietary tags where configured." />
          </div>
          <div className="mt-10 max-w-sm mx-auto">
            <NutritionPanel nutrition={{ calories: 310, proteinG: 18, carbsG: 9, fatG: 22, source: "estimated" }} />
          </div>
        </div>
      </section>

      <Modal open={showQr} onClose={() => setShowQr(false)} title="Table 1" size="sm">
        <div className="flex flex-col items-center gap-4 text-center">
          <QrPreview token={DEMO_TABLE_TOKEN} size={180} />
          <p className="text-sm text-muted">
            This is what a table's real QR code looks like — point a phone camera at one to start ordering straight to that table, no app needed.
          </p>
          <Button fullWidth onClick={() => navigate(`/table/${DEMO_TABLE_TOKEN}`)}>Simulate Scan</Button>
        </div>
      </Modal>
    </div>
  );
}

function Feature({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex flex-col items-center text-center gap-2 p-5 rounded-xl2 bg-cream">
      <div className="h-11 w-11 rounded-full bg-terracotta/10 text-terracotta-dark flex items-center justify-center">{icon}</div>
      <h3 className="font-bold text-espresso">{title}</h3>
      <p className="text-sm text-muted">{desc}</p>
    </div>
  );
}

