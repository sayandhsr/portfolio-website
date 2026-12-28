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
        <div className="mb-10 md:mb-12" data-reveal="up">
          <h2 className="t-h2">{PORTFOLIO.contact.heading}</h2>
          <p className="t-body-lg tone-muted mt-3">{PORTFOLIO.contact.lead}</p>
        </div>

        <div className="bento-grid items-stretch">
          {/* Contact Form (7 cols desktop) */}
          <div className="col-span-1 md:col-span-6 lg:col-span-7 card-base card-neutral" data-reveal="up">
            <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-5" noValidate>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label htmlFor="c-name" className="t-small font-medium">
                    {PORTFOLIO.contact.nameLabel}
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-[56px] rounded-[14px] px-4 bg-[var(--bg)] text-[var(--text)] border-0 text-[1rem]"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="c-email" className="t-small font-medium">
                    {PORTFOLIO.contact.emailLabel}
                  </label>
                  <input
                    id="c-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-[56px] rounded-[14px] px-4 bg-[var(--bg)] text-[var(--text)] border-0 text-[1rem]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="c-message" className="t-small font-medium">
                  {PORTFOLIO.contact.messageLabel}
                </label>
                <textarea
                  id="c-message"
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="min-h-[152px] rounded-[14px] p-4 bg-[var(--bg)] text-[var(--text)] border-0 text-[1rem] resize-y"
                />
              </div>

              {status === "success" ? (
                <p
                  role="status"
                  className="t-small font-medium rounded-[14px] px-4 py-3 m-0"
                  style={{ color: "var(--success-text)", backgroundColor: "var(--success-bg)" }}
                >
                  {PORTFOLIO.contact.successMessage}
                </p>
              ) : null}

              {status === "error" ? (
                <p
                  role="alert"
                  className="t-small font-medium rounded-[14px] px-4 py-3 m-0"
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
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : null}
                  <span>{PORTFOLIO.contact.submitLabel}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Direct Email & Socials (5 cols desktop) */}
          <div className="col-span-1 md:col-span-6 lg:col-span-5 flex flex-col gap-4" data-reveal="up">
            <div className="card-base card-inverse flex flex-col justify-between gap-6">
              <div className="space-y-2">
                <p className="t-small tone-muted">Email</p>
                <a
                  href={PORTFOLIO.emailHref}
                  data-track="social-email"
                  className="t-h3 font-medium break-all text-[var(--on-inverse)]"
                >
                  {PORTFOLIO.email}
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={`mailto:${PORTFOLIO.email}?subject=${encodeURIComponent("Hello Sayandh")}`}
                  data-track="direct-mail"
                  className="btn-secondary btn-on-tone"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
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
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  data-track="copy-email"
                  className="btn-secondary btn-on-tone"
                >
                  {copied ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>

            <div className="card-base card-soft flex-1 flex flex-col justify-center gap-2">
              {PORTFOLIO.contact.socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track={`social-${s.label.toLowerCase()}`}
                  className="flex items-center justify-between min-h-[48px] px-4 rounded-[14px] hover:bg-[var(--card)] transition-colors text-[1rem] font-medium"
                >
                  <span>{s.label}</span>
                  <ArrowUpRight className="h-4 w-4 text-[var(--link)]" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
