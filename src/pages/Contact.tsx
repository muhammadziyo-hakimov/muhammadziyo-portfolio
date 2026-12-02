import { useEffect, useRef, useState } from 'react';
import { ArrowDiagonal } from '../components/Icons';
import { contact } from '../content';

const mailto = (subject: string) => `mailto:${contact.email}?subject=${encodeURIComponent(subject)}`;

export function Contact() {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked: open a mail draft instead.
      window.location.href = `mailto:${contact.email}`;
    }
  };

  return (
    <section className="page contact" aria-labelledby="contact-title">
      <div className="contact-group">
        <div className="contact-lead">
          <h1 id="contact-title" data-page-heading tabIndex={-1}>
            {contact.invitation}
          </h1>
          <p>{contact.note}</p>
        </div>
        <div className="contact-ways">
          <div className="contact-drafts">
            {contact.mailDrafts.map((draft, index) => (
              <a key={draft.label} className={index === 0 ? 'pill pill-light' : 'pill pill-line'} href={mailto(draft.subject)}>
                {draft.label} <ArrowDiagonal />
              </a>
            ))}
          </div>
          <div className="contact-mail">
            <a className="contact-email" href={`mailto:${contact.email}`}>
              {contact.email}
            </a>
            <button
              type="button"
              className="copy"
              onClick={copy}
              data-copied={copied || undefined}
              aria-label={copied ? 'Email address copied' : 'Copy email address'}
            >
              <span className="copy-label" aria-hidden="true">
                Copy
              </span>
              <span className="copy-done" aria-hidden="true">
                Copied
              </span>
            </button>
            <span className="visually-hidden" role="status">
              {copied ? 'Email address copied' : ''}
            </span>
          </div>
          <ul className="contact-phones" aria-label="Phone numbers">
            {contact.phones.map((phone) => (
              <li key={phone.href}>
                <a href={phone.href}>{phone.label}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
