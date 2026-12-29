import { Link } from 'react-router-dom';
import { Icon } from '../../../components/ui/Icon';
import { ContactForm } from './ContactForm';

export function ContactPage() {
  return <div className="container-page py-12 sm:py-16">
    <div className="page-reading">
      <h1>Contact us</h1>
      <p className="workspace-description mb-5">Send a question, suggest a feature, or flag a research result that needs a closer look.</p>
      <ContactForm />
      <Link className="see-more-link mt-5" to="/#how-it-works">Read how it works <Icon name="arrow-right-line" /></Link>
    </div>
  </div>;
}
