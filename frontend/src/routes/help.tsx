import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import { Footer, Header } from "@/components/music/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/music-ui";
export const Route = createFileRoute("/help")({
  head: () =>
    pageHead(
      "Help",
      "Find answers about your KALjnr MUSIC account, email verification and music availability.",
    ),
  component: Page,
});
const questions = [
  [
    "How do I reset my password?",
    "The password reset screen is a design preview. Account recovery is not connected yet.",
  ],
  [
    "Where is my verification email?",
    "The email verification screen is a design preview. No verification emails are sent yet.",
  ],
  [
    "Is my listening activity public?",
    "Listening activity is planned to be private by default. Account and privacy controls are not live yet.",
  ],
  [
    "Can I listen to every full track?",
    "Music is not available in this design preview. We are evaluating external providers; availability and playback options will depend on provider terms and region.",
  ],
  [
    "How old do I need to be?",
    "The planned minimum age is 16, pending legal review. Accounts are not live yet.",
  ],
];
function Page() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const filtered = questions.filter((q) => q.join(" ").toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <Header />
      <main className="site-container info-page">
        <span className="eyebrow">A LITTLE HELP</span>
        <h1>Let’s sort it out.</h1>
        <div className="form-field">
          <label htmlFor="help-search">Search help</label>
          <div className="relative">
            <input
              id="help-search"
              className="field-input pr-12"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Account, passwords, music…"
            />
            <Search className="absolute right-4 top-3.5 text-muted-foreground" size={18} />
          </div>
        </div>
        <div className="mt-8">
          {filtered.length === 0 ? (
            <p>No answers found. Try another word or clear your search.</p>
          ) : (
            filtered.map(([title, answer], i) => (
              <div className="border-b border-border py-3" key={title}>
                <Button
                  variant="ghost"
                  className="w-full justify-between whitespace-normal text-left rounded-md h-auto min-h-12"
                  onClick={() => setOpen(open === i ? null : i)}
                  aria-expanded={open === i}
                >
                  {title}
                  {open === i ? <ChevronUp /> : <ChevronDown />}
                </Button>
                {open === i && <p className="px-5 pt-3">{answer}</p>}
              </div>
            ))
          )}
        </div>
        <p className="mt-8">
          Need to get back into your account?{" "}
          <Link className="inline-link" to="/forgot-password">
            Reset your password
          </Link>
          .
        </p>
        <p>
          Still need a hand?{" "}
          <Link className="inline-link" to="/info/$page" params={{ page: "contact" }}>
            Contact us
          </Link>
          .
        </p>
      </main>
      <Footer />
    </>
  );
}
