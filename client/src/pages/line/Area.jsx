import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Ban, CheckCircle2, MapPin, Plus, RefreshCw } from 'lucide-react';
import { useCreateLineAreaMutation, useGetLineAreasQuery, useToggleLineAreaMutation } from '~services/apiSlice';

export default function LineArea() {
  const navigate = useNavigate();
  const [areaName, setAreaName] = useState('');

  const { data: areasData, isLoading, refetch } = useGetLineAreasQuery();
  const [createLineArea, { isLoading: isSaving }] = useCreateLineAreaMutation();
  const [toggleLineArea] = useToggleLineAreaMutation();

  const areas = useMemo(() => {
    const raw = areasData?.data || areasData || [];
    return Array.isArray(raw) ? raw : [];
  }, [areasData]);

  const handleAddArea = async (e) => {
    e.preventDefault();
    const clean = areaName.trim();
    if (!clean) {
      toast.error('Please enter an area name.');
      return;
    }
    try {
      await createLineArea({ name: clean }).unwrap();
      setAreaName('');
      toast.success(`"${clean}" saved successfully.`);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to save area.');
    }
  };

  const handleToggle = async (item) => {
    try {
      await toggleLineArea(item.id).unwrap();
      toast.success(item.isActive ? `"${item.name}" disabled.` : `"${item.name}" enabled.`);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to update area.');
    }
  };

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs p-4 sm:p-5 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-600 dark:text-slate-300"
            title="Back"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="bg-gradient-to-br from-indigo-500 to-blue-600 p-2.5 rounded-xl text-white shadow-sm">
            <MapPin size={22} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100 leading-tight">
              Line Area
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm">
              Manage areas for address creation
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
            {areas.length} Areas
          </span>
          <button
            type="button"
            onClick={() => refetch()}
            className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors border border-slate-200 dark:border-slate-700"
            title="Refresh"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Add Area Form */}
      <form
        onSubmit={handleAddArea}
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs p-4 sm:p-5 border border-slate-200 dark:border-slate-800"
      >
        <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-2">
          Add New Area
        </label>
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={areaName}
            onChange={(e) => setAreaName(e.target.value)}
            placeholder="Enter Area Name"
            className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-sm px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
          >
            <Plus size={16} />
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>

      {/* Areas List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs p-4 sm:p-5 border border-slate-200 dark:border-slate-800">
        <h2 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-3">
          All Saved Areas ({areas.length})
        </h2>

        {isLoading ? (
          <p className="text-sm text-slate-500 py-6 text-center">Loading areas...</p>
        ) : areas.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">No areas saved yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {areas.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <MapPin size={16} className={item.isActive ? 'text-indigo-600' : 'text-slate-400'} />
                  <span
                    className={`text-sm font-semibold truncate ${
                      item.isActive ? 'text-slate-800 dark:text-slate-100' : 'text-slate-400 line-through'
                    }`}
                  >
                    {item.name}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggle(item)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    item.isActive
                      ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300'
                  }`}
                >
                  {item.isActive ? <Ban size={14} /> : <CheckCircle2 size={14} />}
                  {item.isActive ? 'Disable' : 'Enable'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
