import { Link } from "react-router-dom";
import { AppLogo } from "../components/AppLogo";
import { Button, Card } from "../components/ui";

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(17,169,143,0.25),_transparent_35%),linear-gradient(180deg,_#081018,_#02060b)] text-white">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col justify-center px-6 py-20">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div className="space-y-8">
            <AppLogo
              imageClassName="w-72 max-w-full sm:w-80"
              subtitle="Road awareness network for Cairo drivers"
              subtitleClassName="max-w-md text-base text-white/58"
            />
            <div className="space-y-5">
              <h1 className="max-w-3xl text-5xl font-semibold leading-tight md:text-6xl">
                Community-powered road awareness built for Cairo drivers.
              </h1>
              <p className="max-w-2xl text-lg text-white/70">
                See live road incidents, share updates in seconds, and choose safer routes without turning traffic awareness
                into enforcement evasion.
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
              <Link to="/auth">
                <Button className="px-6 py-3 text-base">Enter the live map</Button>
              </Link>
              <a className="rounded-full border border-white/10 px-6 py-3 text-base text-white/80" href="#features">
                Explore features
              </a>
            </div>
          </div>
          <Card className="grid gap-4 bg-white/8 p-6">
            <div className="rounded-[1.5rem] bg-slate-900/70 p-5">
              <p className="text-xs uppercase tracking-[0.3em] text-brand-300">Live feed</p>
              <h2 className="mt-2 text-2xl font-semibold">What drivers can do</h2>
            </div>
            {[
              "Drop live reports for accidents, traffic, hazards, blocked roads, and roadwork.",
              "Watch nearby events update instantly on a Cairo-centered map.",
              "Confirm, deny, and comment on reports to raise confidence.",
              "Request route suggestions tuned for fastest, safest, or balanced trips."
            ].map((item) => (
              <div key={item} className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-white/75">
                {item}
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}
