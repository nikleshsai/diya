import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Award,
  CalendarCheck,
  CheckCircle2,
  MapPin,
  Palette,
  Phone,
  Play,
  Scissors,
  Sparkles,
} from 'lucide-react';
import { BOUTIQUE_COLLECTIONS, DESIGN_7356_COLORS } from '../data/design7356';
import { SilkCanvas3D } from './SilkCanvas3D';

gsap.registerPlugin(ScrollTrigger);

interface HomePageProps {
  onNavigateProduct: (initialColorId?: string) => void;
  onReplayIntro: () => void;
  introActive: boolean;
  reducedMotion: boolean;
  isMobile: boolean;
}

const WHY_CHOOSE_ITEMS = [
  {
    icon: Sparkles,
    title: 'Intricate Aari Work',
    desc: 'Every bead, kundan accent, and zardosi stitch is hand-tacked on traditional wooden frames by Vellore master artisans.',
  },
  {
    icon: Palette,
    title: 'Personalised Colour Selection',
    desc: 'Preview your blouse in 15 curated silk shades while keeping the exact antique gold zari border and beadwork intact.',
  },
  {
    icon: CalendarCheck,
    title: 'Limited Daily Production',
    desc: 'We accept a maximum of three blouse orders per production day so every garment receives unhurried couture focus.',
  },
  {
    icon: Award,
    title: 'Made with Attention to Detail',
    desc: 'Reinforced piping, breathable pure mulmul lining, and balanced neckline geometry tailored for effortless drape.',
  },
];

const COLLECTION_PRESET_COLORS: Record<string, string> = {
  'aari-work': 'wine',
  'bridal-blouses': 'bridal-red',
  'designer-blouses': 'emerald-green',
  'customised-blouses': 'royal-blue',
};

