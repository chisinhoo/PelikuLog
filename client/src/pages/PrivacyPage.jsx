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

export default function PrivacyPage() {
  return (
    <div className="page max-w-3xl">
      <h1 className="heading">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted">Last updated: December 4, 2026</p>

      <p className="mt-6 text-sm leading-7 text-snow/85">
        PelikuLog is a student project: a diary for the films and series you watch. This page explains what we
        save about you, why, and what you can do about it.
      </p>

      <Section title="What we save">
        <p>When you make an account: your username, email, display name and password. Your password is saved
          as a scrambled code (a bcrypt hash), so nobody can read it, not even the admin.</p>
        <p>What you add: your diary logs, ratings, reviews, comments, lists, likes, favorites, follows, bio and
          profile picture.</p>
      </Section>

      <Section title="Signing in with Google">
        <p>If you use "Continue with Google", Google tells us your name, email address and profile picture.
          We never see or save your Google password.</p>
      </Section>

      <Section title="Staying logged in">
        <p>We keep a login token in your browser's storage so you stay logged in. With "Remember me" it lasts
          30 days, otherwise it's removed when you close the browser. We don't use advertising or tracking
          cookies.</p>
      </Section>

      <Section title="Other services we use">
        <p>Film and series details and posters come from TMDB (The Movie Database). Password reset emails are
          sent through EmailJS. The site runs on Vercel and Render, and the database is on TiDB Cloud.</p>
      </Section>

      <Section title="Who can see what">
        <p>Your profile, logs, reviews, public lists, comments and follows can be seen by anyone. Private lists
          are only shown to you and the people you invite. Your email and password are never shown to other
          members.</p>
      </Section>

      <Section title="Your choices">
        <p>You can edit or delete your logs, reviews, comments and lists at any time, and change your profile in
          Edit profile. To delete your whole account and everything in it, email us at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="link">{CONTACT_EMAIL}</a>.</p>
        <p>We don't sell your information or share it with anyone else.</p>
      </Section>

      <p className="mt-10 text-sm text-muted">
        See also our <Link to="/terms" className="link">Terms of Service</Link>.
      </p>
    </div>
  );
}
