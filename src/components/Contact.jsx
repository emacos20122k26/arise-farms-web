import { useState } from 'react';
import { apiRequest } from '../api';
import './Contact.css';

function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  const [contactStatus, setContactStatus] = useState({ message: '', error: false });
  const [isContactSubmitting, setIsContactSubmitting] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState({ message: '', error: false });
  const [isNewsletterSubmitting, setIsNewsletterSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsContactSubmitting(true);
    setContactStatus({ message: '', error: false });
    try {
      const result = await apiRequest('/api/contact', {
        method: 'POST',
        body: formData,
        csrf: true,
      });
      setContactStatus({ message: result.message, error: false });
      setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (error) {
      setContactStatus({ message: error.message, error: true });
    } finally {
      setIsContactSubmitting(false);
    }
  };

  const handleNewsletterSubmit = async (event) => {
    event.preventDefault();
    setIsNewsletterSubmitting(true);
    setNewsletterStatus({ message: '', error: false });
    try {
      const result = await apiRequest('/api/newsletter/subscribe', {
        method: 'POST',
        body: { email: newsletterEmail },
        csrf: true,
      });
      setNewsletterStatus({ message: result.message, error: false });
      setNewsletterEmail('');
    } catch (error) {
      setNewsletterStatus({ message: error.message, error: true });
    } finally {
      setIsNewsletterSubmitting(false);
    }
  };

  return (
    <section id="contact" className="contact">
      <div className="contact-container">
        <div className="section-header">
          <span className="section-label">Contact Us</span>
          <h2 className="section-title">Get In Touch</h2>
          <p className="section-description">
            Have questions? We'd love to hear from you.
          </p>
        </div>

        <div className="contact-wrapper">
          <div className="contact-info">
            <div className="info-card">
              <div className="info-icon">📍</div>
              <div className="info-content">
                <h4>Farm Location</h4>
                <p>17 Shoniake Street, Off Jimoh Balogun<br />Lagos State,<br />Nigeria.</p>
              </div>
            </div>
            <div className="info-card">
              <div className="info-icon">📞</div>
              <div className="info-content">
                <h4>Phone</h4>
                <p>+234 70-339-668-30<br /></p>
              </div>
            </div>
            <div className="info-card">
              <div className="info-icon">✉️</div>
              <div className="info-content">
                <h4>Email</h4>
                <p>arisefarmsandestatecontact@gmail.com<br />arisefarmsandestatedispute@gmail.com</p>
              </div>
            </div>
            <div className="info-card">
              <div className="info-icon">🕐</div>
              <div className="info-content">
                <h4>Hours</h4>
                <p>Mon - Sat: 8:00 AM - 6:00 PM<br />Sunday: Closed</p>
              </div>
            </div>
          </div>

          <div className="contact-forms">
            <form className="contact-form" onSubmit={handleSubmit}>
              <h3>Send us a Message</h3>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="name">Name</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="Your Name"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="email">Email</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="Your Email"
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="phone">Phone</label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Your Phone"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="subject">Subject</label>
                  <input
                    type="text"
                    id="subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    required
                    placeholder="Message Subject"
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="message">Message</label>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows="5"
                  placeholder="Your Message"
                ></textarea>
              </div>
              <button type="submit" className="btn-submit" disabled={isContactSubmitting}>
                {isContactSubmitting ? 'Sending...' : 'Send Message'}
              </button>
              {contactStatus.message && (
                <p className={contactStatus.error ? 'payment-error' : 'payment-success'} role="status">
                  {contactStatus.message}
                </p>
              )}
            </form>

            <div className="payment-section">
              <h3>Pay securely with Pi</h3>
              <p>Pi payment is available during checkout from your shopping cart. Your order total is calculated by the server, and an order is marked paid only after server verification.</p>
              <div className="pi-info">
                <p>Learn more at <a href="https://minepi.com" target="_blank" rel="noopener noreferrer">minepi.com</a></p>
              </div>
            </div>
          </div>
        </div>

        {/* Newsletter Section */}
        <div className="newsletter-section">
          <div className="newsletter-content">
            <div className="newsletter-icon">📧</div>
            <h3>Subscribe to Our Newsletter</h3>
            <p>Get the latest updates on farm fresh products, special offers, and farming tips delivered to your inbox.</p>
            <form className="newsletter-form" onSubmit={handleNewsletterSubmit}>
              <input 
                type="email" 
                value={newsletterEmail}
                onChange={(event) => setNewsletterEmail(event.target.value)}
                placeholder="Enter your email address" 
                required 
                className="newsletter-input"
              />
              <button type="submit" className="newsletter-btn" disabled={isNewsletterSubmitting}>
                {isNewsletterSubmitting ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
            {newsletterStatus.message && (
              <p
                className={`newsletter-status ${newsletterStatus.error ? 'error' : ''}`}
                role="status"
              >
                {newsletterStatus.message}
              </p>
            )}
            <p className="newsletter-note">🔒 We respect your privacy. Unsubscribe at any time.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Contact;
