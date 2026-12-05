import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { Footer, Header } from "@/components/music/site-shell";
import { pageHead } from "@/lib/music-ui";
const pages: Record<
  string,
  { title: string; intro: string; sections: { title: string; text: string }[] }
> = {
  terms: {
    title: "Terms",
    intro: "A shared space starts with a little mutual respect.",
    sections: [
      {
        title: "A note before launch",
        text: "This is a design preview. Account creation, email delivery and music playback are not connected. The final Terms will be published before the service launches.",
      },
      {
        title: "Who can join",
        text: "The planned minimum age is 16, pending legal review. Accounts are not live yet.",
      },
      {
        title: "Music availability",
        text: "KALjnr MUSIC is in development. Music may come from external providers where their terms and your region allow it. Availability will vary by track and region.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    intro: "Your music taste is yours. Your privacy matters.",
    sections: [
      {
        title: "Planned privacy",
        text: "Listening activity is planned to be private by default. Account and privacy controls are not live yet.",
      },
      {
        title: "Before launch",
        text: "This design preview does not create accounts or save your form entries. The full Privacy Policy, including data handling and your rights, will be published before launch.",
      },
    ],
  },
  cookies: {
    title: "Cookies",
    intro: "A clear view of what’s stored.",
    sections: [
      {
        title: "This preview",
        text: "This interface does not set advertising cookies or store your account form entries. A complete cookie policy will be available before the service launches.",
      },
    ],
  },
  community: {
    title: "Community Guidelines",
    intro: "Good music. Good company. A space for everyone.",
    sections: [
      {
        title: "Be kind",
        text: "Respect different tastes and perspectives. Harassment, hate and threats have no place here.",
      },
      {
        title: "Respect creators",
        text: "Share only what you have the right to share. Never upload or distribute music without permission.",
      },
      {
        title: "Keep people safe",
        text: "Do not share someone else’s private information. Reporting and moderation tools will be available when the community opens.",
      },
    ],
  },
  copyright: {
    title: "Copyright & Takedown",
    intro: "Creators deserve respect—and a clear way to be heard.",
    sections: [
      {
        title: "Respect for rights",
        text: "KALjnr MUSIC is in development and does not accept music uploads. Provider rights and a takedown process must be confirmed before launch.",
      },
      {
        title: "Before launch",
        text: "A verified copyright contact and formal takedown process will be published before the service launches. This preview contains only original geometric artwork.",
      },
    ],
  },
  contact: {
    title: "Contact",
    intro: "We’re glad you’re here.",
    sections: [
      {
        title: "Looking for an answer?",
        text: "Visit Help for answers about accounts, passwords, privacy and music availability.",
      },
      {
        title: "Before launch",
        text: "A contact address will be available when KALjnr MUSIC launches. This is a design preview, so messages are not being collected yet.",
      },
    ],
  },
};
export const Route = createFileRoute("/info/$page")({
  beforeLoad: ({ params }) => {
    if (!pages[params.page]) throw notFound();
  },
  head: ({ params }) =>
    pageHead(
      pages[params.page]?.title ?? "Page unavailable",
      pages[params.page]?.intro ?? "This KALjnr MUSIC page is unavailable.",
    ),
  component: Page,
});
function Page() {
  const { page: slug } = Route.useParams();
  const page = pages[slug];
  if (!page) return null;
  return (
    <>
      <Header />
      <main className="site-container info-page">
        <span className="eyebrow">KALjnr MUSIC</span>
        <h1>{page.title}</h1>
        <p>{page.intro}</p>
        {page.sections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            <p>{section.text}</p>
          </section>
        ))}
        <Link to="/help" className="inline-link inline-flex items-center min-h-11 mt-4">
          Visit Help →
        </Link>
      </main>
      <Footer />
    </>
  );
}
