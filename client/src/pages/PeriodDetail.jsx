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
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 size={32} className="animate-spin text-meter-green" />
        <span className="text-sm font-bold font-orbitron text-meter-text-dim tracking-wider uppercase">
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
          className="flex items-center gap-1.5 text-xs font-bold text-meter-text-dim hover:text-meter-green transition-colors uppercase tracking-wider"
        >
          <ArrowLeft size={14} />
          Back to Dashboard
        </Link>
        
        <button
          onClick={handleDeletePeriod}
          className="flex items-center gap-1.5 text-xs font-bold text-meter-red hover:text-red-400 transition-colors uppercase tracking-wider"
        >
          <Trash2 size={14} />
          Delete Period
        </button>
      </div>

      {/* Period Configuration Banner */}
      <div className="glass-panel p-5 md:p-6 rounded-2xl border border-meter-border shadow-md flex flex-col md:flex-row items-stretch justify-between gap-5 relative overflow-hidden">
        {/* Subtle green top border */}
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-meter-green/50 to-transparent" />

        {!isEditingPeriod ? (
          <div className="flex-1 flex flex-col justify-between z-10">
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-xl md:text-2xl font-bold font-orbitron text-white text-glow-green">
                  {period.label}
                </h2>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border tracking-widest ${statusColors.badge}`}>
                  {period.summary?.status}
                </span>
              </div>
              <p className="text-xs text-meter-text-dim mt-2">
                Started on {formatDate(period.startDate)} • Baseline: <span className="font-lcd">{period.startReading}</span> kWh • Average Cap: <span className="font-lcd">{period.dailyAvg.toFixed(2)}</span> kWh/day
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mt-5 md:max-w-md">
              <div className="p-3 bg-meter-surface rounded-xl border border-meter-border/50 text-center">
                <span className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block mb-1">
                  Subsidy Cap
                </span>
                <strong className="text-sm font-bold text-white font-lcd tracking-wide">
                  {period.subsidyKwh} kWh
                </strong>
              </div>
              <div className="p-3 bg-meter-surface rounded-xl border border-meter-border/50 text-center">
                <span className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block mb-1">
                  Projected EOM
                </span>
                <strong className={`text-sm font-bold font-lcd tracking-wide ${
                  period.summary?.projectedTotal > period.subsidyKwh 
                    ? 'text-meter-red text-glow-red' 
                    : 'text-meter-cyan'
                }`}>
                  {period.summary?.projectedTotal.toFixed(1)} kWh
                </strong>
              </div>
            </div>
          </div>
        ) : (
          // Editing Form
          <form onSubmit={handleUpdatePeriod} className="flex-1 flex flex-col md:flex-row items-end gap-4 z-10">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
              <div>
                <label className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                  Billing Period Label
                </label>
                <input
                  type="text"
                  required
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  className="meter-input"
                />
              </div>
              
              <div>
                <label className="text-[10px] font-bold text-meter-text-dim uppercase tracking-wider block mb-1.5">
                  Subsidy Cap (kWh)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={newSubsidy}
                  onChange={(e) => setNewSubsidy(e.target.value)}
                  className="meter-input font-lcd tracking-wider"
                />
              </div>
            </div>

            <div className="flex gap-2 w-full md:w-auto">
              <button
                type="button"
                onClick={() => setIsEditingPeriod(false)}
                className="flex-1 md:flex-none p-3 rounded-xl border border-meter-border text-meter-text-dim hover:text-white hover:bg-meter-surface transition-colors"
              >
                <X size={20} />
              </button>
              <button
                type="submit"
                className="flex-1 md:flex-none meter-btn-primary flex items-center justify-center gap-1.5"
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
            className="self-start md:self-center p-3 rounded-xl border border-meter-border/50 text-meter-text-dim hover:text-white hover:bg-meter-surface transition-colors z-10"
            title="Edit period settings"
          >
            <Settings size={20} />
          </button>
        )}
      </div>

      {/* Logs Table Section */}
      <div className="glass-panel rounded-2xl border border-meter-border overflow-hidden flex flex-col">
        <div className="p-4 md:p-5 border-b border-meter-border/50 flex items-center justify-between flex-wrap gap-3 bg-meter-surface">
          <div>
            <h3 className="text-base font-bold font-orbitron text-white tracking-wide">
              Daily Readings Log
            </h3>
            <p className="text-xs text-meter-text-dim mt-0.5">
              Italic rows indicate automatically estimated gap segments.
            </p>
          </div>

          {/* Sort Toggler */}
          <button
            onClick={() => setSortAscending(!sortAscending)}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-meter-border text-meter-text hover:bg-meter-surface transition-colors"
          >
            Sort by Date: {sortAscending ? 'Oldest First' : 'Newest First'}
          </button>
        </div>

        {/* Responsive Table wrapper */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left border-collapse">
            <thead>
              <tr className="bg-meter-dark/50 text-[11px] font-bold text-meter-text-dim uppercase tracking-wider border-b border-meter-border">
                <th className="py-4 px-5 text-center w-20">Day #</th>
                <th className="py-4 px-5 w-32">Date</th>
                <th className="py-4 px-5 text-right">Expected (kWh)</th>
                <th className="py-4 px-5 text-right w-40">Meter Value (kWh)</th>
                <th className="py-4 px-5 text-right">Total Used</th>
                <th className="py-4 px-5 text-right">Difference</th>
                <th className="py-4 px-5 text-center w-28">Source / Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentRows.map((row) => {
                const isEditing = editingReadingId === row._id;
                const isOverBudget = row.difference < 0;
                
                return (
                  <tr
                    key={row.dayNumber}
                    className={`border-b border-meter-border/30 text-xs md:text-sm transition-colors hover:bg-meter-surface ${
                      row.isEstimated 
                        ? 'italic text-meter-text-dim border-dashed border-meter-border/60' 
                        : 'font-semibold text-meter-text'
                    }`}
                  >
                    {/* Day Number */}
                    <td className="py-4 px-5 text-center font-bold text-[10px] text-meter-text-dim uppercase tracking-wider">
                      Day {row.dayNumber}
                    </td>

                    {/* Date */}
                    <td className="py-4 px-5 font-medium">
                      {formatDate(row.date)}
                    </td>

                    {/* Expected by Day */}
                    <td className="py-4 px-5 text-right font-lcd text-meter-text-dim">
                      {row.expectedByDay.toFixed(1)} kWh
                    </td>

                    {/* Meter Reading (value) */}
                    <td className="py-4 px-5 text-right">
                      {row.isEstimated ? (
                        <span className="font-lcd tracking-wide">{row.meterReading.toFixed(1)}</span>
                      ) : isEditing ? (
                        <input
                          type="number"
                          step="0.1"
                          value={editReadingValue}
                          onChange={(e) => setEditReadingValue(e.target.value)}
                          className="px-2 py-1 w-24 rounded border border-meter-green/50 bg-meter-black text-right outline-none text-white font-lcd focus:border-meter-green focus:shadow-[0_0_10px_rgba(0,255,136,0.2)]"
                        />
                      ) : (
                        <span className="font-bold text-meter-green text-glow-green font-lcd text-[15px] tracking-wide">
                          {row.meterReading.toFixed(1)}
                        </span>
                      )}
                    </td>

                    {/* Total Used */}
                    <td className="py-4 px-5 text-right text-meter-text font-lcd">
                      {row.totalUsed.toFixed(1)} kWh
                    </td>

                    {/* Difference */}
                    <td className={`py-4 px-5 text-right font-bold ${
                      isOverBudget 
                        ? 'text-meter-red' 
                        : 'text-meter-green'
                    }`}>
                      <span className="flex items-center justify-end gap-1 font-lcd text-sm">
                        {isOverBudget ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                        {isOverBudget ? '+' : '-'}
                        {Math.abs(row.difference).toFixed(1)} kWh
                      </span>
                    </td>

                    {/* Actions / Estimates tag */}
                    <td className="py-4 px-5 text-center">
                      {row.isEstimated ? (
                        <span className="text-[9px] font-bold tracking-wider px-2 py-1 rounded bg-meter-surface border border-meter-border text-meter-text-dim uppercase select-none">
                          Estimated
                        </span>
                      ) : (
                        <div className="flex items-center justify-center gap-2">
                          {isEditing ? (
                            <>
                              <button
                                onClick={() => saveEditReading(row._id)}
                                className="p-1.5 rounded-lg bg-meter-green-muted text-meter-green border border-meter-green/20 hover:scale-105"
                                title="Save change"
                              >
                                <Save size={14} />
                              </button>
                              <button
                                onClick={cancelEditReading}
                                className="p-1.5 rounded-lg bg-red-950/30 text-meter-red border border-red-900/40 hover:scale-105"
                                title="Cancel"
                              >
                                <X size={14} />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => startEditReading(row)}
                                className="p-1.5 rounded-lg hover:bg-meter-surface border border-transparent hover:border-meter-border text-meter-text-dim hover:text-white transition-colors"
                                title="Edit value"
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                onClick={() => handleDeleteReading(row._id)}
                                className="p-1.5 rounded-lg hover:bg-red-950/20 border border-transparent hover:border-red-900/30 text-meter-text-dim hover:text-meter-red transition-colors"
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
          <div className="p-4 border-t border-meter-border/50 flex items-center justify-between bg-meter-surface">
            <span className="text-xs text-meter-text-dim font-medium">
              Showing page {currentPage} of {totalPages}
            </span>

            <div className="flex gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                className="p-2 rounded-lg border border-meter-border text-meter-text hover:bg-meter-black disabled:opacity-40 transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
                className="p-2 rounded-lg border border-meter-border text-meter-text hover:bg-meter-black disabled:opacity-40 transition-colors"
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
