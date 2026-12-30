import { Link } from 'react-router-dom';

import { Icon } from '../../../components/ui/Icon';
import { ContactForm } from './ContactForm';
import '../contact.css';

export function ContactSection({ standalone = false }: { standalone?: boolean }) {
  const Heading = standalone ? 'h1' : 'h2';

  return <section id="contact" className="contact-section" aria-labelledby="contact-heading">
    <div className="container-page">
      <div className="contact-panel">
        <div className="contact-intro" data-landing-reveal>
          <div>
            <p className="contact-kicker">Contact us</p>
            <Heading id="contact-heading">We’re one message away.</Heading>
            <p>Ask a question, suggest an improvement, or report an academic source that needs review.</p>
          </div>
          <Link className="contact-guide" to={standalone ? '/#how-it-works' : '/how-it-works'}>
            Read how it works <Icon name="arrow-up-line" />
          </Link>
        </div>
        <div className="contact-form-panel" data-landing-reveal>
          <ContactForm idPrefix={standalone ? 'contact' : 'home-contact'} />
        </div>
      </div>
    </div>
  </section>;
}
