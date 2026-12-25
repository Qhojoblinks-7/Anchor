import { useMemo, useState } from 'react';
import {
  Users,
  Plus,
  Copy,
  RefreshCw,
  Check,
  Pencil,
  Trash2,
  ArrowUpRight,
  LogOut,
  HeartHandshake,
} from 'lucide-react';
import { LIFE_PLAN_HORIZONS, SEED_DATA } from '../data/seedData.js';

const STATUS_LABELS = {
  exploring: 'Exploring',
  active: 'Active',
  achieved: 'Achieved',
};

export default function SharedPlansView({
  isCloudMode,
  user,
  onSignIn,
  spaceId,
  spaceInfo,
  spaceMembers,
  spaceLoading,
  plans,
  onCreateSpace,
  onJoinSpace,
  onRotateInvite,
  onRenameSpace,
  onLeaveSpace,
  onOpenNewPlan,
  onEditPlan,
  onChangePlanStatus,
  onDeletePlan,
  onSendStepToTasks,
  onCelebrateWin,
  onLoadStarterPlans,
}) {
  const [horizonFilter, setHorizonFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('open');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Create / Join forms (when signed in without a space yet)
  const [setupMode, setSetupMode] = useState('create');
  const [newSpaceName, setNewSpaceName] = useState('Our Life Plan');
  const [creatorName, setCreatorName] = useState(
    () => user?.displayName?.split(' ')[0] || ''
  );
  const [joinCode, setJoinCode] = useState('');
  const [joinName, setJoinName] = useState(
    () => user?.displayName?.split(' ')[0] || ''
  );
  const [spaceActionPending, setSpaceActionPending] = useState(false);
  const [spaceActionError, setSpaceActionError] = useState('');

  // Space header controls
  const [copiedCode, setCopiedCode] = useState(false);
  const [editingSpaceName, setEditingSpaceName] = useState(false);
  const [spaceNameDraft, setSpaceNameDraft] = useState('');
  const [confirmLeave, setConfirmLeave] = useState(false);

  const filteredPlans = useMemo(() => {
    return plans.filter((plan) => {
      if (statusFilter === 'open' && plan.status === 'achieved') return false;
      if (statusFilter === 'achieved' && plan.status !== 'achieved') return false;
      if (horizonFilter !== 'All' && plan.horizon !== horizonFilter) return false;
      return true;
    });
  }, [plans, horizonFilter, statusFilter]);

  const handleCopyInvite = async () => {
    if (!spaceInfo?.inviteCode) return;
    try {
      await navigator.clipboard.writeText(spaceInfo.inviteCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard fallback not critical
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setSpaceActionError('');
    setSpaceActionPending(true);
    try {
      await onCreateSpace({
        name: newSpaceName.trim() || 'Our Life Plan',
        displayName: creatorName.trim() || user?.displayName?.split(' ')[0] || 'Partner 1',
      });
    } catch (err) {
      setSpaceActionError(err?.message || 'Could not create shared space.');
    } finally {
      setSpaceActionPending(false);
    }
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    setSpaceActionError('');
    setSpaceActionPending(true);
    try {
      await onJoinSpace({
        inviteCode: joinCode.trim().toUpperCase(),
        displayName: joinName.trim() || user?.displayName?.split(' ')[0] || 'Partner 2',
      });
      setJoinCode('');
    } catch (err) {
      setSpaceActionError(err?.message || 'Could not join that space.');
    } finally {
      setSpaceActionPending(false);
    }
  };

  // Cloud mode: signed in, loading space
  if (isCloudMode && spaceId && spaceLoading) {
    return (
      <div className="space-y-6">
        <div className="h-28 rounded-2xl border border-white/[0.08] bg-[#111114] animate-pulse" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-48 rounded-2xl border border-white/[0.08] bg-[#111114] animate-pulse" />
          <div className="h-48 rounded-2xl border border-white/[0.08] bg-[#111114] animate-pulse" />
        </div>
      </div>
    );
  }

  // Cloud mode: signed in, not paired/created a shared space yet
  if (isCloudMode && !spaceId) {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#f4f4f5]">
            Shared Life Plans
          </h1>
          <p className="text-sm text-[#a1a1aa]">
            Optional private space for the two of you to align horizons and share gentle next steps.
          </p>
        </div>

        <div className="inline-flex rounded-full bg-[#111114] p-1" role="group" aria-label="Space setup mode">
          <button
            type="button"
            onClick={() => {
              setSetupMode('create');
              setSpaceActionError('');
            }}
            className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              setupMode === 'create'
                ? 'bg-white/[0.12] text-[#f4f4f5]'
                : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
            }`}
          >
            Start a Space
          </button>
          <button
            type="button"
            onClick={() => {
              setSetupMode('join');
              setSpaceActionError('');
            }}
            className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              setupMode === 'join'
                ? 'bg-white/[0.12] text-[#f4f4f5]'
                : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
            }`}
          >
            Join with Code
          </button>
        </div>

        {spaceActionError && (
          <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs text-amber-200">
            {spaceActionError}
          </div>
        )}

        {setupMode === 'create' ? (
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="space-name-input" className="block text-xs font-medium text-[#a1a1aa]">
                  Space name
                </label>
                <input
                  id="space-name-input"
                  type="text"
                  required
                  value={newSpaceName}
                  onChange={(e) => setNewSpaceName(e.target.value)}
                  placeholder="e.g., Our Life Plan"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#111114] px-4 py-2.5 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="creator-name-input" className="block text-xs font-medium text-[#a1a1aa]">
                  Your first name or nickname
                </label>
                <input
                  id="creator-name-input"
                  type="text"
                  required
                  value={creatorName}
                  onChange={(e) => setCreatorName(e.target.value)}
                  placeholder="e.g., Alex"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#111114] px-4 py-2.5 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={spaceActionPending}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gradient-to-r from-amber-400/90 via-orange-400/90 to-amber-300/90 px-5 py-2.5 text-xs font-semibold text-[#050507] transition-opacity hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              <span>{spaceActionPending ? 'Creating...' : 'Create Shared Space'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleJoinSubmit} className="space-y-4">
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="invite-code-input" className="block text-xs font-medium text-[#a1a1aa]">
                  Partner&apos;s 8-character invite code
                </label>
                <input
                  id="invite-code-input"
                  type="text"
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="e.g., ANCH84K2"
                  className="font-mono-num w-full rounded-xl border border-white/[0.08] bg-[#111114] px-4 py-2.5 text-sm uppercase tracking-wider text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="join-name-input" className="block text-xs font-medium text-[#a1a1aa]">
                  Your first name or nickname
                </label>
                <input
                  id="join-name-input"
                  type="text"
                  required
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  placeholder="e.g., Sam"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#111114] px-4 py-2.5 text-sm text-[#f4f4f5] placeholder-[#71717a] focus:border-white/25 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={spaceActionPending}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#f4f4f5] px-5 py-2.5 text-xs font-semibold text-[#050507] transition-colors hover:bg-amber-200 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              <span>{spaceActionPending ? 'Joining...' : 'Join Space'}</span>
            </button>
          </form>
        )}
      </div>
    );
  }

  // Either in a Cloud Shared Space OR drafting locally when signed out
  const memberNames = spaceMembers.map((m) => m.displayName).filter(Boolean);
  const partnerJoined = spaceMembers.length >= 2;

  return (
    <div className="space-y-6">
      {/* Header / Partner Banner */}
      {isCloudMode && spaceInfo ? (
        <section className="rounded-2xl p-[1px] bg-gradient-to-r from-amber-400/25 via-rose-400/15 to-teal-400/25">
          <div className="rounded-[15px] bg-gradient-to-br from-amber-500/[0.05] via-[#111114] to-teal-500/[0.05] p-5 sm:p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#a1a1aa]">
                  <span className="font-medium text-amber-200/90">Shared Partner Space</span>
                  <span className="text-[#71717a]" aria-hidden="true">·</span>
                  <span>
                    {memberNames.length > 0 ? memberNames.join(' & ') : 'Just you so far'}
                  </span>
                  {!partnerJoined && (
                    <>
                      <span className="text-[#71717a]" aria-hidden="true">·</span>
                      <span className="text-teal-200/90">Ready for your partner</span>
                    </>
                  )}
                </div>

                {editingSpaceName ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      onRenameSpace(spaceNameDraft);
                      setEditingSpaceName(false);
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={spaceNameDraft}
                      onChange={(e) => setSpaceNameDraft(e.target.value)}
                      className="rounded-full border border-white/[0.15] bg-[#09090b] px-4 py-1.5 text-base font-semibold text-[#f4f4f5] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[36px] rounded-full bg-[#f4f4f5] px-4 py-1.5 text-xs font-semibold text-[#050507] whitespace-nowrap shrink-0"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingSpaceName(false)}
                      className="min-h-[36px] rounded-full px-3 py-1.5 text-xs text-[#a1a1aa] hover:text-[#f4f4f5]"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-2">
                    <h1 className="font-display text-xl font-semibold tracking-tight text-[#f4f4f5] sm:text-2xl">
                      {spaceInfo.name}
                    </h1>
                    <button
                      type="button"
                      onClick={() => {
                        setSpaceNameDraft(spaceInfo.name);
                        setEditingSpaceName(true);
                      }}
                      aria-label="Rename shared space"
                      className="rounded-full p-2 text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {!partnerJoined && spaceInfo.inviteCode && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs text-[#a1a1aa]">Invite code:</span>
                    <code className="font-mono-num rounded-full bg-[#09090b] px-3 py-1 text-xs font-medium tracking-wider text-amber-200">
                      {spaceInfo.inviteCode}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyInvite}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-white/[0.07] px-3 py-1 text-xs font-medium text-[#d4d4d8] transition-colors hover:bg-white/[0.12] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRotateInvite(spaceInfo.inviteCode)}
                      title="Generate a new invite code"
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-full px-2.5 py-1 text-xs text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>New code</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 self-start">
                <button
                  type="button"
                  onClick={onOpenNewPlan}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#f4f4f5] px-4 py-2 text-xs font-semibold text-[#050507] transition-colors hover:bg-amber-200 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Life Plan</span>
                </button>

                {confirmLeave ? (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#09090b] px-3 py-1.5">
                    <span className="text-xs text-[#a1a1aa]">Leave space?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onLeaveSpace();
                        setConfirmLeave(false);
                      }}
                      className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-amber-200 hover:bg-white/[0.08]"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmLeave(false)}
                      className="rounded-full px-2 py-0.5 text-xs text-[#71717a] hover:text-[#f4f4f5]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmLeave(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-[#a1a1aa] transition-colors hover:bg-white/[0.11] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Leave</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#f4f4f5]">
              Shared Life Plans
            </h1>
            <p className="text-sm text-[#a1a1aa]">
              Draft plans you want to build with your life partner. Sign in with your Anchor account whenever you&apos;re ready to invite them and sync live.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSignIn}
              className="min-h-[40px] rounded-full bg-white/[0.07] px-4 py-2 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.13] whitespace-nowrap shrink-0"
            >
              Sign in to Invite Partner
            </button>
            <button
              type="button"
              onClick={onOpenNewPlan}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#f4f4f5] px-4 py-2 text-xs font-semibold text-[#050507] transition-colors hover:bg-amber-200 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Life Plan</span>
            </button>
          </div>
        </div>
      )}

      {/* Horizon & Status Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap" role="group" aria-label="Filter plans by horizon">
          {['All', ...LIFE_PLAN_HORIZONS].map((horizon) => {
            const active = horizonFilter === horizon;
            return (
              <button
                key={horizon}
                type="button"
                onClick={() => setHorizonFilter(horizon)}
                className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-medium transition-transform active:scale-[0.96] whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-400/20 text-amber-200'
                    : 'bg-[#111114] text-[#a1a1aa] hover:bg-[#1a1a20] hover:text-[#f4f4f5]'
                }`}
              >
                {horizon}
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1 self-start rounded-full bg-[#111114] p-1" role="group" aria-label="Filter plans by status">
          <button
            type="button"
            onClick={() => setStatusFilter('open')}
            className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-transform active:scale-[0.97] whitespace-nowrap shrink-0 ${
              statusFilter === 'open'
                ? 'bg-white/[0.12] text-[#f4f4f5]'
                : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
            }`}
          >
            In Progress
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('achieved')}
            className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-transform active:scale-[0.97] whitespace-nowrap shrink-0 ${
              statusFilter === 'achieved'
                ? 'bg-emerald-400/20 text-emerald-200'
                : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
            }`}
          >
            Achieved
          </button>
        </div>
      </div>

      {/* Plans Grid */}
      {filteredPlans.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-8 text-center space-y-3">
          <p className="text-sm font-medium text-[#f4f4f5]">
            {plans.length === 0
              ? 'No shared life plans yet'
              : 'No plans in this horizon right now'}
          </p>
          <p className="mx-auto max-w-md text-xs leading-relaxed text-[#a1a1aa]">
            Start with one intention—a weekend rhythm, a savings goal, or a rest trip—and give it one small next step together.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onOpenNewPlan}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#f4f4f5] px-5 py-2 text-xs font-semibold text-[#050507] hover:bg-amber-200 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add First Life Plan</span>
            </button>
            {plans.length === 0 && (
              <button
                type="button"
                onClick={() => onLoadStarterPlans(SEED_DATA.sharedPlans)}
                className="min-h-[40px] rounded-full bg-white/[0.07] px-4 py-2 text-xs font-medium text-[#d4d4d8] hover:bg-white/[0.12] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
              >
                Load 2 Starter Ideas
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredPlans.map((plan) => (
            <article
              key={plan.id}
              className={`flex flex-col justify-between rounded-2xl border bg-[#111114] p-5 transition-colors hover:bg-[#16161b] ${
                plan.status === 'achieved' ? 'border-emerald-400/25' : 'border-white/[0.08]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#71717a]">
                  <span className="font-medium text-amber-200/90">{plan.area}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#a1a1aa]">{plan.horizon}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#a1a1aa]">{plan.ownerLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      plan.status === 'achieved'
                        ? 'text-emerald-300'
                        : plan.status === 'active'
                          ? 'text-teal-200'
                          : 'text-[#a1a1aa]'
                    }
                  >
                    {STATUS_LABELS[plan.status] || 'Exploring'}
                  </span>
                </div>

                <h2 className="font-display text-base font-semibold leading-snug text-[#f4f4f5]">
                  {plan.title}
                </h2>

                {plan.whyItMatters && (
                  <p className="text-sm leading-relaxed text-[#a1a1aa]">
                    {plan.whyItMatters}
                  </p>
                )}

                {plan.nextStep && (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-[#71717a]">Next step together</p>
                    <p className="text-xs leading-relaxed text-[#e4e4e7]">
                      {plan.nextStep}
                    </p>
                  </div>
                )}

                {plan.partnerNote && (
                  <p className="text-xs italic leading-relaxed text-[#71717a]">
                    Note: {plan.partnerNote}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {plan.status !== 'achieved' ? (
                    <button
                      type="button"
                      onClick={() => onChangePlanStatus(plan, 'achieved')}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-white/[0.06] px-3 py-1 text-xs font-medium text-[#d4d4d8] transition-colors hover:bg-emerald-400/15 hover:text-emerald-200 whitespace-nowrap shrink-0"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark Achieved</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onCelebrateWin(plan)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-400/25 whitespace-nowrap shrink-0"
                    >
                      <span>Celebrate in Wins</span>
                    </button>
                  )}

                  {plan.status !== 'achieved' && (
                    <button
                      type="button"
                      onClick={() => onSendStepToTasks(plan)}
                      title="Add this plan's next step to your personal All Tasks queue"
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-[#a1a1aa] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add to My Tasks</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEditPlan(plan)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-[#a1a1aa] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  {confirmDeleteId === plan.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onDeletePlan(plan.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[34px] rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#f4f4f5] hover:bg-white/20 whitespace-nowrap shrink-0"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[34px] rounded-full px-2.5 py-1 text-xs text-[#71717a] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(plan.id)}
                      aria-label={`Delete "${plan.title}"`}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