export function HomePage({
  onNavigateProduct,
  onReplayIntro,
  introActive,
  reducedMotion,
  isMobile,
}: HomePageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [enquirySent, setEnquirySent] = useState(false);
  const [enquiryName, setEnquiryName] = useState('');
  const [enquiryPhone, setEnquiryPhone] = useState('');
  const [enquiryNote, setEnquiryNote] = useState('');

  useEffect(() => {
    if (reducedMotion || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.collection-card',
        { y: 24, opacity: 0.9 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#collections',
            start: 'top 85%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '.story-reveal',
        { y: 20, opacity: 0.9 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '#about-us',
            start: 'top 85%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '.why-card',
        { y: 18, opacity: 0.9 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '#aari-work',
            start: 'top 85%',
            once: true,
          },
        }
      );
    }, rootRef);

    return () => ctx.revert();
  }, [reducedMotion, isMobile]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const handleEnquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryName.trim()) return;
    setEnquirySent(true);
  };

  return (
    <div ref={rootRef} className="relative bg-[#F8F5EF] text-[#28231F]">
      {/* 1. HERO SECTION */}
      <section
        id="hero"
        className="relative overflow-hidden border-b border-[#D9C7AD]/60 bg-gradient-to-b from-[#F8F5EF] via-[#F8F5EF] to-[#E8DCC8]/45"
      >
        {!introActive && !reducedMotion && !isMobile && (
          <SilkCanvas3D className="absolute inset-0 h-full w-full opacity-55" particleCount={55} />
        )}

        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-10 lg:py-20">
          {/* Editorial Copy */}
          <div className="lg:col-span-6">
            <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-[#B08D57]/40 bg-[#E8DCC8]/65 px-4 py-1.5 text-[11px] font-medium tracking-[0.24em] uppercase text-[#722F43] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-[#B08D57]" />
              <span>Diya Boutique · Vellore</span>
            </div>

            <h1 className="hero-stagger font-editorial mt-6 text-4xl font-semibold leading-[1.08] tracking-tight text-[#28231F] sm:text-5xl lg:text-6xl">
              Heirloom Aari Artistry,{' '}
              <span className="italic font-normal text-[#722F43]">Tailored in Your Shade.</span>
            </h1>

            <p className="hero-stagger mt-6 max-w-xl text-base leading-relaxed text-[#28231F]/80 sm:text-lg">
              Crafted in Vellore for brides and connoisseurs of South Indian silk couture. Explore
              hand-beaded Aari work and preview our signature Design 7356 across fifteen curated
              fabric colours before a single stitch is placed.
            </p>

            <div className="hero-stagger mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigateProduct('wine')}
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#722F43] px-7 py-3.5 text-xs font-medium tracking-[0.18em] uppercase text-[#F8F5EF] shadow-lg shadow-[#722F43]/15 transition-all hover:bg-[#5b2434] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
              >
                <span>Customise Your Blouse</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('collections')}
                className="inline-flex items-center gap-2 rounded-full border border-[#B08D57]/60 bg-[#F8F5EF]/80 px-7 py-3.5 text-xs font-medium tracking-[0.18em] uppercase text-[#28231F] backdrop-blur-sm transition-all hover:border-[#722F43] hover:bg-[#E8DCC8]/60"
              >
                <span>Explore Collection</span>
              </button>
            </div>

            <div className="hero-stagger mt-10 grid max-w-md grid-cols-3 gap-5 border-t border-[#D9C7AD] pt-6">
              <div>
                <p className="font-editorial text-2xl font-semibold text-[#722F43] sm:text-3xl">15</p>
                <p className="mt-0.5 text-[11px] tracking-[0.12em] uppercase text-[#28231F]/65">
                  Silk Shades
                </p>
              </div>
              <div>
                <p className="font-editorial text-2xl font-semibold text-[#722F43] sm:text-3xl">
                  3 / Day
                </p>
                <p className="mt-0.5 text-[11px] tracking-[0.12em] uppercase text-[#28231F]/65">
                  Atelier Capacity
                </p>
              </div>
              <div>
                <p className="font-editorial text-2xl font-semibold text-[#722F43] sm:text-3xl">
                  #7356
                </p>
                <p className="mt-0.5 text-[11px] tracking-[0.12em] uppercase text-[#28231F]/65">
                  Signature Piece
                </p>
              </div>
            </div>
          </div>

          {/* Editorial Fashion Frame */}
          <div className="hero-stagger relative lg:col-span-6">
            <div className="relative mx-auto max-w-lg">
              {/* Soft Champagne Halo */}
              <div
                className="absolute -inset-4 -z-10 rounded-[2.25rem] bg-gradient-to-tr from-[#E8DCC8] via-[#F8F5EF] to-[#D9C7AD]/70 blur-xl"
                aria-hidden="true"
              />

              <div className="relative overflow-hidden rounded-[1.75rem] border border-[#B08D57]/45 bg-[#E8DCC8]/40 p-2.5 shadow-2xl shadow-[#28231F]/10">
                <div className="relative aspect-[1432/1462] overflow-hidden rounded-[1.3rem] bg-[#E8DCC8]">
                  <img
                    src="/assets/design-7356-master.webp"
                    alt="Diya Boutique Design 7356 Designer Aari Work Blouse with antique gold zari border"
                    className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-[1.02]"
                  />

                  {/* Subtle glassmorphic atelier badge */}
                  <button
                    type="button"
                    onClick={() => onNavigateProduct('wine')}
                    className="group absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl border border-[#F8F5EF]/50 bg-[#F8F5EF]/82 px-4 py-3 text-left backdrop-blur-md transition-all hover:bg-[#F8F5EF]"
                  >
                    <div>
                      <span className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#B08D57]">
                        Interactive Studio · Design 7356
                      </span>
                      <p className="font-editorial text-lg font-semibold text-[#28231F]">
                        Try 15 Silk Colours Live
                      </p>
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#722F43] text-[#F8F5EF] transition-transform group-hover:translate-x-0.5">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED COLLECTIONS */}
      <section id="collections" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10">
        <div className="flex flex-col items-start justify-between gap-4 border-b border-[#D9C7AD]/70 pb-8 md:flex-row md:items-end">
          <div>
            <span className="text-[11px] font-semibold tracking-[0.26em] uppercase text-[#B08D57]">
              Curated Categories
            </span>
            <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#28231F] sm:text-5xl">
              Featured Collections
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#28231F]/70">
            Select a collection to launch our interactive customisation studio with Design 7356 in a
            paired boutique shade.
          </p>
        </div>

        <div
          className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
          style={{ perspective: '1100px' }}
        >
          {BOUTIQUE_COLLECTIONS.map((col, idx) => (
            <motion.button
              key={col.id}
              type="button"
              onClick={() => onNavigateProduct(COLLECTION_PRESET_COLORS[col.id] ?? 'wine')}
              whileHover={reducedMotion ? undefined : { y: -8, rotateX: 2, rotateY: -2 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="collection-card group relative flex flex-col justify-between rounded-3xl border border-[#D9C7AD]/80 bg-gradient-to-b from-[#F8F5EF] to-[#E8DCC8]/45 p-7 text-left shadow-sm transition-shadow hover:border-[#B08D57] hover:shadow-xl"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold tracking-[0.24em] uppercase text-[#B08D57]">
                    0{idx + 1} · {col.tag}
                  </span>
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-[#28231F]/15"
                    style={{ backgroundColor: col.accent }}
                  />
                </div>

                <h3 className="font-editorial mt-5 text-2xl font-semibold text-[#28231F] transition-colors group-hover:text-[#722F43]">
                  {col.title}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-[#28231F]/75">{col.description}</p>
              </div>

              <div className="mt-8 flex items-center justify-between border-t border-[#D9C7AD]/60 pt-4 text-xs font-medium tracking-[0.16em] uppercase text-[#722F43]">
                <span>Preview Design {col.featuredDesign}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* 3. BRAND STORY & WHY CHOOSE DIYA BOUTIQUE */}
      <section id="about-us" className="border-y border-[#D9C7AD]/70 bg-[#E8DCC8]/35">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="story-reveal lg:col-span-5">
              <span className="text-[11px] font-semibold tracking-[0.26em] uppercase text-[#B08D57]">
                Our Heritage · Vellore
              </span>
              <h2 className="font-editorial mt-3 text-3xl font-semibold leading-tight text-[#28231F] sm:text-5xl">
                Where Classical Tamil Craft Meets{' '}
                <span className="italic font-normal text-[#722F43]">Modern Couture</span>
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[#28231F]/80">
                At Diya Boutique in Vellore, every bridal and festive blouse begins on a stretched
                wooden Aari frame. Our karigars trace temple geometry, paisley borders, and floral
                vines by hand using antique metallic zari and fine beads—never mass-printed, never
                rushed.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#28231F]/70">
                Because hand embroidery takes hours of focused craftsmanship, we cap production at
                three custom blouses per day, giving your saree pairing bespoke colour matching and
                dependable atelier timelines.
              </p>
            </div>

            <div id="aari-work" className="lg:col-span-7">
              <div className="mb-5 flex items-center gap-2 text-xs font-semibold tracking-[0.22em] uppercase text-[#722F43]">
                <Scissors className="h-4 w-4 text-[#B08D57]" />
                <span>Why Choose Diya Boutique</span>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                {WHY_CHOOSE_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="why-card rounded-2xl border border-[#D9C7AD] bg-[#F8F5EF]/90 p-6 shadow-xs transition-colors hover:border-[#B08D57]"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#B08D57]/40 bg-[#E8DCC8]/60 text-[#722F43]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="font-editorial mt-4 text-xl font-semibold text-[#28231F]">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#28231F]/75">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CUSTOMISATION HIGHLIGHT */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-10">
        <div className="relative overflow-hidden rounded-[2rem] border border-[#B08D57]/45 bg-gradient-to-br from-[#F8F5EF] via-[#E8DCC8]/55 to-[#D9C7AD]/45 p-8 shadow-xl sm:p-12 lg:p-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#722F43]/25 bg-[#F8F5EF]/80 px-3.5 py-1 text-[11px] font-semibold tracking-[0.22em] uppercase text-[#722F43]">
                Bespoke Colour Studio
              </span>
              <h2 className="font-editorial mt-4 text-3xl font-semibold leading-tight text-[#28231F] sm:text-5xl">
                Choose Your Silk Colour.{' '}
                <span className="italic font-normal text-[#722F43]">
                  Keep Every Gold Embroidery Detail.
                </span>
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#28231F]/80">
                Found the ideal back neckline and Aari pattern, but need it dyed to match your
                Kanjivaram or Banarasi saree? With Design 7356, click any of our 15 signature shades
                to recolour ONLY the silk fabric—preserving every antique zari motif, gold bead, and
                hand-finished piping in real time.
              </p>

              {/* Quick clickable 15-colour preview strip */}
              <div className="mt-7">
                <p className="mb-3 text-[11px] font-semibold tracking-[0.2em] uppercase text-[#28231F]/60">
                  Click any shade to launch Design 7356 in that colour
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {DESIGN_7356_COLORS.map((swatch) => (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => onNavigateProduct(swatch.id)}
                      title={`Preview Design 7356 in ${swatch.name}`}
                      aria-label={`Preview Design 7356 in ${swatch.name}`}
                      className="group relative h-8 w-8 rounded-full border border-[#28231F]/20 shadow-xs transition-transform hover:scale-115 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
                      style={{ backgroundColor: swatch.hex }}
                    >
                      <span className="sr-only">{swatch.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-9">
                <button
                  type="button"
                  onClick={() => onNavigateProduct('wine')}
                  className="group inline-flex items-center gap-3 rounded-full bg-[#722F43] px-8 py-4 text-xs font-semibold tracking-[0.22em] uppercase text-[#F8F5EF] shadow-lg shadow-[#722F43]/20 transition-all hover:bg-[#5b2434]"
                >
                  <span>CUSTOMISE YOUR BLOUSE</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-[#B08D57]/40 bg-[#F8F5EF]/85 p-6 backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-[#D9C7AD] pb-4">
                  <div>
                    <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#B08D57]">
                      Featured Customisable Piece
                    </p>
                    <p className="font-editorial text-2xl font-semibold text-[#28231F]">
                      Design No. 7356
                    </p>
                  </div>
                  <span className="rounded-full bg-[#722F43]/10 px-3 py-1 text-xs font-semibold text-[#722F43]">
                    ₹6,850
                  </span>
                </div>
                <ul className="mt-4 space-y-2.5 text-sm text-[#28231F]/80">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B08D57]" />
                    Mask-isolated fabric recolouring across 15 shades
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B08D57]" />
                    Gold zari V-yoke, brocade weave &amp; beads protected
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B08D57]" />
                    Live queue-aware completion &amp; delivery dates
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. CONTACT & VELLORE ATELIER FOOTER */}
      <footer id="contact" className="border-t border-[#D9C7AD] bg-[#E8DCC8]/40">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-10">
          <div className="lg:col-span-5">
            <span className="font-editorial text-2xl font-semibold tracking-[0.18em] uppercase text-[#28231F]">
              DIYA BOUTIQUE
            </span>
            <p className="mt-1 text-xs tracking-[0.22em] uppercase text-[#B08D57]">
              Vellore · Tamil Nadu
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#28231F]/75">
              Bespoke Aari embroidery, bridal blouse tailoring, and heritage saree pairings crafted
              with tradition and precision.
            </p>

            <div className="mt-6 space-y-2.5 text-sm text-[#28231F]/80">
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[#722F43]" />
                <span>Katpadi Main Road, Vellore, Tamil Nadu (Atelier Demo)</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#722F43]" />
                <span>Mon – Sat · 10:00 AM – 8:00 PM IST</span>
              </p>
            </div>

            <button
              type="button"
              onClick={onReplayIntro}
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#B08D57]/60 bg-[#F8F5EF] px-4 py-2 text-xs font-medium tracking-[0.15em] uppercase text-[#28231F] transition-colors hover:border-[#722F43] hover:text-[#722F43]"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Replay 3D Silk Intro</span>
            </button>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-[#D9C7AD] bg-[#F8F5EF]/90 p-6 sm:p-8">
              <h3 className="font-editorial text-2xl font-semibold text-[#28231F]">
                Book a Saree Colour-Match Consultation (Demo)
              </h3>
              <p className="mt-1 text-sm text-[#28231F]/65">
                Share your saree shade or bridal date and our Vellore stylists will assist you.
              </p>

              {enquirySent ? (
                <div className="mt-5 flex items-center gap-3 rounded-2xl border border-[#087A55]/30 bg-[#087A55]/10 p-4 text-sm text-[#174A36]">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#087A55]" />
                  <span>
                    Thank you, {enquiryName}. Your demo consultation request has been noted for our
                    Vellore atelier.
                  </span>
                </div>
              ) : (
                <form onSubmit={handleEnquirySubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={enquiryName}
                    onChange={(e) => setEnquiryName(e.target.value)}
                    placeholder="Your Name"
                    aria-label="Your Name"
                    className="rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] px-4 py-3 text-sm text-[#28231F] placeholder:text-[#28231F]/45 focus:border-[#B08D57] focus:outline-none"
                  />
                  <input
                    type="tel"
                    value={enquiryPhone}
                    onChange={(e) => setEnquiryPhone(e.target.value)}
                    placeholder="Phone / WhatsApp Number"
                    aria-label="Phone or WhatsApp Number"
                    className="rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] px-4 py-3 text-sm text-[#28231F] placeholder:text-[#28231F]/45 focus:border-[#B08D57] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={enquiryNote}
                    onChange={(e) => setEnquiryNote(e.target.value)}
                    placeholder="Preferred shade or Design No. (e.g. Design 7356 in Emerald Green)"
                    aria-label="Preferred shade or design note"
                    className="rounded-xl border border-[#D9C7AD] bg-[#F8F5EF] px-4 py-3 text-sm text-[#28231F] placeholder:text-[#28231F]/45 focus:border-[#B08D57] focus:outline-none sm:col-span-2"
                  />
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-full bg-[#722F43] px-6 py-3 text-xs font-medium tracking-[0.18em] uppercase text-[#F8F5EF] transition-colors hover:bg-[#5b2434]"
                    >
                      <span>Request Atelier Callback</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-[#D9C7AD]/70 py-5 text-center text-xs text-[#28231F]/60">
          Diya Boutique, Vellore · Interactive Luxury Frontend Demo · Design 7356 Studio
        </div>
      </footer>
    </div>
  );
}
