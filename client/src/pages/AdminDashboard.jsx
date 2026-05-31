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
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-2">
        <Loader2 size={32} className="animate-spin text-brand-500" />
        <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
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
          <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white">
            Admin Console
          </h2>
          <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor accounts, configure user metrics, and manage user billing database details
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-brand-600 to-brand-500 hover:shadow-md transition-all flex items-center gap-1.5"
        >
          <Plus size={16} />
          Create User
        </button>
      </div>

      {/* Admin stats dashboard cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Users */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-dark-border/50 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/10 border border-brand-100/10 shadow-sm flex-shrink-0">
            <Users size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              Total Accounts
            </span>
            <strong className="text-2xl font-bold text-slate-800 dark:text-white leading-none mt-1 block">
              {totalUsers}
            </strong>
          </div>
        </div>

        {/* Admin Count */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-dark-border/50 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-indigo-50 text-indigo-500 dark:bg-indigo-500/10 border border-indigo-100/10 shadow-sm flex-shrink-0">
            <ShieldCheck size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              Administrators
            </span>
            <strong className="text-2xl font-bold text-slate-800 dark:text-white leading-none mt-1 block">
              {adminCount}
            </strong>
          </div>
        </div>

        {/* Total Cycle Periods */}
        <div className="glass-panel p-5 rounded-2xl border border-slate-200/50 dark:border-dark-border/50 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-amber-50 text-amber-500 dark:bg-amber-500/10 border border-amber-100/10 shadow-sm flex-shrink-0">
            <CalendarRange size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              Billing Months
            </span>
            <strong className="text-2xl font-bold text-slate-800 dark:text-white leading-none mt-1 block">
              {totalPeriods}
            </strong>
          </div>
        </div>
      </div>

      {/* Directory Table */}
      <div className="glass-panel rounded-3xl border border-slate-200/50 dark:border-dark-border/50 shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 md:p-5 border-b border-slate-100 dark:border-dark-border/30 flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            User Accounts Directory
          </h3>

          {/* Search bar input */}
          <input
            type="text"
            placeholder="Search name, email, or house..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-4 py-2 w-64 text-xs md:text-sm rounded-xl border border-slate-200 dark:border-dark-border/60 bg-transparent focus:outline-none focus:border-brand-500 dark:text-white"
          />
        </div>

        {/* Directory Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-dark-hover/30 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-dark-border/20">
                <th className="py-3 px-5">Name</th>
                <th className="py-3 px-5">Email Address</th>
                <th className="py-3 px-5">House/Unit</th>
                <th className="py-3 px-5 text-center">Role</th>
                <th className="py-3 px-5 text-center">Billing Periods</th>
                <th className="py-3 px-5">Registered On</th>
                <th className="py-3 px-5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => {
                const isSelf = u._id === currentAdmin?._id;
                
                return (
                  <tr
                    key={u._id}
                    className="border-b border-slate-100/50 dark:border-dark-border/10 text-xs md:text-sm transition-colors hover:bg-slate-50/30 dark:hover:bg-dark-hover/10 text-slate-700 dark:text-slate-200"
                  >
                    {/* User Profile */}
                    <td className="py-3.5 px-5 font-bold">
                      {u.name}
                    </td>

                    {/* Email */}
                    <td className="py-3.5 px-5 font-medium text-slate-500 dark:text-slate-400">
                      {u.email}
                    </td>

                    {/* House Label */}
                    <td className="py-3.5 px-5">
                      {u.houseNumber || <span className="text-slate-400 italic">None</span>}
                    </td>

                    {/* Role */}
                    <td className="py-3.5 px-5 text-center">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full select-none ${
                        u.role === 'admin' 
                          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400' 
                          : 'bg-slate-100 text-slate-700 dark:bg-dark-hover dark:text-slate-400'
                      }`}>
                        {u.role === 'admin' ? 'Admin' : 'User'}
                      </span>
                    </td>

                    {/* Periods Count */}
                    <td className="py-3.5 px-5 text-center font-semibold text-brand-500">
                      {u.periodCount || 0}
                    </td>

                    {/* Registration Date */}
                    <td className="py-3.5 px-5 text-slate-500 dark:text-slate-400">
                      {new Date(u.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </td>

                    {/* Admin Actions */}
                    <td className="py-3.5 px-5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Go to Details */}
                        <Link
                          to={`/admin/users/${u._id}`}
                          className="p-1 rounded border border-slate-200 dark:border-dark-border/50 text-slate-400 hover:text-brand-500 hover:border-brand-500 dark:hover:text-brand-400 transition-colors"
                          title="Monitor and manage user periods"
                        >
                          <Eye size={13} />
                        </Link>

                        {/* Toggle admin role */}
                        <button
                          disabled={isSelf}
                          onClick={() => handleToggleRole(u._id, u.name)}
                          className={`p-1 rounded border border-slate-200 dark:border-dark-border/50 text-slate-400 transition-colors ${
                            isSelf 
                              ? 'opacity-40 cursor-not-allowed' 
                              : 'hover:text-indigo-500 hover:border-indigo-500 dark:hover:text-indigo-400'
                          }`}
                          title={isSelf ? 'Cannot demote yourself' : 'Toggle user permissions (Admin / User)'}
                        >
                          <UserCog size={13} />
                        </button>

                        {/* Delete User */}
                        <button
                          disabled={isSelf}
                          onClick={() => handleDeleteUser(u._id, u.name)}
                          className={`p-1 rounded border border-slate-200 dark:border-dark-border/50 text-slate-400 transition-colors ${
                            isSelf 
                              ? 'opacity-40 cursor-not-allowed' 
                              : 'hover:text-red-500 hover:border-red-500'
                          }`}
                          title={isSelf ? 'Cannot delete your own account' : 'Delete user and all logs'}
                        >
                          <Trash2 size={13} />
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
