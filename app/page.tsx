import Link from "next/link";
import { Button } from "@/components/button";
import { Frame } from "@/components/frame";
import { ProductCanvas } from "@/components/product-canvas";
import { SiteHeader } from "@/components/site-header";
import { CURRENCIES } from "@/lib/currencies";

export default function HomePage() {
  return (
    <>
      <Frame />
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <section className="site hero hero-enter">
          <h1 className="display hero-title">
            Inka: get paid
            <span className="hero-fade">without the awkward chasing.</span>
          </h1>
          <p className="lede" style={{ marginTop: 24 }}>
            Type a sentence. Inka drafts the invoice, keeps the reminder on your desk, and leaves the
            sending to you.
          </p>
          <div className="action-row" style={{ marginTop: 32 }}>
            <Button href="/login" size="xl">
              Get started
            </Button>
            <Button href="/#desk" variant="secondary" size="xl">
              See the desk
            </Button>
          </div>
          <div style={{ marginTop: 48 }}>
            <p className="mono">Amounts in</p>
            <ul className="currency-row" style={{ marginTop: 12 }}>
              {CURRENCIES.map((currency) => (
                <li key={currency} className="mono">
                  {currency}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="section-rule" />

        <section id="desk" className="site" style={{ paddingBlock: 96 }}>
          <div className="split">
            <h2 className="display two-tone">
              Plain language in. <span>A draft you can still edit.</span>
            </h2>
            <p className="lede">
              The desk reads the client, the amount, and the due date. You approve the draft. The
              public page is the document, not a chat.
            </p>
          </div>
          <div style={{ marginTop: 40 }}>
            <ProductCanvas />
          </div>
        </section>

        <section id="reminders" className="site" style={{ paddingBottom: 64 }}>
          <div className="split">
            <h2 className="display two-tone">
              Three jobs. <span>Draft, remind, and record.</span>
            </h2>
            <p className="lede">Each one stays on your side of the conversation.</p>
          </div>
          <div className="feature-row" style={{ marginTop: 48 }}>
            <article>
              <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true">
                <path d="M3 4.5h10M3 8h7M3 11.5h4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <h3>Draft from a sentence</h3>
              <p>You type what you would say out loud. Inka pulls out the client, the work, and the amount.</p>
            </article>
            <article>
              <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true">
                <circle cx="8" cy="8" r="5.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8 5.5V8l2 1.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <h3>Keep the reminder here</h3>
              <p>A note is ready three days before the due date, on the day, and three days after. You copy it.</p>
            </article>
            <article>
              <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true">
                <rect x="2.5" y="3.5" width="11" height="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M2.5 6.5h11" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              <h3>Record what was paid</h3>
              <p>When someone pays half, you say so. The balance updates. Nothing is marked paid on its own.</p>
            </article>
          </div>
        </section>

        <div className="hatch" />

        <section id="invoice" className="site" style={{ paddingBlock: 64 }}>
          <div className="split">
            <h2 className="display two-tone">
              The work, up close. <span>Each piece stays on the desk.</span>
            </h2>
            <p className="lede">No message leaves Inka. The invoice page is what your client opens.</p>
          </div>
          <div className="bento" style={{ marginTop: 40 }}>
            <article>
              <h3>The line, in fields</h3>
              <p>Client, work, amount, and due date. You can change any of them before you approve.</p>
              <dl className="tool-fields">
                <dt>Client</dt>
                <dd>Tunde</dd>
                <dt>Work</dt>
                <dd>Logo design</dd>
                <dt>Amount</dt>
                <dd className="numeric">500.00 USD</dd>
              </dl>
            </article>
            <article>
              <h3>A note you can copy</h3>
              <p>Gentle, firm, or final. The words are yours to send. Inka does not have a send button.</p>
              <p className="mono" style={{ marginTop: 16 }}>
                Gentle · Firm · Final
              </p>
            </article>
            <article>
              <h3>Who to chase</h3>
              <p>Overdue is calculated from the due date. It is not a status you have to remember to set.</p>
              <p style={{ marginTop: 16 }}>
                <span className="badge badge-danger">Overdue</span>{" "}
                <span className="numeric">Example of the mark</span>
              </p>
            </article>
            <article>
              <h3>The page they open</h3>
              <p>A paper invoice on the dark desk. The specimen shows the layout without asking anyone to pay.</p>
              <p style={{ marginTop: 16 }}>
                <Link href="/i/specimen">Open the specimen invoice</Link>
              </p>
            </article>
          </div>
        </section>

        <div className="hatch" />

        <section className="site closing" style={{ paddingBlock: 64 }}>
          <div className="split">
            <h2 className="display two-tone">
              Inka does not chase for you. <span>You copy the note and send it yourself.</span>
            </h2>
            <div>
              <p>It does not email your client.</p>
              <p>It does not mark an invoice paid unless you record the payment.</p>
              <p>It does not invent a balance across mixed currencies.</p>
            </div>
          </div>
        </section>

        <section className="site" style={{ paddingBottom: 96 }}>
          <h2 className="display two-tone">
            Write the next invoice. <span>The reminder waits here.</span>
          </h2>
          <div className="action-row" style={{ marginTop: 32 }}>
            <Button href="/login" size="xl">
              Get started
            </Button>
            <Button href="/#reminders" variant="secondary" size="xl">
              Read how reminders work
            </Button>
          </div>
        </section>

        <footer className="site footer">
          <div>
            <p className="wordmark">Inka</p>
            <p className="lede" style={{ marginTop: 12 }}>
              Invoicing for freelancers who would rather write a sentence than fill a form.
            </p>
          </div>
          <div className="footer-col">
            <strong>Product</strong>
            <Link href="/#desk">Desk</Link>
            <Link href="/#reminders">Reminders</Link>
            <Link href="/i/specimen">Specimen invoice</Link>
          </div>
          <div className="footer-col">
            <strong>Desk</strong>
            <Link href="/login">Log in</Link>
            <Link href="/login">Get started</Link>
          </div>
          <div className="footer-col">
            <strong>Boundaries</strong>
            <span>No email</span>
            <span>You copy the note</span>
            <span>You record the payment</span>
          </div>
          <div className="footer-bar" style={{ gridColumn: "1 / -1" }}>
            <span>© 2026 Inka</span>
            <span>Reminders stay in the app</span>
          </div>
        </footer>
      </main>
    </>
  );
}
