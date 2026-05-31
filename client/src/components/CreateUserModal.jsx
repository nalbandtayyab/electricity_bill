import React, { useState } from 'react';
import apiClient from '../api/client';
import { X, Plus, Loader2, User as UserIcon, Mail, Lock, Home } from 'lucide-react';

export const CreateUserModal = ({ isOpen, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    houseNumber: '',
    role: 'user'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await apiClient.post('/admin/users', formData);
      setFormData({
        name: '',
        email: '',
        password: '',
        houseNumber: '',
        role: 'user'
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-meter-black/80 backdrop-blur-sm animate-fade-in">
      <div 
        className="glass-panel w-full max-w-md rounded-2xl border border-meter-border overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.5)] animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-meter-border flex items-center justify-between relative overflow-hidden">
          {/* Subtle green top border */}
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-meter-green to-transparent opacity-50" />
          
          <h3 className="font-orbitron font-bold text-lg text-white text-glow-green">
            Create New User
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-meter-text-dim hover:text-meter-text hover:bg-meter-surface transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <div className="p-3 text-xs font-semibold text-meter-red bg-red-950/20 border border-red-900/30 rounded-xl">
                {error}
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                Full Name *
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={handleChange}
                  className="meter-input pl-10"
                />
                <UserIcon size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                Email Address *
              </label>
              <div className="relative">
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="john@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  className="meter-input pl-10"
                />
                <Mail size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                Password *
              </label>
              <div className="relative">
                <input
                  type="password"
                  name="password"
                  required
                  placeholder="Min 6 characters"
                  value={formData.password}
                  onChange={handleChange}
                  className="meter-input pl-10"
                />
                <Lock size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                  House Info
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="houseNumber"
                    placeholder="Optional"
                    value={formData.houseNumber}
                    onChange={handleChange}
                    className="meter-input pl-10"
                  />
                  <Home size={16} className="absolute left-3.5 top-3.5 text-meter-text-dim" />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                  Role *
                </label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="meter-input appearance-none bg-meter-surface"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>

            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold border border-meter-border text-meter-text hover:bg-meter-surface transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="meter-btn-primary flex-1 flex items-center justify-center gap-1.5"
              >
                {loading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Plus size={16} />
                )}
                Create User
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
