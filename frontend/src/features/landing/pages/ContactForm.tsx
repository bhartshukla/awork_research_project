import { useRef, useState, type FormEvent } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { requestJson } from '../../research/api/literatureApi';

export function ContactForm({ idPrefix = 'contact' }: { idPrefix?: string }) {
  const [state, setState] = useState<{ status: 'idle' | 'sending' | 'success' | 'error'; message: string }>({
    status: 'idle', message: '',
  });
  const sending = useRef(false);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setState({ status: 'sending', message: '' });
    try {
      const { body } = await requestJson('/api/v1/contact', { method: 'POST', body: values, timeoutMs: 10_000 });
      if (!body || typeof body !== 'object' || !('status' in body) || body.status !== 'received'
        || !('receipt' in body) || typeof body.receipt !== 'string' || !body.receipt.trim()) {
        throw new Error('AWORK.RE could not confirm receipt. Your message is still in the form.');
      }
      form.reset();
      setState({ status: 'success', message: 'Your message was received.' });
    } catch (failure) {
      setState({
        status: 'error',
        message: failure instanceof Error ? failure.message : 'The message could not be sent. Try again.',
      });
    } finally {
      sending.current = false;
    }
  }

  return <form className="contact-form" onSubmit={send}>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="field-label" htmlFor={`${idPrefix}-name`}>Name
        <input className="field-input mt-1" id={`${idPrefix}-name`} name="name" autoComplete="name" placeholder="Your name" required minLength={2} maxLength={100} />
      </label>
      <label className="field-label" htmlFor={`${idPrefix}-email`}>Email
        <input className="field-input mt-1" id={`${idPrefix}-email`} name="email" type="email" autoComplete="email" placeholder="Your email address" required maxLength={254} />
      </label>
    </div>
    <label className="field-label" htmlFor={`${idPrefix}-message`}>Message
      <textarea className="field-input mt-1" id={`${idPrefix}-message`} name="message" placeholder="Tell us what we can help with" required minLength={10} maxLength={2500} rows={4} />
    </label>
    <div hidden aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    <div className="flex flex-wrap items-center gap-3">
      <button type="submit" className="btn-primary gap-2" aria-busy={state.status === 'sending'} disabled={state.status === 'sending'}>
        <Icon name={state.status === 'sending' ? 'loader-4-line' : state.status === 'error' ? 'refresh-line' : 'mail-line'} />
        {state.status === 'sending' ? 'Sending…' : state.status === 'error' ? 'Retry sending' : 'Send message'}
      </button>
      {state.message && <p className={`text-sm ${state.status === 'error' ? 'text-danger' : 'text-success'}`}
        role={state.status === 'error' ? 'alert' : 'status'}>{state.message}</p>}
    </div>
  </form>;
}
