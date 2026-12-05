import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Check, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, Field, Strength } from "@/components/music/auth";
import { Logo } from "@/components/music/brand";
import { Footer, Header } from "@/components/music/site-shell";
import { pageHead } from "@/lib/music-ui";
export const Route = createFileRoute("/components")({
  beforeLoad: () => {
    if (import.meta.env.MODE === "production") throw notFound();
  },
  head: () =>
    pageHead("Design system", "The KALjnr MUSIC design system and account screen states."),
  component: Page,
});
const screens = [
  { title: "Sign up", path: "/signup", states: ["default", "empty", "error", "loading"] },
  { title: "Log in", path: "/login", states: ["default", "empty", "error", "locked", "loading"] },
  {
    title: "Forgot password",
    path: "/forgot-password",
    states: ["default", "empty", "error", "loading", "success"],
  },
  {
    title: "Reset password",
    path: "/reset-password",
    states: ["default", "empty", "error", "loading", "success", "expired"],
  },
  {
    title: "Email verification",
    path: "/verify-email",
    states: ["default", "empty", "error", "loading", "success", "expired"],
  },
] as const;
function Page() {
  const [password, setPassword] = useState("");
  const [checked, setChecked] = useState(false);
  return (
    <>
      <Header />
      <main className="site-container sheet-page">
        <span className="eyebrow">KALjnr MUSIC / DESIGN SYSTEM</span>
        <h1>One sound. Every screen.</h1>
        <p className="text-muted-foreground mb-10 leading-7">
          Design preview · Account actions do not create accounts or send emails.
        </p>
        <section className="sheet-section">
          <h2>Account screens & states</h2>
          <div className="space-y-7">
            {screens.map((screen) => (
              <div key={screen.title}>
                <h3 className="text-lg mb-3">{screen.title}</h3>
                <div className="state-links">
                  {screen.states.map((state) => (
                    <Button
                      asChild
                      variant={state === "default" ? "default" : "outline"}
                      key={state}
                      size="sm"
                    >
                      <Link to={screen.path} search={{ state, email: "alex@example.com" }}>
                        {state === "default" ? "Open screen" : state} <ArrowRight />
                      </Link>
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="sheet-section">
          <h2>Color & identity</h2>
          <div className="sheet-grid">
            <div>
              <div className="sheet-swatch bg-background" />
              <p>Background</p>
              <small>#0B1020</small>
            </div>
            <div>
              <div className="sheet-swatch bg-card" />
              <p>Raised surface</p>
              <small>#121A2E</small>
            </div>
            <div>
              <div className="sheet-swatch bg-primary" />
              <p>Primary cyan</p>
              <small>#22D3EE</small>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-12 mt-8">
            <Logo />
            <Logo iconOnly />
            <div className="font-display text-2xl">
              KALjnr <span className="text-muted-foreground font-normal text-sm">MUSIC</span>
            </div>
          </div>
        </section>
        <section className="sheet-section">
          <h2>Buttons</h2>
          <div className="flex flex-wrap gap-4">
            <Button>
              Primary <ArrowRight />
            </Button>
            <Button variant="outline">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button disabled>Disabled</Button>
            <Button disabled>
              <Loader2 className="animate-spin" />
              Loading
            </Button>
            <Button size="icon" aria-label="Confirmed" title="Confirmed">
              <Check />
            </Button>
          </div>
        </section>
        <section className="sheet-section">
          <h2>Text inputs</h2>
          <div className="sheet-grid">
            {(["default", "focus", "error", "success"] as const).map((state) => (
              <div className="form-field" key={state}>
                <label htmlFor={`sheet-${state}`}>
                  {state.charAt(0).toUpperCase() + state.slice(1)}
                </label>
                <input
                  id={`sheet-${state}`}
                  className="field-input"
                  data-state={state}
                  defaultValue={state === "default" ? "" : "alex@example.com"}
                  placeholder="you@example.com"
                />
                {state === "error" && (
                  <span className="field-error">Enter a valid email address.</span>
                )}
                {state === "success" && (
                  <span className="text-primary text-xs flex items-center gap-1">
                    <Check size={12} />
                    Email looks good
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
        <section className="sheet-section">
          <h2>Password & checkbox</h2>
          <div className="sheet-grid">
            <div>
              <Field
                id="sheet-password"
                label="Password"
                value={password}
                onChange={setPassword}
                password
              />
              <Strength password={password} />
            </div>
            <div>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => setChecked(e.target.checked)}
                />
                <span>I am 16 or older</span>
              </label>
              <p className="privacy-note justify-start">
                <ShieldCheck size={14} />
                Planned: private by default
              </p>
            </div>
          </div>
        </section>
        <section className="sheet-section">
          <h2>Alerts</h2>
          <div className="sheet-grid">
            <Alert>Check your inbox for your verification email.</Alert>
            <Alert kind="success">Your email is verified. You’re all set.</Alert>
            <Alert kind="error">Incorrect email or password. Please try again.</Alert>
          </div>
        </section>
        <section className="sheet-section">
          <h2>Typography & spacing</h2>
          <div className="sheet-grid">
            <div>
              <h3 className="text-3xl mb-3">Outfit / Headings</h3>
              <p className="text-muted-foreground">Inter / Body text</p>
            </div>
            <div>
              <p className="text-muted-foreground leading-8">
                Type: 10 · 12 · 14 · 16 · 24 · 32 · 48 · 64
                <br />
                Spacing: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64
              </p>
            </div>
            <div>
              <p className="text-muted-foreground leading-8">
                Cards: 14–16px corners
                <br />
                Buttons: pill shape
                <br />
                Controls: 44px minimum
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
