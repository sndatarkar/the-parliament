import type { Metadata } from "next"
import Image from "next/image"
import { GraduationCap, Building2, HeartHandshake, PartyPopper, Download, ScanLine, IndianRupee, ShieldCheck } from "lucide-react"
import {
  Section,
  SectionHeading,
  Eyebrow,
  Reveal,
  CtaBand,
  ACCENT_HEX,
} from "@/components/marketing/primitives"

export const metadata: Metadata = {
  title: "Donate — fund a Navodaya student's future",
  description:
    "Support JNV Nagpur students and alumni through NNAWCA — scholarships, campus support and emergency aid. Scan the QR with any UPI app.",
}

const CAUSES = [
  {
    icon: GraduationCap,
    title: "Scholarships",
    body: "Direct support for meritorious students who need a hand to stay in school and reach college.",
    accent: 0 as const,
  },
  {
    icon: Building2,
    title: "Campus support",
    body: "Books, labs, sports gear and facilities for the school that shaped every one of us.",
    accent: 1 as const,
  },
  {
    icon: HeartHandshake,
    title: "Alumni in need",
    body: "A quiet emergency fund for alumni families facing a genuine crisis.",
    accent: 3 as const,
  },
  {
    icon: PartyPopper,
    title: "Events & reunions",
    body: "Keep reunions, meetups and the annual gathering accessible to every batch.",
    accent: 2 as const,
  },
]

const STEPS = [
  {
    icon: ScanLine,
    title: "Scan the QR",
    body: "Use any UPI app. On this phone already? Save the QR and open it from your UPI app's gallery option.",
  },
  {
    icon: ShieldCheck,
    title: "Check the name",
    body: "Your app should show Nagpur Navodaya Alumni Welfare and Charitable Association. If it does not, stop.",
  },
  {
    icon: IndianRupee,
    title: "Pay any amount",
    body: "You decide how much. The committee uses it where it is needed most.",
  },
]

// The text inside public/donate-qr.png is NNAWCA's own bank QR. If the account changes,
// replace the image and this ID together.
const UPI_ID = "9960248733m@pnb"

