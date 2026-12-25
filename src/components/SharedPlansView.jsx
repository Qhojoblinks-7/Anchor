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
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { LIFE_PLAN_HORIZONS, SEED_DATA } from '../data/seedData.js';

export default function SharedPlansView({
  isCloudMode,
  user,
  onSignIn,
  spaceId,
  spaceInfo,
  spaceMembers,
  spaceLoading,
  plans,
  onRefreshSpace,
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
  const [expandedPlanId, setExpandedPlanId] = useState(null);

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

  if (isCloudMode && spaceId && spaceLoading) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-2xl border border-white/[0.08] bg-[#111114] animate-pulse" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-40 rounded-2xl border border-white/[0.08] bg-[#111114] animate-pulse" />
          <div className="h-40 rounded-2xl border border-white/[0.08] bg-[#111114] animate-pulse" />
        </div>
      </div>
    );
  }

  // Signed in, not paired yet
  if (isCloudMode && !spaceId) {
    return (
      <div className="mx-auto max-w-lg space-y-5">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#f4f4f5]">
            Shared Plans
          </h1>
          <p className="text-xs text-[#a1a1aa]">
            Create a private 2-person space or join your partner with an invite code.
          </p>
        </div>

        <div className="inline-flex rounded-full bg-[#111114] p-1" role="group" aria-label="Space setup mode">
          <button
            type="button"
            onClick={() => {
              setSetupMode('create');
              setSpaceActionError('');
            }}
            className={`min-h-[36px] rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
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
            className={`min-h-[36px] rounded-full px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              setupMode === 'join'
                ? 'bg-white/[0.12] text-[#f4f4f5]'
                : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
            }`}
          >
            Join with Code
          </button>
        </div>

        {spaceActionError && (
          <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-200">
            {spaceActionError}
          </div>
        )}

        {setupMode === 'create' ? (
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="space-y-3">
              <div className="space-y-1">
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

              <div className="space-y-1">
                <label htmlFor="creator-name-input" className="block text-xs font-medium text-[#a1a1aa]">
                  Your name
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
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-gradient-to-r from-amber-400/90 via-orange-400/90 to-amber-300/90 px-5 py-2 text-xs font-semibold text-[#050507] transition-opacity hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
            >
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              <span>{spaceActionPending ? 'Creating...' : 'Create Space'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleJoinSubmit} className="space-y-4">
            <div className="space-y-3">
              <div className="space-y-1">
                <label htmlFor="invite-code-input" className="block text-xs font-medium text-[#a1a1aa]">
                  Invite code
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

              <div className="space-y-1">
                <label htmlFor="join-name-input" className="block text-xs font-medium text-[#a1a1aa]">
                  Your name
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
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#f4f4f5] px-5 py-2 text-xs font-semibold text-[#050507] transition-colors hover:bg-amber-200 disabled:opacity-50 whitespace-nowrap"
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              <span>{spaceActionPending ? 'Joining...' : 'Join Space'}</span>
            </button>
          </form>
        )}
      </div>
    );
  }

  const memberNames = spaceMembers.map((m) => m.displayName).filter(Boolean);
  const partnerJoined = spaceMembers.length >= 2;

  return (
    <div className="space-y-5">
      {/* Header */}
      {isCloudMode && spaceInfo ? (
        <section className="rounded-2xl border border-white/[0.08] bg-[#111114] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#71717a]">
                <span className="font-medium text-amber-200/90">Shared Space</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#a1a1aa]">
                  {memberNames.length > 0 ? memberNames.join(' & ') : 'Just you'}
                </span>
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
                    className="rounded-full border border-white/[0.15] bg-[#09090b] px-3.5 py-1 text-sm font-semibold text-[#f4f4f5] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="min-h-[34px] rounded-full bg-[#f4f4f5] px-3.5 py-1 text-xs font-semibold text-[#050507]"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingSpaceName(false)}
                    className="min-h-[34px] rounded-full px-2.5 py-1 text-xs text-[#a1a1aa] hover:text-[#f4f4f5]"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-1.5">
                  <h1 className="font-display text-xl font-semibold tracking-tight text-[#f4f4f5]">
                    {spaceInfo.name}
                  </h1>
                  <button
                    type="button"
                    onClick={() => {
                      setSpaceNameDraft(spaceInfo.name);
                      setEditingSpaceName(true);
                    }}
                    aria-label="Rename shared space"
                    className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-full text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {!partnerJoined && spaceInfo.inviteCode && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-xs text-[#71717a]">Invite:</span>
                  <code className="font-mono-num rounded-full bg-[#09090b] px-2.5 py-0.5 text-xs font-medium tracking-wider text-amber-200">
                    {spaceInfo.inviteCode}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    aria-label="Copy invite code"
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-0.5 text-xs text-[#d4d4d8] hover:bg-white/[0.12]"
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
                    aria-label="Rotate invite code"
                    title="New invite code"
                    className="flex min-h-[30px] min-w-[30px] items-center justify-center rounded-full text-[#71717a] hover:bg-white/[0.06] hover:text-[#f4f4f5]"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-center">
              {onRefreshSpace && (
                <button
                  type="button"
                  onClick={onRefreshSpace}
                  aria-label="Sync partner updates"
                  title="Sync updates"
                  className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full bg-white/[0.06] text-[#a1a1aa] transition-colors hover:bg-white/[0.12] hover:text-[#f4f4f5]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={onOpenNewPlan}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#f4f4f5] px-4 py-1.5 text-xs font-semibold text-[#050507] transition-colors hover:bg-amber-200 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Plan</span>
              </button>

              {confirmLeave ? (
                <div className="inline-flex items-center gap-1 rounded-full bg-[#09090b] px-2.5 py-1">
                  <button
                    type="button"
                    onClick={() => {
                      onLeaveSpace();
                      setConfirmLeave(false);
                    }}
                    className="rounded-full px-2 py-0.5 text-xs font-semibold text-amber-200 hover:bg-white/[0.08]"
                  >
                    Leave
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
                  aria-label="Leave shared space"
                  title="Leave space"
                  className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full bg-white/[0.06] text-[#a1a1aa] transition-colors hover:bg-white/[0.12] hover:text-[#f4f4f5]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </section>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#f4f4f5]">
              Shared Plans
            </h1>
            <p className="text-xs text-[#71717a]">
              Local draft · sign in when ready to invite your partner
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSignIn}
              className="min-h-[38px] rounded-full bg-white/[0.07] px-3.5 py-1.5 text-xs font-medium text-[#f4f4f5] transition-colors hover:bg-white/[0.13] whitespace-nowrap"
            >
              Sign in to Share
            </button>
            <button
              type="button"
              onClick={onOpenNewPlan}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#f4f4f5] px-4 py-1.5 text-xs font-semibold text-[#050507] transition-colors hover:bg-amber-200 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Plan</span>
            </button>
          </div>
        </div>
      )}

      {/* Horizon & Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-full bg-[#111114] p-1" role="group" aria-label="Filter plans by status">
          <button
            type="button"
            onClick={() => setStatusFilter('open')}
            className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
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
            className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
              statusFilter === 'achieved'
                ? 'bg-emerald-400/20 text-emerald-200'
                : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
            }`}
          >
            Achieved
          </button>
        </div>

        <label htmlFor="horizon-filter-select" className="sr-only">
          Filter by horizon
        </label>
        <select
          id="horizon-filter-select"
          value={horizonFilter}
          onChange={(e) => setHorizonFilter(e.target.value)}
          className="min-h-[38px] rounded-full border border-white/[0.08] bg-[#111114] px-3.5 py-1.5 text-xs font-medium text-[#d4d4d8] focus:border-white/25 focus:outline-none"
        >
          <option value="All">All horizons</option>
          {LIFE_PLAN_HORIZONS.map((horizon) => (
            <option key={horizon} value={horizon}>
              {horizon}
            </option>
          ))}
        </select>
      </div>

      {/* Plans Grid */}
      {filteredPlans.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-8 text-center space-y-3">
          <p className="text-sm font-medium text-[#f4f4f5]">
            {plans.length === 0 ? 'No shared plans yet' : 'No plans match this filter'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenNewPlan}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#f4f4f5] px-4 py-1.5 text-xs font-semibold text-[#050507] hover:bg-amber-200 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add First Plan</span>
            </button>
            {plans.length === 0 && (
              <button
                type="button"
                onClick={() => onLoadStarterPlans(SEED_DATA.sharedPlans)}
                className="min-h-[38px] rounded-full bg-white/[0.07] px-4 py-1.5 text-xs font-medium text-[#d4d4d8] hover:bg-white/[0.12] hover:text-[#f4f4f5] whitespace-nowrap"
              >
                Load Starter Ideas
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredPlans.map((plan) => {
            const hasExtra = Boolean(plan.whyItMatters || plan.partnerNote);
            const isExpanded = expandedPlanId === plan.id;

            return (
              <article
                key={plan.id}
                className={`rounded-2xl border bg-[#111114] p-4 sm:p-5 transition-colors hover:bg-[#16161b] ${
                  plan.status === 'achieved' ? 'border-emerald-400/25' : 'border-white/[0.08]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#71717a]">
                      <span className="font-medium text-amber-200/90">{plan.horizon}</span>
                      <span aria-hidden="true">·</span>
                      <span>{plan.area}</span>
                      {plan.ownerLabel && plan.ownerLabel !== 'Together' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{plan.ownerLabel}</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-base font-semibold leading-snug text-[#f4f4f5]">
                      {plan.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0 -mr-1.5 -mt-1">
                    <button
                      type="button"
                      onClick={() => onEditPlan(plan)}
                      aria-label={`Edit "${plan.title}"`}
                      title="Edit"
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {confirmDeleteId === plan.id ? (
                      <div className="flex items-center gap-1 pl-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeletePlan(plan.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[32px] rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium text-[#f4f4f5] hover:bg-white/25 whitespace-nowrap"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[32px] rounded-full px-2 py-1 text-xs text-[#71717a] hover:text-[#f4f4f5]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(plan.id)}
                        aria-label={`Delete "${plan.title}"`}
                        title="Delete"
                        className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-[#71717a] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {plan.nextStep && (
                  <p className="mt-2 text-xs leading-relaxed text-[#d4d4d8]">
                    <span className="text-[#71717a]">Next: </span>
                    {plan.nextStep}
                  </p>
                )}

                {isExpanded && hasExtra && (
                  <div className="mt-2.5 space-y-1.5 border-t border-white/[0.06] pt-2.5">
                    {plan.whyItMatters && (
                      <p className="text-xs leading-relaxed text-[#a1a1aa]">
                        {plan.whyItMatters}
                      </p>
                    )}
                    {plan.partnerNote && (
                      <p className="text-xs italic leading-relaxed text-[#71717a]">
                        Note: {plan.partnerNote}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    {plan.status !== 'achieved' ? (
                      <button
                        type="button"
                        onClick={() => onChangePlanStatus(plan, 'achieved')}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-white/[0.06] px-3 py-1 text-xs font-medium text-[#d4d4d8] transition-colors hover:bg-emerald-400/15 hover:text-emerald-200 whitespace-nowrap"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>Done</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onCelebrateWin(plan)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-400/25 whitespace-nowrap"
                      >
                        <span>Log as Win</span>
                      </button>
                    )}

                    {plan.status !== 'achieved' && (
                      <button
                        type="button"
                        onClick={() => onSendStepToTasks(plan)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[#a1a1aa] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f5] whitespace-nowrap"
                      >
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        <span>To Tasks</span>
                      </button>
                    )}
                  </div>

                  {hasExtra && (
                    <button
                      type="button"
                      onClick={() => setExpandedPlanId(isExpanded ? null : plan.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#71717a] transition-colors hover:text-[#f4f4f5]"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="h-3 w-3" aria-hidden="true" />
                          <span>Less</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3 w-3" aria-hidden="true" />
                          <span>Details</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
