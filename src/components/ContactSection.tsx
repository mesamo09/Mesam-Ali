import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { Mail, Phone, MapPin, Send, CheckCircle2, AlertCircle, MessageSquare, ArrowRight } from 'lucide-react';

export const ContactSection: React.FC = () => {
  const { submitContactInquiry, scrollToSection } = useStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleInfo, setVehicleInfo] = useState('');
  const [subject, setSubject] = useState('Vehicle Fitment Inquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const res = await submitContactInquiry({
      name,
      email,
      phone,
      vehicleInfo,
      subject,
      message,
    });

    if (res.success) {
      setFeedback({
        type: 'success',
        text: res.message || 'Your message has been saved cleanly. Our support team will reply shortly.',
      });
      setName('');
      setEmail('');
      setPhone('');
      setVehicleInfo('');
      setMessage('');
    } else {
      setFeedback({
        type: 'error',
        text: res.error || 'Could not submit your message right now. Please try again.',
      });
    }
    setSubmitting(false);
  };

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterSubscribed(true);
    setNewsletterEmail('');
    setTimeout(() => setNewsletterSubscribed(false), 5000);
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="border-t border-[#E3E7E0] bg-[#FFFFFF] py-14 sm:py-20 scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Contact Details + Newsletter */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-mono font-semibold text-[#4A7700] tracking-wide uppercase mb-1.5 flex items-center gap-2">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Contact Mesam Enterprises</span>
              </p>
              <h2
                id="contact-heading"
                className="font-display text-2xl sm:text-3xl font-bold text-[#0B0D0C] text-balance"
              >
                Need Fitment Advice or Order Support?
              </h2>
              <p className="text-sm text-[#4E5550] mt-2 leading-relaxed">
                Reach out with your vehicle make, model, and year—or send questions about bulk automotive orders, seller onboarding, or bank transfer verification.
              </p>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-[#F3F5F2] border border-[#E3E7E0] flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#4A7700] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#0B0D0C]">Customer & Fitment Desk</p>
                  <a href="mailto:support@mesamenterprises.pk" className="text-xs text-[#373D39] hover:text-[#4A7700] transition-colors">
                    support@mesamenterprises.pk
                  </a>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F3F5F2] border border-[#E3E7E0] flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#4A7700] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#0B0D0C]">Phone & WhatsApp Support</p>
                  <a href="tel:+923001234567" className="text-xs font-mono text-[#373D39] hover:text-[#4A7700] transition-colors">
                    +92 300 1234567
                  </a>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F3F5F2] border border-[#E3E7E0] flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#4A7700] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#0B0D0C]">Dispatch Hubs</p>
                  <p className="text-xs text-[#4E5550]">
                    Quetta Regional Office · Lahore Montgomery Rd & Karachi Plaza Market Hubs
                  </p>
                </div>
              </div>
            </div>

            {/* Racing Green & Deep Black Newsletter Card */}
            <div className="p-5 rounded-2xl bg-[#0B0D0C] text-[#FFFFFF] border border-[#1E221F] space-y-3">
              <p className="text-[11px] font-mono text-[#75B900] uppercase tracking-wider">
                Automotive Dispatch Newsletter
              </p>
              <h3 className="text-sm font-bold text-[#FFFFFF]">
                Get Restock Alerts & Seasonal Fitment Offers
              </h3>
              <form onSubmit={handleNewsletterSubmit} className="flex gap-2">
                <label htmlFor="newsletter-email" className="sr-only">Email address for newsletter</label>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email..."
                  className="flex-1 min-w-0 bg-[#171A18] border border-[#2F3531] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] placeholder-[#8B948D] focus:outline-none focus:border-[#75B900]"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 bg-[#75B900] hover:bg-[#84CC00] text-[#0B0D0C] font-bold text-xs rounded-lg inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
                >
                  <span>Join</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
              {newsletterSubscribed && (
                <p className="text-xs text-[#75B900] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Subscribed! Watch your inbox for restocks and coupon updates.</span>
                </p>
              )}
            </div>

            <a
              href="#products"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('products');
              }}
              className="inline-block text-xs font-semibold text-[#4A7700] hover:text-[#0B0D0C] underline underline-offset-4 transition-colors"
            >
              Back to Featured Products ↑
            </a>
          </div>

          {/* Interactive Contact Form (Backed by Django /api/contact/) */}
          <div className="lg:col-span-7 bg-[#F3F5F2] border border-[#E3E7E0] rounded-2xl p-6 sm:p-8">
            <h3 className="text-base font-bold text-[#0B0D0C] mb-1">Send Us a Direct Inquiry</h3>
            <p className="text-xs text-[#4E5550] mb-5">
              Your inquiry is logged directly in our Django backend for quick follow-up.
            </p>

            {feedback && (
              <div
                className={`mb-5 p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                  feedback.type === 'success'
                    ? 'bg-[#FFFFFF] border-[#75B900] text-[#0B0D0C]'
                    : 'bg-rose-50 border-rose-300 text-rose-800'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#4A7700]" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-[#0B0D0C] mb-1">
                    Full Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Hamza Tariq"
                    className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-3.5 py-2.5 text-xs text-[#0B0D0C] placeholder-[#7D8680] focus:outline-none focus:border-[#75B900]"
                  />
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-[#0B0D0C] mb-1">
                    Email Address *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-3.5 py-2.5 text-xs text-[#0B0D0C] placeholder-[#7D8680] focus:outline-none focus:border-[#75B900]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-semibold text-[#0B0D0C] mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300 1234567"
                    className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-3.5 py-2.5 text-xs text-[#0B0D0C] placeholder-[#7D8680] focus:outline-none focus:border-[#75B900]"
                  />
                </div>

                <div>
                  <label htmlFor="contact-vehicle" className="block text-xs font-semibold text-[#0B0D0C] mb-1">
                    Vehicle Make & Model
                  </label>
                  <input
                    id="contact-vehicle"
                    type="text"
                    value={vehicleInfo}
                    onChange={(e) => setVehicleInfo(e.target.value)}
                    placeholder="e.g. 2022 Honda Civic RS"
                    className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-3.5 py-2.5 text-xs text-[#0B0D0C] placeholder-[#7D8680] focus:outline-none focus:border-[#75B900]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#0B0D0C] mb-1">
                  Topic *
                </label>
                <select
                  id="contact-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-3.5 py-2.5 text-xs text-[#0B0D0C] focus:outline-none focus:border-[#75B900]"
                >
                  <option value="Vehicle Fitment Inquiry">Vehicle Fitment Inquiry</option>
                  <option value="Order & TRX Verification">Order & TRX Verification</option>
                  <option value="Seller Onboarding Support">Seller Onboarding Support</option>
                  <option value="Warranty & Return Policy">Warranty & Return Policy</option>
                </select>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-semibold text-[#0B0D0C] mb-1">
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share product names, order reference, or vehicle fitment questions..."
                  className="w-full bg-[#FFFFFF] border border-[#D7DDD3] rounded-lg px-3.5 py-2.5 text-xs text-[#0B0D0C] placeholder-[#7D8680] focus:outline-none focus:border-[#75B900] resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-6 py-3 bg-[#75B900] hover:bg-[#66A300] disabled:opacity-50 text-[#0B0D0C] font-bold text-xs rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Sending Inquiry...' : 'Submit Inquiry'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};