export default function DonatePage() {
  return (
    <>
      {/* ── Hero (full first viewport) ── */}
      <Section width="6xl" className="pt-32 lg:flex lg:min-h-screen lg:flex-col lg:justify-center lg:pt-24">
        <div className="max-w-3xl">
          <Reveal>
            <Eyebrow accent={1}>Donate</Eyebrow>
          </Reveal>
          <Reveal delay={0.05}>
            <h1 className="mt-5 font-heading text-4xl font-semibold tracking-[-0.035em] text-[#1a1a1a] text-balance sm:text-5xl lg:text-6xl lg:leading-[1.05]">
              Someone once helped you up. Pass it on.
            </h1>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-6 text-lg leading-relaxed text-[#5b5b5b]">
              Every rupee you give goes to a Navodaya student's future, our campus, or an
              alumnus in a hard moment. No overheads skimmed — the committee volunteers its
              time so your gift reaches the ground.
            </p>
          </Reveal>
          <Reveal delay={0.15}>
            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#give"
                className="rounded-[3px] bg-brand px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-brand-600"
              >
                Donate now
              </a>
              <a
                href="#causes"
                className="rounded-[3px] border border-black/10 bg-white px-7 py-3.5 text-sm font-semibold text-[#1a1a1a] transition hover:border-black/20"
              >
                See where it goes
              </a>
            </div>
          </Reveal>
        </div>
      </Section>

      {/* ── Why give (dark band) ── */}
      <Section dark width="6xl" className="text-center">
        <Reveal>
          <p className="mx-auto max-w-3xl font-heading text-2xl font-medium leading-relaxed text-white sm:text-3xl">
            &ldquo;Navodaya took kids from villages and gave them the world. Giving back
            isn&rsquo;t charity — it&rsquo;s keeping that promise alive for the next child.&rdquo;
          </p>
        </Reveal>
      </Section>

      {/* ── Causes ── */}
      <Section id="causes" width="7xl">
        <SectionHeading
          center
          eyebrow="Where it goes"
          title="Four ways your gift works."
          sub="The committee directs every gift to where it is needed most."
        />
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CAUSES.map((c, i) => {
            const Icon = c.icon
            return (
              <Reveal key={c.title} delay={i * 0.07}>
                <div className="h-full rounded-[5px] border border-black/5 bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:shadow-[0_12px_32px_-12px_rgba(26,26,26,0.18)]">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-[5px]"
                    style={{ backgroundColor: `${ACCENT_HEX[c.accent]}1a`, color: ACCENT_HEX[c.accent] }}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 font-heading text-lg font-semibold text-[#1a1a1a]">
                    {c.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#5b5b5b]">{c.body}</p>
                </div>
              </Reveal>
            )
          })}
        </div>
      </Section>

      {/* ── How to donate (steps) ── */}
      <Section id="give" width="6xl" className="bg-[#f4f1ea]">
        <SectionHeading
          eyebrow="How to give"
          accent={3}
          title="Scan, check, pay."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => {
            const Icon = s.icon
            return (
              <Reveal key={s.title} delay={i * 0.08}>
                <div className="group h-full rounded-[5px] bg-white p-7 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_40px_-18px_rgba(26,26,26,0.2)]">
                  <div className="flex items-center justify-between">
                    <div
                      className="flex h-14 w-14 items-center justify-center rounded-[5px] transition group-hover:scale-105"
                      style={{ backgroundColor: `${ACCENT_HEX[i % 4]}1a`, color: ACCENT_HEX[i % 4] }}
                    >
                      <Icon className="h-7 w-7" strokeWidth={1.75} />
                    </div>
                    <span className="font-heading text-3xl font-semibold text-black/[0.06]">{i + 1}</span>
                  </div>
                  <h3 className="mt-5 font-heading text-lg font-semibold text-[#1a1a1a]">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#5b5b5b]">{s.body}</p>
                </div>
              </Reveal>
            )
          })}
        </div>

        <Reveal>
          <div className="mx-auto mt-10 flex max-w-3xl flex-col items-center gap-8 rounded-[5px] border border-black/5 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-8 md:flex-row">
            <Image
              src="/donate-qr.png"
              alt={`UPI QR code to donate to NNAWCA, UPI ID ${UPI_ID}`}
              width={1260}
              height={1640}
              unoptimized
              className="h-auto w-full max-w-[320px] shrink-0"
            />
            <div>
              <h3 className="font-heading text-2xl font-semibold text-[#1a1a1a]">Give with any UPI app</h3>
              <dl className="mt-5 space-y-4">
                <div>
                  <dt className="text-sm text-[#5b5b5b]">Paid to</dt>
                  <dd className="font-heading text-[15px] font-semibold text-[#1a1a1a]">Nagpur Navodaya Alumni Welfare and Charitable Association</dd>
                </div>
                <div>
                  <dt className="text-sm text-[#5b5b5b]">UPI ID</dt>
                  <dd className="select-all font-heading text-[15px] font-semibold text-[#1a1a1a] [overflow-wrap:anywhere]">{UPI_ID}</dd>
                </div>
              </dl>
              <a
                href="/donate-qr.png"
                download="NNAWCA-donate-QR.png"
                className="mt-6 inline-flex items-center gap-2 rounded-[3px] bg-brand-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
              >
                <Download className="h-4 w-4" aria-hidden /> Save the QR
              </a>
            </div>
          </div>
        </Reveal>
      </Section>

      {/* ── CTA ── */}
      <CtaBand
        title="A small gift changes a Navodaya kid's year."
        sub="Scan the QR and give any amount you like."
        primary={{ label: "Donate now", href: "#give" }}
        secondary={{ label: "Talk to us first", href: "/contact" }}
      />
    </>
  )
}
