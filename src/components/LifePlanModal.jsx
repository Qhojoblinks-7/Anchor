import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  LIFE_PLAN_AREAS,
  LIFE_PLAN_HORIZONS,
  LIFE_PLAN_OWNERS,
} from '../data/seedData.js';

const STATUS_OPTIONS = [
  { value: 'exploring', label: 'Exploring' },
  { value: 'active', label: 'Active' },
  { value: 'achieved', label: 'Achieved' },
];

export default function LifePlanModal({ isOpen, initialPlan, onClose, onSave }) {
  const isEditing = Boolean(initialPlan && initialPlan.id);

  const [title, setTitle] = useState('');
  const [area, setArea] = useState('Home & Living');
  const [horizon, setHorizon] = useState('This Season');
  const [ownerLabel, setOwnerLabel] = useState('Together');
  const [status, setStatus] = useState('exploring');
  const [whyItMatters, setWhyItMatters] = useState('');
  const [nextStep, setNextStep] = useState('');
  const [partnerNote, setPartnerNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTitle(initialPlan?.title || '');
    setArea(
      initialPlan?.area && LIFE_PLAN_AREAS.includes(initialPlan.area)
        ? initialPlan.area
        : 'Home & Living'
    );
    setHorizon(
      initialPlan?.horizon && LIFE_PLAN_HORIZONS.includes(initialPlan.horizon)
        ? initialPlan.horizon
        : 'This Season'
    );
    setOwnerLabel(
      initialPlan?.ownerLabel && LIFE_PLAN_OWNERS.includes(initialPlan.ownerLabel)
        ? initialPlan.ownerLabel
        : 'Together'
    );
    setStatus(initialPlan?.status || 'exploring');
    setWhyItMatters(initialPlan?.whyItMatters || '');
    setNextStep(initialPlan?.nextStep || '');
    setPartnerNote(initialPlan?.partnerNote || '');
  }, [isOpen, initialPlan]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: initialPlan?.id || null,
      title: title.trim(),
      area,
      horizon,
      ownerLabel,
      status,
      whyItMatters: whyItMatters.trim(),
      nextStep: nextStep.trim(),
      partnerNote: partnerNote.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lifeplan-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/[0.1] bg-[#111114] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/15 sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 id="lifeplan-modal-title" className="font-display text-lg font-semibold text-[#f4f4f5]">
              {isEditing ? 'Edit Life Plan' : 'New Shared Life Plan'}
            </h2>
            <p className="text-xs leading-relaxed text-[#a1a1aa]">
              Shape big hopes into calm, shared steps—without rushing or pressure.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="plan-title" className="block text-xs font-medium text-[#a1a1aa]">
              What do you want to build, plan, or protect?
            </label>
            <input
              id="plan-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Plan a slow two-week trip next autumn"
              className="w-full rounded-lg border border-white/[0.1] bg-[#09090b] px-3.5 py-2.5 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="plan-area" className="block text-xs font-medium text-[#a1a1aa]">
                Life area
              </label>
              <select
                id="plan-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full rounded-lg border border-white/[0.1] bg-[#09090b] px-3 py-2 text-xs text-[#f4f4f5] focus:border-white/25 focus:outline-none"
              >
                {LIFE_PLAN_AREAS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="plan-horizon" className="block text-xs font-medium text-[#a1a1aa]">
                Horizon
              </label>
              <select
                id="plan-horizon"
                value={horizon}
                onChange={(e) => setHorizon(e.target.value)}
                className="w-full rounded-lg border border-white/[0.1] bg-[#09090b] px-3 py-2 text-xs text-[#f4f4f5] focus:border-white/25 focus:outline-none"
              >
                {LIFE_PLAN_HORIZONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="plan-owner" className="block text-xs font-medium text-[#a1a1aa]">
                Leading it
              </label>
              <select
                id="plan-owner"
                value={ownerLabel}
                onChange={(e) => setOwnerLabel(e.target.value)}
                className="w-full rounded-lg border border-white/[0.1] bg-[#09090b] px-3 py-2 text-xs text-[#f4f4f5] focus:border-white/25 focus:outline-none"
              >
                {LIFE_PLAN_OWNERS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#a1a1aa]">Stage</span>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((opt) => {
                const active = status === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStatus(opt.value)}
                    className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-amber-400/20 text-amber-200'
                        : 'bg-[#09090b] text-[#a1a1aa] hover:bg-[#1a1a20] hover:text-[#f4f4f5]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="plan-why" className="block text-xs font-medium text-[#a1a1aa]">
              Why this matters to both of you (optional)
            </label>
            <textarea
              id="plan-why"
              rows={2}
              value={whyItMatters}
              onChange={(e) => setWhyItMatters(e.target.value)}
              placeholder="e.g., Gives us real rest to look forward to after busy spring months."
              className="w-full rounded-lg border border-white/[0.1] bg-[#09090b] px-3.5 py-2 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="plan-step" className="block text-xs font-medium text-[#a1a1aa]">
              Smallest next step together (optional)
            </label>
            <input
              id="plan-step"
              type="text"
              value={nextStep}
              onChange={(e) => setNextStep(e.target.value)}
              placeholder="e.g., Shortlist 2 regions over Sunday coffee"
              className="w-full rounded-lg border border-white/[0.1] bg-[#09090b] px-3.5 py-2 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="plan-note" className="block text-xs font-medium text-[#a1a1aa]">
              Shared note or reminder (optional)
            </label>
            <input
              id="plan-note"
              type="text"
              value={partnerNote}
              onChange={(e) => setPartnerNote(e.target.value)}
              placeholder="e.g., No rigid itinerary—just somewhere quiet near water"
              className="w-full rounded-lg border border-white/[0.1] bg-[#09090b] px-3.5 py-2 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-full px-4 py-2 text-xs font-medium text-[#a1a1aa] transition-colors hover:bg-white/[0.05] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-full bg-gradient-to-r from-amber-400/90 via-orange-400/90 to-amber-300/90 px-5 py-2 text-xs font-semibold text-[#050507] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            >
              {isEditing ? 'Save Changes' : 'Save Life Plan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
