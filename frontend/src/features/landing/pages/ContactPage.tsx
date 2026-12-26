import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Send, ShieldAlert } from 'lucide-react';
import { usePageMeta } from '../../../hooks/usePageMeta';
import {
  extractApiError,
  submitContactMessage,
} from '../../../services/api';
import { LandingNavbar } from '../components/LandingNavbar';
import { LandingFooter } from '../components/LandingFooter';
import '../landing.css';

interface ContactForm {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const EMPTY_FORM: ContactForm = { name: '', email: '', subject: '', message: '' };

export function ContactPage() {
  usePageMeta({
    title: 'Contact AWORK.RE',
    description:
      'Contact the AWORK.RE team with questions about research intelligence, evidence handling, accessibility or deployment.',
    path: '/contact',
  });

  const [form, setForm] = useState<ContactForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof ContactForm, string>>>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [successId, setSuccessId] = useState('');

  const update = (field: keyof ContactForm) => (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm((previous) => ({ ...previous, [field]: event.target.value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    if (status === 'success') setStatus('idle');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'submitting') return;

    const nextErrors: Partial<Record<keyof ContactForm, string>> = {};
    if (form.name.trim().length < 2) nextErrors.name = 'Enter your name (at least 2 characters).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (form.subject.trim().length < 3) nextErrors.subject = 'Enter a subject (at least 3 characters).';
    if (form.message.trim().length < 10) {
      nextErrors.message = 'Enter a message (at least 10 characters).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setStatus('error');
      setErrorMessage('Please correct the highlighted fields and try again.');
      return;
    }

    setStatus('submitting');
    setErrorMessage('');
    try {
      const response = await submitContactMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setSuccessId(response.id);
      setForm(EMPTY_FORM);
      setStatus('success');
    } catch (error) {
      setErrorMessage(
        extractApiError(error, 'Your message could not be sent. Please try again or contact the site administrator.')
      );
      setStatus('error');
    }
  };

  return (
    <div className="landing-page min-h-screen bg-[#F5F2E9] text-[#17251f]">
      <a href="#main-content" className="landing-skip-link">
        Skip to main content
      </a>
      <LandingNavbar />

      <main id="main-content" tabIndex={-1} className="scroll-mt-[68px] outline-none">
        <section className="border-b border-[#d8d0bd] bg-[#F5F2E9]">
          <div className="mx-auto w-full max-w-[1100px] px-5 pb-12 pt-14 sm:px-8 sm:pb-16 sm:pt-20">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1f5c4b]">
              Contact
            </p>
            <h1 className="mt-4 max-w-4xl text-balance text-[clamp(2rem,4.6vw,3.4rem)] font-semibold leading-[1.08] tracking-[-0.04em]">
              Questions, feedback or a deployment enquiry?
            </h1>
            <p className="mt-5 max-w-3xl text-pretty text-[16px] leading-[1.75] text-[#4b574e]">
              Send a message about AWORK.RE, a research workflow, evidence handling or an
              institutional deployment. Include enough context for a useful reply.
            </p>
          </div>
        </section>

        <article className="mx-auto w-full max-w-[1100px] px-5 py-12 sm:px-8 sm:py-16">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.8fr)] lg:gap-14">
            <section>
              <h2 className="text-[22px] font-semibold tracking-[-0.02em] sm:text-[26px]">
                Send a message
              </h2>

              {status === 'success' && (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-3 rounded-xl border border-[#b9d2c4] bg-[#eaf2ec] p-4 text-[14px] leading-relaxed text-[#173d2e]"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Your message has been received.</p>
                    <p className="mt-1">
                      Reference{' '}
                      <span className="font-mono text-[12px]">{successId}</span>. We will use the
                      details you provided to respond.
                    </p>
                  </div>
                </div>
              )}

              {status === 'error' && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-3 rounded-xl border border-[#e2b9b0] bg-[#fbf0ed] p-4 text-[14px] leading-relaxed text-[#6d2b20]"
                >
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <p>{errorMessage}</p>
                </div>
              )}

              <form className="mt-6 space-y-5" onSubmit={handleSubmit} noValidate>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="mb-1.5 block text-[13px] font-semibold text-[#29352c]"
                    >
                      Name
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      value={form.name}
                      onChange={update('name')}
                      required
                      minLength={2}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'contact-name-error' : undefined}
                      className="min-h-11 w-full rounded-lg border border-[#cbbdab] bg-white px-3 text-[14px] text-[#17251f] outline-none focus:border-[#1f5c4b] focus:ring-2 focus:ring-[#1f5c4b]/20"
                    />
                    {errors.name && (
                      <p id="contact-name-error" className="mt-1.5 text-[12px] text-[#8a3b2d]">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="mb-1.5 block text-[13px] font-semibold text-[#29352c]"
                    >
                      Email
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={update('email')}
                      required
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'contact-email-error' : undefined}
                      className="min-h-11 w-full rounded-lg border border-[#cbbdab] bg-white px-3 text-[14px] text-[#17251f] outline-none focus:border-[#1f5c4b] focus:ring-2 focus:ring-[#1f5c4b]/20"
                    />
                    {errors.email && (
                      <p id="contact-email-error" className="mt-1.5 text-[12px] text-[#8a3b2d]">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="mb-1.5 block text-[13px] font-semibold text-[#29352c]"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    name="subject"
                    type="text"
                    value={form.subject}
                    onChange={update('subject')}
                    required
                    minLength={3}
                    aria-invalid={Boolean(errors.subject)}
                    aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
                    className="min-h-11 w-full rounded-lg border border-[#cbbdab] bg-white px-3 text-[14px] text-[#17251f] outline-none focus:border-[#1f5c4b] focus:ring-2 focus:ring-[#1f5c4b]/20"
                  />
                  {errors.subject && (
                    <p id="contact-subject-error" className="mt-1.5 text-[12px] text-[#8a3b2d]">
                      {errors.subject}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="mb-1.5 block text-[13px] font-semibold text-[#29352c]"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={6}
                    value={form.message}
                    onChange={update('message')}
                    required
                    minLength={10}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={
                      errors.message ? 'contact-message-error' : 'contact-message-help'
                    }
                    className="w-full rounded-lg border border-[#cbbdab] bg-white px-3 py-3 text-[14px] leading-relaxed text-[#17251f] outline-none focus:border-[#1f5c4b] focus:ring-2 focus:ring-[#1f5c4b]/20"
                  />
                  <div className="mt-1.5 flex items-start justify-between gap-4">
                    <p id="contact-message-help" className="text-[12px] text-[#5b665b]">
                      Please do not include sensitive credentials or unpublished data you are not
                      able to share.
                    </p>
                    {errors.message && (
                      <p id="contact-message-error" className="shrink-0 text-[12px] text-[#8a3b2d]">
                        {errors.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 border-t border-[#d8d0bd] pt-5">
                  <button
                    type="submit"
                    disabled={status === 'submitting'}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#17251f] px-4 text-sm font-semibold text-[#F5F2E9] transition-colors hover:bg-[#244038] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    {status === 'submitting' ? 'Sending...' : 'Send message'}
                  </button>
                  <p className="text-[12px] text-[#5b665b]">
                    Messages are stored so the team can respond and follow up.
                  </p>
                </div>
              </form>
            </section>

            <aside className="space-y-5">
              <div className="rounded-xl border border-[#d3c9b3] bg-white p-5">
                <h2 className="text-[18px] font-semibold">Other ways to reach the documentation</h2>
                <ul className="mt-3 space-y-2.5 text-[14px] leading-relaxed text-[#3f4b42]">
                  <li>
                    <Link className="font-semibold text-[#1f5c4b] hover:underline" to="/about">
                      About AWORK.RE
                    </Link>
                  </li>
                  <li>
                    <Link className="font-semibold text-[#1f5c4b] hover:underline" to="/how-it-works">
                      How it works
                    </Link>
                  </li>
                  <li>
                    <Link className="font-semibold text-[#1f5c4b] hover:underline" to="/research-limitations">
                      Research limitations
                    </Link>
                  </li>
                  <li>
                    <Link className="font-semibold text-[#1f5c4b] hover:underline" to="/privacy">
                      Privacy information
                    </Link>
                  </li>
                  <li>
                    <Link className="font-semibold text-[#1f5c4b] hover:underline" to="/terms">
                      Terms of use
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-[#d3c9b3] bg-white p-5">
                <h2 className="text-[18px] font-semibold">Before you send</h2>
                <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-[#4b574e]">
                  <li>Use a specific topic, dataset or workflow context where relevant.</li>
                  <li>Do not send passwords, API keys or other credentials.</li>
                  <li>
                    Include the browser or environment only if it is relevant to a technical issue.
                  </li>
                  <li>
                    For research-content questions, explain what you were trying to verify so the
                    reply can be useful.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-[#d3c9b3] bg-white p-5">
                <h2 className="text-[18px] font-semibold">Privacy and data</h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#4b574e]">
                  Contact submissions are handled separately from research analyses. Review the{' '}
                  <Link className="font-semibold text-[#1f5c4b] hover:underline" to="/privacy">
                    privacy information
                  </Link>{' '}
                  for details on how the site handles data.
                </p>
              </div>
            </aside>
          </div>

          <div className="mt-12 flex flex-col gap-4 rounded-2xl bg-[#17251f] p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <h2 className="text-xl font-semibold">Ready to explore the literature?</h2>
              <p className="mt-1 text-[14px] text-[#d7e0d8]">
                Start with a topic and inspect the retrieved evidence before drawing conclusions.
              </p>
            </div>
            <Link
              to="/discover"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#F5F2E9] px-4 text-sm font-semibold text-[#17251f] transition-colors hover:bg-[#e9e2d2]"
            >
              Open Discover Research
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </article>
      </main>

      <LandingFooter />
    </div>
  );
}