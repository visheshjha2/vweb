import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollReveal from "@/components/ScrollReveal";
import { PRIVACY_CONFIG } from "@/lib/privacyConfig";

const officialRulesUrl = "https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf";

const PrivacyPolicy = () => (
  <main className="min-h-screen overflow-x-hidden bg-background sunlight-effect">
    <Navbar />
    <section className="pt-28 pb-16 sm:pt-36 sm:pb-20">
      <div className="container mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <p className="text-sm font-medium uppercase text-primary">VWEB</p>
          <h1 className="mt-3 font-display text-3xl font-bold text-foreground sm:text-5xl">Privacy Policy</h1>
          <p className="mt-5 max-w-3xl leading-relaxed text-muted-foreground">
            This page explains the personal information VWEB collects, why it is used, how long it is kept, and how you can exercise your rights.
          </p>
        </ScrollReveal>

        <div className="mt-12 space-y-10">
          <section>
            <h2 className="font-display text-xl font-semibold text-foreground">Information we collect and why</h2>
            <ul className="mt-4 list-disc space-y-3 pl-5 text-muted-foreground">
              <li><span className="font-medium text-foreground">Contact form:</span> your name, email address, and message, used to reply to your inquiry and manage related service follow-up.</li>
              <li><span className="font-medium text-foreground">Privacy or grievance request:</span> your name, email address, request type, and details you provide, used to identify and respond to your request.</li>
              <li><span className="font-medium text-foreground">Admin sign-in:</span> the administrator's email and password are processed by the sign-in service to authenticate access. VWEB does not display or include the password in consent records.</li>
              <li><span className="font-medium text-foreground">Consent record:</span> the consent purpose, choice, notice version, time, and a keyed hash of a temporary browser-session identifier. The record does not contain your name, email, or raw IP address.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-foreground">How information is used and shared</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Contact form messages are sent to Formspree for email delivery and stored in VWEB's Cloud database for administrator follow-up. Privacy and grievance requests are stored in that database for review by the administrator. The site does not currently run optional visitor analytics or advertising pixels; built-in visitor analytics and click tracking are disabled.
            </p>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Public form submissions are limited to five combined contact and privacy requests per 15-minute period for a network identifier. The server reads the request IP briefly and uses a keyed, time-bucketed one-way hash for this limit. It does not store raw IP addresses. Old hashed rate-limit entries are removed during a later rate-limit check.
            </p>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              GitHub and Devpost are ordinary links. Their pages receive information only if you choose to open them; they are not embedded tracking pixels.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-foreground">Cookies and browser storage</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.
            </p>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Your consent choice is saved in browser storage, not a tracking cookie. A rejection is saved for 6 months and an acceptance for 12 months. A temporary random identifier is kept in session storage while the tab is open; it is converted to a keyed hash before it is written to the consent log.
            </p>
            <button
              type="button"
              className="mt-3 text-sm font-medium text-primary underline underline-offset-4"
              onClick={() => window.dispatchEvent(new Event(PRIVACY_CONFIG.preferencesEvent))}
            >
              Open Cookie Preferences
            </button>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-foreground">Retention</h2>
            <ul className="mt-4 list-disc space-y-3 pl-5 text-muted-foreground">
              <li>{PRIVACY_CONFIG.contactRetention}</li>
              <li>{PRIVACY_CONFIG.rightsRetention}</li>
              <li>{PRIVACY_CONFIG.consentRetention}</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-foreground">Your rights and grievances</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              You may request access to your stored information, correction, erasure, withdrawal of consent, or nominate a representative. You may also raise a grievance. Use the <Link to="/privacy-rights" className="text-primary underline underline-offset-4">Privacy Rights page</Link> or email the Grievance Officer at <a className="text-primary underline underline-offset-4" href={`mailto:${PRIVACY_CONFIG.grievanceEmail}`}>{PRIVACY_CONFIG.grievanceEmail}</a>.
            </p>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              We aim to acknowledge requests {PRIVACY_CONFIG.acknowledgmentTarget} and resolve them {PRIVACY_CONFIG.resolutionTarget}. Our grievance redressal response period will not exceed {PRIVACY_CONFIG.statutoryOuterLimit}, as set out in Rule 14(3) of the DPDP Rules, 2025. If you remain unsatisfied, you may approach the Data Protection Board of India as provided by applicable law. See the <a href={officialRulesUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">official Rules</a>.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-foreground">Updates</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              If our collection or use changes, this policy and the consent choices will be updated before new optional tracking is enabled. Please revisit this page for the current details.
            </p>
          </section>
        </div>
      </div>
    </section>
    <Footer />
  </main>
);

export default PrivacyPolicy;