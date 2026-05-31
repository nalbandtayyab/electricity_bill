import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/client';
import { CreateUserModal } from '../components/CreateUserModal';
import { useAuth } from '../hooks/useAuth';
import { 
  Users, 
  ShieldCheck, 
  CalendarRange, 
  Plus, 
  UserCog, 
  Trash2, 
  Eye, 
  Calendar,
  Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';

export const AdminDashboard = () => {
  const { user: currentAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchUsers = async () => {
    try {
      const res = await apiClient.get('/admin/users');
      setUsers(res.data);
    } catch (err) {
      toast.error('Failed to load user directories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleRole = async (userId, uName) => {
    try {
      await apiClient.patch(`/admin/users/${userId}/role`);
      toast.success(`Role updated successfully for user ${uName}!`);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update user role.');
    }
  };

  const handleDeleteUser = async (userId, uName) => {
    if (window.confirm(`WARNING: Deleting "${uName}" will cascade delete all their billing periods and meter logs. This cannot be undone. Proceed?`)) {
      try {
        await apiClient.delete(`/admin/users/${userId}`);
        toast.success(`User "${uName}" deleted successfully.`);
        fetchUsers();
      } catch (err) {
        toast.error('Failed to delete user.');
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 size={32} className="animate-spin text-meter-green" />
        <span className="text-sm font-bold font-orbitron text-meter-text-dim tracking-wider uppercase">
          Loading administration database...
        </span>
      </div>
    );
  }

  // Calculate statistics
  const totalUsers = users.length;
  const adminCount = users.filter(u => u.role === 'admin').length;
  const totalPeriods = users.reduce((acc, u) => acc + (u.periodCount || 0), 0);

  // Search filtering
  const filteredUsers = users.filter(
    u => 
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.houseNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-6 animate-slide-up">
      {/* Header and Quick Add User */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold font-orbitron text-white text-glow-green">
            Admin Console
          </h2>
          <p className="text-xs md:text-sm text-meter-text-dim mt-1">
            Monitor accounts, configure user metrics, and manage user billing database details
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="meter-btn-primary flex items-center gap-1.5"
        >
          <Plus size={16} />
          Create User
        </button>
      </div>

      {/* Admin stats dashboard cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Users */}
        <div className="glass-panel p-5 rounded-2xl border border-meter-border shadow-[0_0_15px_rgba(0,255,136,0.05)] flex items-center gap-4 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-meter-green/30 to-transparent group-hover:via-meter-green/60 transition-all duration-500" />
          <div className="p-3.5 rounded-2xl bg-meter-green-muted text-meter-green border border-meter-green/20 shadow-sm flex-shrink-0">
            <Users size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block">
              Total Accounts
            </span>
            <strong className="text-2xl font-bold text-white font-lcd tracking-wide leading-none mt-1.5 block">
              {totalUsers}
            </strong>
          </div>
        </div>

        {/* Admin Count */}
        <div className="glass-panel p-5 rounded-2xl border border-meter-border shadow-[0_0_15px_rgba(0,229,255,0.05)] flex items-center gap-4 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-meter-cyan/30 to-transparent group-hover:via-meter-cyan/60 transition-all duration-500" />
          <div className="p-3.5 rounded-2xl bg-meter-cyan/10 text-meter-cyan border border-meter-cyan/20 shadow-sm flex-shrink-0">
            <ShieldCheck size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block">
              Administrators
            </span>
            <strong className="text-2xl font-bold text-white font-lcd tracking-wide leading-none mt-1.5 block">
              {adminCount}
            </strong>
          </div>
        </div>

        {/* Total Cycle Periods */}
        <div className="glass-panel p-5 rounded-2xl border border-meter-border shadow-[0_0_15px_rgba(255,170,0,0.05)] flex items-center gap-4 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-meter-amber/30 to-transparent group-hover:via-meter-amber/60 transition-all duration-500" />
          <div className="p-3.5 rounded-2xl bg-meter-amber/10 text-meter-amber border border-meter-amber/20 shadow-sm flex-shrink-0">
            <CalendarRange size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-meter-text-dim uppercase tracking-wider block">
              Billing Months
            </span>
            <strong className="text-2xl font-bold text-white font-lcd tracking-wide leading-none mt-1.5 block">
              {totalPeriods}
            </strong>
          </div>
        </div>
      </div>

      {/* Directory Table */}
      <div className="glass-panel rounded-2xl border border-meter-border shadow-[0_0_30px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col">
        <div className="p-4 md:p-5 border-b border-meter-border/50 flex items-center justify-between flex-wrap gap-3 bg-meter-surface">
          <h3 className="text-base font-bold font-orbitron text-white text-glow-green tracking-wide">
            User Accounts Directory
          </h3>

          {/* Search bar input */}
          <input
            type="text"
            placeholder="Search name, email, or house..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="meter-input w-64 text-sm"
          />
        </div>

        {/* Directory Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left border-collapse">
            <thead>
              <tr className="bg-meter-dark/50 text-[11px] font-bold text-meter-text-dim uppercase tracking-wider border-b border-meter-border">
                <th className="py-4 px-5">Name</th>
                <th className="py-4 px-5">Email Address</th>
                <th className="py-4 px-5">House/Unit</th>
                <th className="py-4 px-5 text-center">Role</th>
                <th className="py-4 px-5 text-center">Billing Periods</th>
                <th className="py-4 px-5">Registered On</th>
                <th className="py-4 px-5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => {
                const isSelf = u._id === currentAdmin?._id;
                
                return (
                  <tr
                    key={u._id}
                    className="border-b border-meter-border/30 text-xs md:text-sm transition-colors hover:bg-meter-surface text-meter-text"
                  >
                    {/* User Profile */}
                    <td className="py-4 px-5 font-bold text-white tracking-wide">
                      {u.name}
                    </td>

                    {/* Email */}
                    <td className="py-4 px-5 font-medium text-meter-text-dim">
                      {u.email}
                    </td>

                    {/* House Label */}
                    <td className="py-4 px-5">
                      {u.houseNumber || <span className="text-meter-text-dim italic">None</span>}
                    </td>

                    {/* Role */}
                    <td className="py-4 px-5 text-center">
                      <span className={`text-[9px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border ${
                        u.role === 'admin' 
                          ? 'bg-meter-cyan/10 text-meter-cyan border-meter-cyan/30' 
                          : 'bg-meter-surface text-meter-text-dim border-meter-border'
                      }`}>
                        {u.role === 'admin' ? 'Admin' : 'User'}
                      </span>
                    </td>

                    {/* Periods Count */}
                    <td className="py-4 px-5 text-center font-bold text-meter-green font-lcd tracking-wider">
                      {u.periodCount || 0}
                    </td>

                    {/* Registration Date */}
                    <td className="py-4 px-5 text-meter-text-dim">
                      {new Date(u.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </td>

                    {/* Admin Actions */}
                    <td className="py-4 px-5 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {/* Go to Details */}
                        <Link
                          to={`/admin/users/${u._id}`}
                          className="p-1.5 rounded-lg border border-transparent hover:bg-meter-surface hover:border-meter-border text-meter-text-dim hover:text-white transition-all"
                          title="Monitor and manage user periods"
                        >
                          <Eye size={16} />
                        </Link>

                        {/* Toggle admin role */}
                        <button
                          disabled={isSelf}
                          onClick={() => handleToggleRole(u._id, u.name)}
                          className={`p-1.5 rounded-lg border border-transparent transition-all ${
                            isSelf 
                              ? 'opacity-30 cursor-not-allowed text-meter-text-dim' 
                              : 'text-meter-text-dim hover:text-meter-cyan hover:bg-meter-cyan/10 hover:border-meter-cyan/30'
                          }`}
                          title={isSelf ? 'Cannot demote yourself' : 'Toggle user permissions (Admin / User)'}
                        >
                          <UserCog size={16} />
                        </button>

                        {/* Delete User */}
                        <button
                          disabled={isSelf}
                          onClick={() => handleDeleteUser(u._id, u.name)}
                          className={`p-1.5 rounded-lg border border-transparent transition-all ${
                            isSelf 
                              ? 'opacity-30 cursor-not-allowed text-meter-text-dim' 
                              : 'text-meter-text-dim hover:text-meter-red hover:bg-red-950/30 hover:border-red-900/40'
                          }`}
                          title={isSelf ? 'Cannot delete your own account' : 'Delete user and all logs'}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Creation Modal */}
      <CreateUserModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchUsers}
      />
    </div>
  );
};
export default AdminDashboard;
