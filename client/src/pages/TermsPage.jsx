import { Link } from "react-router-dom";
import { CONTACT_EMAIL } from "../utils/site";

// One section of the page: a heading and its text
function Section({ title, children }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      <div className="mt-2 space-y-3 text-sm leading-7 text-snow/85">{children}</div>
    </section>
  );
}

export default function TermsPage() {
  return (
    <div className="page max-w-3xl">
      <h1 className="heading">Terms of Service</h1>
      <p className="mt-2 text-sm text-muted">Last updated: December 4, 2026</p>

      <p className="mt-6 text-sm leading-7 text-snow/85">
        PelikuLog is a student project made for a web development class. By making an account or using the
        site, you agree to these terms.
      </p>

      <Section title="Your account">
        <p>Keep your password to yourself. You're responsible for what's posted from your account. One account
          per person, please.</p>
      </Section>

      <Section title="What you post">
        <p>Your reviews, comments and lists are yours, but by posting them you let PelikuLog show them on the
          site. Be kind and keep it about the films and series:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>No hate, harassment, threats or bullying.</li>
          <li>No spam, ads or links to unsafe sites.</li>
          <li>Tick "Contains spoilers" when your review gives something away.</li>
          <li>Don't post things that aren't yours to share.</li>
        </ul>
      </Section>

      <Section title="Reports and moderation">
        <p>Anyone can report a review or a list comment. The admin can remove content that breaks these rules
          and can suspend or delete accounts that keep breaking them.</p>
      </Section>

      <Section title="Film and series data">
        <p>Film and series details and posters come from TMDB. This product uses the TMDB API but is not
          endorsed or certified by TMDB.</p>
      </Section>

      <Section title="No guarantees">
        <p>PelikuLog is a free student project, so it may sometimes be slow, change or go offline. We do our
          best to keep your data safe, but we can't promise the site will always be available.</p>
      </Section>

      <Section title="Questions">
        <p>Email us at <a href={`mailto:${CONTACT_EMAIL}`} className="link">{CONTACT_EMAIL}</a>.</p>
      </Section>

      <p className="mt-10 text-sm text-muted">
        See also our <Link to="/privacy" className="link">Privacy Policy</Link>.
      </p>
    </div>
  );
}
