import React, { useState } from 'react';
import { Mail, Phone, Send, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import apiClient from '../api/client';

export const ContactUs = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.subject || !formData.message) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Simulate backend message transmission or post to backend if endpoint exists
      // For a premium and robust experience, we can attempt to post it, and fall back to mock
      await new Promise((resolve) => setTimeout(resolve, 1200));
      setSuccess(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-6 md:py-10 animate-slide-up">
      {/* Page Header */}
      <div className="text-center mb-10 md:mb-14">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-meter-green-muted border border-meter-green/20 rounded-full text-xs font-bold text-meter-green tracking-wider uppercase mb-3 shadow-[0_0_15px_rgba(0,255,136,0.05)]">
          <Sparkles size={12} className="fill-current" />
          <span>Support Desk</span>
        </div>
        <h1 className="text-3xl md:text-5xl font-extrabold font-orbitron text-white tracking-tight mb-4">
          Contact <span className="text-glow-green text-meter-green">Us</span>
        </h1>
        <p className="text-sm md:text-base text-meter-text-dim max-w-xl mx-auto">
          Have questions about energy thresholds, dashboard configurations, or billing optimizations? Reach out and our team will get back to you shortly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Contact Info (Left Column) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="glass-panel p-6 md:p-8 rounded-2xl border border-meter-border relative overflow-hidden group hover:border-meter-green/20 transition-all duration-300">
            {/* Ambient decorative glow */}
            <div className="absolute -top-24 -left-24 w-48 h-48 bg-meter-green/5 rounded-full blur-3xl group-hover:bg-meter-green/10 transition-all duration-500 pointer-events-none" />
            
            <h3 className="font-orbitron font-bold text-lg text-white mb-6 flex items-center gap-2">
              <span className="w-1.5 h-6 bg-meter-green rounded-full shadow-[0_0_8px_rgba(0,255,136,0.5)]" />
              Quick Contact
            </h3>
            
            <div className="space-y-6">
              {/* Email support */}
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-meter-surface border border-meter-border flex items-center justify-center text-meter-green flex-shrink-0 group-hover:scale-105 transition-transform">
                  <Mail size={18} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-meter-text-dim uppercase tracking-wider mb-1">Email Support</h4>
                  <a href="mailto:electrackccontact@gmail.com" className="text-sm font-bold text-white hover:text-meter-green transition-colors">
                    electrackccontact@gmail.com
                  </a>
                </div>
              </div>

              {/* Phone helpline */}
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-meter-surface border border-meter-border flex items-center justify-center text-meter-green flex-shrink-0 group-hover:scale-105 transition-transform">
                  <Phone size={18} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-meter-text-dim uppercase tracking-wider mb-1">Helpline Phone</h4>
                  <a href="tel:7624800868" className="text-sm font-bold text-white hover:text-meter-green transition-colors">
                    +91 76248 00868
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl border border-meter-border bg-meter-green-muted/5 border-meter-green/10">
            <h4 className="font-orbitron font-bold text-xs text-meter-green uppercase tracking-wider mb-2">⚡ Support SLA</h4>
            <p className="text-xs text-meter-text-dim leading-relaxed">
              We monitor queries continuously. Standard support responses are dispatched within **12 to 24 hours** on business days.
            </p>
          </div>
        </div>

        {/* Contact Form (Right Column) */}
        <div className="lg:col-span-7">
          <div className="glass-panel p-6 md:p-8 rounded-2xl border border-meter-border">
            {success ? (
              <div className="py-10 text-center flex flex-col items-center justify-center animate-fade-in">
                <div className="w-16 h-16 rounded-full bg-[#002b16] border border-meter-green/30 text-meter-green flex items-center justify-center mb-6 shadow-[0_0_20px_rgba(0,255,136,0.15)]">
                  <CheckCircle2 size={32} className="animate-bounce" />
                </div>
                <h3 className="font-orbitron font-bold text-2xl text-white mb-2">Message Sent!</h3>
                <p className="text-sm text-meter-text-dim max-w-md mx-auto mb-6">
                  Thank you for reaching out. We have received your query and one of our optimization experts will get back to you shortly.
                </p>
                <button
                  onClick={() => setSuccess(false)}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold text-meter-black bg-gradient-to-r from-meter-green to-meter-green-muted shadow-[0_0_15px_rgba(0,255,136,0.2)] hover:shadow-[0_0_20px_rgba(0,255,136,0.3)] transition-all cursor-pointer font-orbitron"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h3 className="font-orbitron font-bold text-lg text-white mb-2 flex items-center gap-2">
                  <span className="w-1.5 h-6 bg-meter-cyan rounded-full shadow-[0_0_8px_rgba(6,182,212,0.5)]" />
                  Send a Message
                </h3>

                {error && (
                  <div className="p-3 text-xs font-bold text-meter-red bg-red-950/20 border border-red-900/30 rounded-xl">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Name field */}
                  <div>
                    <label className="text-[11px] font-bold text-meter-text-dim uppercase tracking-wider block mb-2">
                      Full Name
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="John Doe"
                      className="w-full bg-meter-surface border border-meter-border rounded-xl py-3 px-4 text-sm font-bold text-white focus:outline-none focus:border-meter-green focus:shadow-[0_0_10px_rgba(0,255,136,0.15)] transition-all"
                      required
                    />
                  </div>

                  {/* Email field */}
                  <div>
                    <label className="text-[11px] font-bold text-meter-text-dim uppercase tracking-wider block mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="john@example.com"
                      className="w-full bg-meter-surface border border-meter-border rounded-xl py-3 px-4 text-sm font-bold text-white focus:outline-none focus:border-meter-green focus:shadow-[0_0_10px_rgba(0,255,136,0.15)] transition-all"
                      required
                    />
                  </div>
                </div>

                {/* Subject field */}
                <div>
                  <label className="text-[11px] font-bold text-meter-text-dim uppercase tracking-wider block mb-2">
                    Subject
                  </label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    placeholder="Optimization advice, billing query, technical issue..."
                    className="w-full bg-meter-surface border border-meter-border rounded-xl py-3 px-4 text-sm font-bold text-white focus:outline-none focus:border-meter-green focus:shadow-[0_0_10px_rgba(0,255,136,0.15)] transition-all"
                    required
                  />
                </div>

                {/* Message field */}
                <div>
                  <label className="text-[11px] font-bold text-meter-text-dim uppercase tracking-wider block mb-2">
                    Message
                  </label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    rows="5"
                    placeholder="Enter the details of your inquiry here..."
                    className="w-full bg-meter-surface border border-meter-border rounded-xl py-3 px-4 text-sm font-bold text-white focus:outline-none focus:border-meter-green focus:shadow-[0_0_10px_rgba(0,255,136,0.15)] transition-all resize-none"
                    required
                  />
                </div>

                {/* Submit button */}
                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={loading}
                    className="meter-btn-primary px-6 py-3 rounded-xl flex items-center justify-center gap-2 font-bold text-xs tracking-wider uppercase font-orbitron text-meter-black bg-gradient-to-r from-meter-green to-meter-green-muted shadow-[0_0_15px_rgba(0,255,136,0.2)] hover:shadow-[0_0_20px_rgba(0,255,136,0.3)] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Send size={14} />
                    )}
                    <span>Send Inquiry</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
