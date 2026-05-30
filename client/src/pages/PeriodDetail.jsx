import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { formatKwh, formatDate, getStatusColors } from '../utils/formatters';
import toast from 'react-hot-toast';
import { 
  ArrowLeft, 
  Trash2, 
  Edit2, 
  Save, 
  X, 
  Zap, 
  Settings, 
  ChevronLeft, 
  ChevronRight,
  TrendingDown,
  TrendingUp,
  Loader2
} from 'lucide-react';

export const PeriodDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [period, setPeriod] = useState(null);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingReadingId, setEditingReadingId] = useState(null);
  const [editReadingValue, setEditReadingValue] = useState('');
  
  // Period editing state
  const [isEditingPeriod, setIsEditingPeriod] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newSubsidy, setNewSubsidy] = useState('');

  // Table pagination & sorting
  const [currentPage, setCurrentPage] = useState(1);
  const [sortAscending, setSortAscending] = useState(true);
  const rowsPerPage = 15;

  const fetchData = async () => {
    try {
      const periodRes = await apiClient.get(`/periods/${id}`);
      setPeriod(periodRes.data);
      setNewLabel(periodRes.data.label);
      setNewSubsidy(periodRes.data.subsidyKwh);

      const readingsRes = await apiClient.get(`/periods/${id}/readings`);
      setReadings(readingsRes.data);
    } catch (err) {
      toast.error('Failed to load billing period details.');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-2">
        <Loader2 size={32} className="animate-spin text-brand-500" />
        <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          Loading details...
        </span>
      </div>
    );
  }

  // Handle Period Settings Save
  const handleUpdatePeriod = async (e) => {
    e.preventDefault();
    try {
      const res = await apiClient.patch(`/periods/${id}`, {
        label: newLabel,
        subsidyKwh: Number(newSubsidy)
      });
      setPeriod(res.data);
      setIsEditingPeriod(false);
      toast.success('Period settings updated successfully!');
      fetchData(); // Reload to update reading expectations
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update period.');
    }
  };

  // Handle Period Delete
  const handleDeletePeriod = async () => {
    if (window.confirm('Are you sure you want to delete this billing period? All logs will be hidden.')) {
      try {
        await apiClient.delete(`/periods/${id}`);
        toast.success('Period deleted successfully.');
        navigate('/dashboard');
      } catch (err) {
        toast.error('Failed to delete period.');
      }
    }
  };

  // Inline Reading Editing handlers
  const startEditReading = (reading) => {
    setEditingReadingId(reading._id);
    setEditReadingValue(reading.meterReading);
  };

  const cancelEditReading = () => {
    setEditingReadingId(null);
    setEditReadingValue('');
  };

  const saveEditReading = async (readingId) => {
    try {
      const res = await apiClient.patch(`/periods/${id}/readings/${readingId}`, {
        meterReading: Number(editReadingValue)
      });
      toast.success('Reading updated!');
      setEditingReadingId(null);
      fetchData(); // Refresh list & summary
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update reading.');
    }
  };

  // Delete Reading handler
  const handleDeleteReading = async (readingId) => {
    if (window.confirm('Delete this reading from your log history?')) {
      try {
        await apiClient.delete(`/periods/${id}/readings/${readingId}`);
        toast.success('Reading removed.');
        fetchData();
      } catch (err) {
        toast.error('Failed to remove reading.');
      }
    }
  };

  // Sorting logic
  const sortedReadings = [...readings].sort((a, b) => {
    const dateA = new Date(a.date);
    const dateB = new Date(b.date);
    return sortAscending ? dateA - dateB : dateB - dateA;
  });

  // Pagination calculations
  const totalPages = Math.ceil(sortedReadings.length / rowsPerPage);
  const indexOfLastRow = currentPage * rowsPerPage;
  const indexOfFirstRow = indexOfLastRow - rowsPerPage;
  const currentRows = sortedReadings.slice(indexOfFirstRow, indexOfLastRow);

  const statusColors = getStatusColors(period.summary?.status);

  return (
    <div className="flex flex-col gap-6 animate-slide-up">
      {/* Header and Back navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard"
          className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-brand-500 transition-colors uppercase tracking-wider"
        >
          <ArrowLeft size={14} />
          Back to Dashboard
        </Link>
        
        <button
          onClick={handleDeletePeriod}
          className="flex items-center gap-1.5 text-xs font-bold text-red-500 hover:text-red-600 transition-colors uppercase tracking-wider"
        >
          <Trash2 size={14} />
          Delete Period
        </button>
      </div>

      {/* Period Configuration Banner */}
      <div className="glass-panel p-5 md:p-6 rounded-3xl border border-slate-200/50 dark:border-dark-border/50 shadow-sm flex flex-col md:flex-row items-stretch justify-between gap-5">
        {!isEditingPeriod ? (
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white">
                  {period.label}
                </h2>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusColors.badge}`}>
                  {period.summary?.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Started on {formatDate(period.startDate)} • Baseline: {period.startReading} kWh • Average Cap: {period.dailyAvg.toFixed(2)} kWh/day
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mt-4 md:max-w-md">
              <div className="p-3 bg-slate-50 dark:bg-dark-hover rounded-2xl border border-slate-100 dark:border-dark-border/30 text-center">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                  Subsidy Cap
                </span>
                <strong className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  {period.subsidyKwh} kWh
                </strong>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-dark-hover rounded-2xl border border-slate-100 dark:border-dark-border/30 text-center">
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                  Projected EOM
                </span>
                <strong className={`text-sm font-bold ${
                  period.summary?.projectedTotal > period.subsidyKwh 
                    ? 'text-red-600 dark:text-red-400' 
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}>
                  {period.summary?.projectedTotal.toFixed(1)} kWh
                </strong>
              </div>
            </div>
          </div>
        ) : (
          // Editing Form
          <form onSubmit={handleUpdatePeriod} className="flex-1 flex flex-col md:flex-row items-end gap-3">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
              <div>
                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                  Billing Period Label
                </label>
                <input
                  type="text"
                  required
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:text-white"
                />
              </div>
              
              <div>
                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                  Subsidy Cap (kWh)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={newSubsidy}
                  onChange={(e) => setNewSubsidy(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-dark-border/60 bg-transparent text-sm focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 dark:text-white"
                />
              </div>
            </div>

            <div className="flex gap-2 w-full md:w-auto">
              <button
                type="button"
                onClick={() => setIsEditingPeriod(false)}
                className="flex-1 md:flex-none p-2.5 rounded-xl border border-slate-200 dark:border-dark-border/50 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-dark-hover transition-colors"
              >
                <X size={18} />
              </button>
              <button
                type="submit"
                className="flex-1 md:flex-none px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-brand-600 to-brand-500 hover:shadow-md transition-all flex items-center justify-center gap-1.5"
              >
                <Save size={16} />
                Save
              </button>
            </div>
          </form>
        )}

        {!isEditingPeriod && (
          <button
            onClick={() => setIsEditingPeriod(true)}
            className="self-start md:self-center p-3 rounded-2xl border border-slate-200 dark:border-dark-border/50 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-dark-hover transition-colors shadow-sm"
            title="Edit period settings"
          >
            <Settings size={18} />
          </button>
        )}
      </div>

      {/* Logs Table Section */}
      <div className="glass-panel rounded-3xl border border-slate-200/50 dark:border-dark-border/50 shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 md:p-5 border-b border-slate-100 dark:border-dark-border/30 flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Daily Readings Log
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Italic rows indicate automatically estimated gap segments.
            </p>
          </div>

          {/* Sort Toggler */}
          <button
            onClick={() => setSortAscending(!sortAscending)}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-dark-border/50 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-dark-hover transition-colors"
          >
            Sort by Date: {sortAscending ? 'Oldest First' : 'Newest First'}
          </button>
        </div>

        {/* Responsive Table wrapper */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-dark-hover/30 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-dark-border/20">
                <th className="py-3 px-5 text-center">Day #</th>
                <th className="py-3 px-5">Date</th>
                <th className="py-3 px-5 text-right">Expected (kWh)</th>
                <th className="py-3 px-5 text-right">Meter Value (kWh)</th>
                <th className="py-3 px-5 text-right">Total Used</th>
                <th className="py-3 px-5 text-right">Difference</th>
                <th className="py-3 px-5 text-center">Source / Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentRows.map((row) => {
                const isEditing = editingReadingId === row._id;
                const isOverBudget = row.difference < 0;
                
                return (
                  <tr
                    key={row.dayNumber}
                    className={`border-b border-slate-100/50 dark:border-dark-border/10 text-xs md:text-sm transition-colors hover:bg-slate-50/30 dark:hover:bg-dark-hover/10 ${
                      row.isEstimated 
                        ? 'italic text-slate-400 dark:text-slate-500 border-dashed border-slate-200 dark:border-dark-border/30' 
                        : 'font-semibold text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {/* Day Number */}
                    <td className="py-3.5 px-5 text-center font-bold text-[10px] text-slate-400 uppercase tracking-wider">
                      Day {row.dayNumber}
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-5">
                      {formatDate(row.date)}
                    </td>

                    {/* Expected by Day */}
                    <td className="py-3.5 px-5 text-right font-medium text-slate-500 dark:text-slate-400">
                      {row.expectedByDay.toFixed(1)} kWh
                    </td>

                    {/* Meter Reading (value) */}
                    <td className="py-3.5 px-5 text-right">
                      {row.isEstimated ? (
                        <span>{row.meterReading.toFixed(1)}</span>
                      ) : isEditing ? (
                        <input
                          type="number"
                          step="0.1"
                          value={editReadingValue}
                          onChange={(e) => setEditReadingValue(e.target.value)}
                          className="px-2 py-1 w-24 rounded border border-brand-500 bg-transparent text-right outline-none dark:text-white"
                        />
                      ) : (
                        <span className="font-bold text-slate-800 dark:text-white">
                          {row.meterReading.toFixed(1)}
                        </span>
                      )}
                    </td>

                    {/* Total Used */}
                    <td className="py-3.5 px-5 text-right text-slate-600 dark:text-slate-300">
                      {row.totalUsed.toFixed(1)} kWh
                    </td>

                    {/* Difference */}
                    <td className={`py-3.5 px-5 text-right font-bold ${
                      isOverBudget 
                        ? 'text-orange-600 dark:text-orange-400' 
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}>
                      <span className="flex items-center justify-end gap-1">
                        {isOverBudget ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                        {isOverBudget ? '+' : '-'}
                        {Math.abs(row.difference).toFixed(1)} kWh
                      </span>
                    </td>

                    {/* Actions / Estimates tag */}
                    <td className="py-3.5 px-5 text-center">
                      {row.isEstimated ? (
                        <span className="text-[10px] font-bold tracking-wider px-2 py-0.5 rounded bg-slate-100 dark:bg-dark-hover text-slate-400 dark:text-slate-500 uppercase select-none">
                          Estimated
                        </span>
                      ) : (
                        <div className="flex items-center justify-center gap-1">
                          {isEditing ? (
                            <>
                              <button
                                onClick={() => saveEditReading(row._id)}
                                className="p-1 rounded bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-500 hover:scale-105"
                                title="Save change"
                              >
                                <Save size={14} />
                              </button>
                              <button
                                onClick={cancelEditReading}
                                className="p-1 rounded bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400 hover:scale-105"
                                title="Cancel"
                              >
                                <X size={14} />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => startEditReading(row)}
                                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-dark-hover text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                title="Edit value"
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                onClick={() => handleDeleteReading(row._id)}
                                className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/20 text-slate-400 hover:text-red-500"
                                title="Remove log"
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination navigation controls */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 dark:border-dark-border/20 flex items-center justify-between">
            <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
              Showing page {currentPage} of {totalPages}
            </span>

            <div className="flex gap-1.5">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-dark-border/50 text-slate-500 hover:bg-slate-50 dark:hover:bg-dark-hover disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-dark-border/50 text-slate-500 hover:bg-slate-50 dark:hover:bg-dark-hover disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default PeriodDetail;
