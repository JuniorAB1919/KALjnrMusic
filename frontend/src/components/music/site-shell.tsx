import { Link } from "@tanstack/react-router";
import { ArrowUpRight, AudioLines, Menu, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "./brand";
export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <header className="site-header site-container">
        <Logo />
        <nav className="site-nav" aria-label="Main navigation">
          <Link to="/about" className="nav-text">
            About
          </Link>
          <Link to="/help" className="nav-text">
            Help
          </Link>
          <Button asChild variant="ghost" className="desktop-login">
            <Link to="/login">Log in</Link>
          </Button>
          <Button asChild className="signup-nav">
            <Link to="/signup">
              Sign-up preview <ArrowUpRight />
            </Link>
          </Button>
          <Button
            className="md:hidden"
            variant="ghost"
            size="icon"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </nav>
      </header>
      {open && (
        <nav
          id="mobile-navigation"
          className="site-container flex flex-wrap gap-3 border-b border-border py-3 md:hidden"
          aria-label="Mobile navigation"
        >
          <Button asChild variant="ghost">
            <Link to="/about" onClick={() => setOpen(false)}>
              About
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link to="/help" onClick={() => setOpen(false)}>
              Help
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/login" onClick={() => setOpen(false)}>
              Log in
            </Link>
          </Button>
        </nav>
      )}
    </>
  );
}
const legal = [
  ["terms", "Terms"],
  ["privacy", "Privacy"],
  ["cookies", "Cookies"],
  ["community", "Community Guidelines"],
  ["copyright", "Copyright & Takedown"],
  ["contact", "Contact"],
] as const;
export function Footer() {
  return (
    <footer className="site-footer site-container">
      <div className="footer-top">
        <Logo />
        <nav className="footer-links" aria-label="Footer">
          {legal.map(([slug, title]) => (
            <Link key={slug} to="/info/$page" params={{ page: slug }}>
              {title}
            </Link>
          ))}
          <Link to="/components">Design system</Link>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} KALjnr MUSIC. All rights reserved.</span>
        <span className="flex items-center gap-2">
          <AudioLines size={13} className="text-primary" />
          Made for the love of music.
        </span>
      </div>
    </footer>
  );
}
