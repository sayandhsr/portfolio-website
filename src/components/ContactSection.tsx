"use client";

import React, { useState } from "react";
import { ArrowUpRight, Check, Copy, Loader2, Mail } from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";

function sendTrack(event: string, target?: string) {
  try {
    const payload = JSON.stringify({
      event,
      target,
      path: window.location.pathname,
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([payload], { type: "application/json" }));
    } else {
      void fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      });
    }
  } catch {
    // Never disrupt form interaction
  }
}

export function ContactSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [errorText, setErrorText] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(PORTFOLIO.email);
      setCopied(true);
      sendTrack("click", "copy-email");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;

    const trimmedMsg = message.trim();
    const isCodeAttempt = trimmedMsg.startsWith("#");

    // Messages starting with '#' may be submitted without name and email; server decides.
    if (!isCodeAttempt && (!name.trim() || !email.trim() || trimmedMsg.length < 3)) {
      setErrorText("Please enter your name, a valid email, and a message.");
      setStatus("error");
      return;
    }

    setStatus("sending");
    setErrorText("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isCodeAttempt
            ? { message: trimmedMsg }
            : { name: name.trim(), email: email.trim(), message: trimmedMsg, website }
        ),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        admin?: boolean;
        redirect?: string;
        error?: string;
      };

      if (res.ok && data.admin && data.redirect) {
        // Hard navigate so newly issued HTTP-only cookies apply immediately
        window.location.href = data.redirect;
        return;
      }

      if (!res.ok) {
        setErrorText(
          isCodeAttempt
            ? res.status === 429
              ? "Too many attempts. Please try again later."
              : "Could not process request."
            : data.error || PORTFOLIO.contact.errorMessage
        );
        setStatus("error");
        return;
      }

      sendTrack("contact_submit", "contact-form");
      setStatus("success");
      setName("");
      setEmail("");
      setMessage("");
    } catch {
      setErrorText(PORTFOLIO.contact.errorMessage);
      setStatus("error");
    }
  };

  return (
    <section id="contact" className="site-section">
      <div className="site-container">
        <div className="sec-heading-gap stack-xs" data-reveal="up">
          <h2 className="t-h2">{PORTFOLIO.contact.heading}</h2>
          <p className="t-body-lg tone-muted">{PORTFOLIO.contact.lead}</p>
        </div>

        <div className="bento-grid items-stretch">
          {/* Contact Form (7 cols desktop) */}
          <div className="span-12 lg-span-7 card-base card-neutral" data-reveal="up">
            <form onSubmit={(e) => void handleSubmit(e)} className="contact-form" noValidate>
              {/* Hidden honeypot */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="c-website">Leave empty</label>
                <input
                  id="c-website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label htmlFor="c-name" className="form-label">
                    {PORTFOLIO.contact.nameLabel}
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="form-input"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="c-email" className="form-label">
                    {PORTFOLIO.contact.emailLabel}
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="c-message" className="form-label">
                  {PORTFOLIO.contact.messageLabel}
                </label>
                <textarea
                  id="c-message"
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="form-textarea"
                />
              </div>

              {status === "success" ? (
                <p
                  role="status"
                  className="form-alert"
                  style={{ color: "var(--success-text)", backgroundColor: "var(--success-bg)" }}
                >
                  {PORTFOLIO.contact.successMessage}
                </p>
              ) : null}

              {status === "error" ? (
                <p
                  role="alert"
                  className="form-alert"
                  style={{ color: "var(--error-text)", backgroundColor: "var(--error-bg)" }}
                >
                  {errorText || PORTFOLIO.contact.errorMessage}
                </p>
              ) : null}

              <div>
                <button
                  type="submit"
                  disabled={status === "sending"}
                  data-magnetic
                  data-track="contact-submit"
                  className="btn-primary"
                >
                  {status === "sending" ? (
                    <Loader2 className="icon-sm animate-spin" aria-hidden="true" />
                  ) : null}
                  <span>{PORTFOLIO.contact.submitLabel}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Direct Email & Socials (5 cols desktop) */}
          <div className="span-12 lg-span-5 stack-md" data-reveal="up">
            <div className="card-base card-inverse stack-lg">
              <div className="stack-sm">
                <p className="t-small tone-muted">Email</p>
                <a
                  href={PORTFOLIO.emailHref}
                  data-track="social-email"
                  className="t-h3 contact-email-link"
                >
                  {PORTFOLIO.email}
                </a>
              </div>

              <div className="row-wrap">
                <a
                  href={`mailto:${PORTFOLIO.email}?subject=${encodeURIComponent("Hello Sayandh")}`}
                  data-track="direct-mail"
                  className="btn-secondary btn-on-tone"
                >
                  <Mail className="icon-sm" aria-hidden="true" />
                  <span>Direct mail</span>
                </a>
                <a
                  href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(PORTFOLIO.email)}&su=${encodeURIComponent("Hello Sayandh")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track="direct-gmail"
                  className="btn-secondary btn-on-tone"
                >
                  <span>Gmail</span>
                  <ArrowUpRight className="icon-sm" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  data-track="copy-email"
                  className="btn-secondary btn-on-tone"
                >
                  {copied ? (
                    <Check className="icon-sm" aria-hidden="true" />
                  ) : (
                    <Copy className="icon-sm" aria-hidden="true" />
                  )}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>

            <div className="card-base card-soft social-card">
              {PORTFOLIO.contact.socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track={`social-${s.label.toLowerCase()}`}
                  className="social-link"
                >
                  <span>{s.label}</span>
                  <ArrowUpRight className="icon-sm link-icon" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
