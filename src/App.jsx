import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import TodayView from './components/TodayView.jsx';
import WinsLedgerView from './components/WinsLedgerView.jsx';
import AllTasksView from './components/AllTasksView.jsx';
import SharedPlansView from './components/SharedPlansView.jsx';
import AuthModal from './components/AuthModal.jsx';
import WinModal from './components/WinModal.jsx';
import LifePlanModal from './components/LifePlanModal.jsx';
import EveningWrapUpModal from './components/EveningWrapUpModal.jsx';
import QuickAddSheet from './components/QuickAddSheet.jsx';
import SettingsSheet from './components/SettingsSheet.jsx';
import RemindersSheet from './components/RemindersSheet.jsx';
import Toast from './components/Toast.jsx';
import OfflineIndicator from './components/OfflineIndicator.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import { useDailyReminders } from './hooks/useDailyReminders.js';
import { SEED_DATA, createId, getTodayDateString } from './data/seedData.js';
import {
  loadAppState,
  resetToDemoData,
  saveAppState,
  validateAndNormalizeState,
} from './utils/storage.js';
import {
  clearSessionToken,
  createCheckInApi,
  createLifePlanApi,
  createSharedSpaceApi,
  createTaskApi,
  createWinApi,
  deleteLifePlanApi,
  deleteTaskApi,
  deleteWinApi,
  fetchCurrentSession,
  fetchCurrentSpaceApi,
  fetchWorkspace,
  joinSharedSpaceApi,
  leaveSharedSpaceApi,
  loginAccount,
  logoutAccount,
  registerAccount,
  replaceWorkspaceApi,
  toggleWinPinApi,
  updateLifePlanApi,
  updateSharedSpaceApi,
  updateTaskApi,
  updateWinApi,
} from './utils/apiClient.js';
import { generateEmpatheticApproach } from './utils/empathyEngine.js';

function mapTaskCategoryToWinCategory(taskCategory) {
  if (taskCategory === 'Study') return 'Learning';
  if (taskCategory === 'Life') return 'Personal';
  return 'Shipped';
}

export default function App() {
  const [localAppState, setLocalAppState] = useState(() => loadAppState());
  const [cloudState, setCloudState] = useState({ wins: [], tasks: [], checkIns: [] });
  const [authReady] = useState(true);
  const [user, setUser] = useState(null);
  const [cloudLoading, setCloudLoading] = useState(false);

  // Shared partner space state
  const [activeSpaceId, setActiveSpaceId] = useState('');
  const [spaceInfo, setSpaceInfo] = useState(null);
  const [spaceMembers, setSpaceMembers] = useState([]);
  const [spacePlans, setSpacePlans] = useState([]);
  const [spaceLoading, setSpaceLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('today');
  const [selectedEnergy, setSelectedEnergy] = useState(() => {
    const latest = localAppState?.checkIns?.[0]?.energy;
    return typeof latest === 'number' ? latest : 3;
  });

  // Modals & Sheets
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [winModalOpen, setWinModalOpen] = useState(false);
  const [winModalDraft, setWinModalDraft] = useState(null);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planModalDraft, setPlanModalDraft] = useState(null);
  const [wrapUpOpen, setWrapUpOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [focusTask, setFocusTask] = useState(null);

  // Toast
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  // Persist local mode state
  useEffect(() => {
    saveAppState(localAppState);
  }, [localAppState]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((nextToast, durationMs = 5500) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(nextToast);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, durationMs);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  const resetCloudSessionState = useCallback(() => {
    clearSessionToken();
    setUser(null);
    setCloudState({ wins: [], tasks: [], checkIns: [] });
    setCloudLoading(false);
    setActiveSpaceId('');
    setSpaceInfo(null);
    setSpaceMembers([]);
    setSpacePlans([]);
    setSpaceLoading(false);
    setFocusTask(null);
  }, []);

  const applySpaceSnapshot = useCallback((spaceData) => {
    setActiveSpaceId(spaceData?.spaceId || '');
    setSpaceInfo(spaceData?.space || null);
    setSpaceMembers(Array.isArray(spaceData?.members) ? spaceData.members : []);
    setSpacePlans(Array.isArray(spaceData?.plans) ? spaceData.plans : []);
  }, []);

  const handleApiError = useCallback(
    (err, fallbackMessage = 'Unable to reach Anchor backend right now.') => {
      if (err?.status === 401) {
        resetCloudSessionState();
        showToast({ message: 'Session expired. Please sign in again.' }, 4500);
        return;
      }
      showToast({ message: err?.message || fallbackMessage }, 4500);
    },
    [resetCloudSessionState, showToast]
  );

  const loadAuthenticatedData = useCallback(async () => {
    setCloudLoading(true);
    setSpaceLoading(true);
    try {
      const [workspace, spaceData] = await Promise.all([
        fetchWorkspace(),
        fetchCurrentSpaceApi(),
      ]);
      setCloudState({
        wins: Array.isArray(workspace?.wins) ? workspace.wins : [],
        tasks: Array.isArray(workspace?.tasks) ? workspace.tasks : [],
        checkIns: Array.isArray(workspace?.checkIns) ? workspace.checkIns : [],
      });
      if (typeof workspace?.checkIns?.[0]?.energy === 'number') {
        setSelectedEnergy(workspace.checkIns[0].energy);
      }
      applySpaceSnapshot(spaceData);
    } finally {
      setCloudLoading(false);
      setSpaceLoading(false);
    }
  }, [applySpaceSnapshot]);

  // Restore persistent HttpOnly cookie session silently on load
  useEffect(() => {
    let active = true;
    fetchCurrentSession()
      .then((sessionUser) => {
        if (!active || !sessionUser) return;
        setUser(sessionUser);
        loadAuthenticatedData().catch(() => {
          if (active) resetCloudSessionState();
        });
      })
      .catch(() => {
        // Ignore silent session check failures
      });
    return () => {
      active = false;
    };
  }, [loadAuthenticatedData, resetCloudSessionState]);

  // Global Cmd/Ctrl + K Quick Jump shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleStartFocusTask = useCallback((task) => {
    setFocusTask(task);
    setActiveTab('today');
  }, []);

  const uid = user?.uid || null;
  const isCloudMode = Boolean(authReady && uid);
  const appState = isCloudMode ? cloudState : localAppState;
  const activeSharedPlans = isCloudMode ? spacePlans : localAppState.sharedPlans || [];

  const handleRefreshSpace = useCallback(async () => {
    if (!isCloudMode) return;
    try {
      const spaceData = await fetchCurrentSpaceApi();
      applySpaceSnapshot(spaceData);
    } catch (err) {
      handleApiError(err, 'Could not refresh shared space.');
    }
  }, [isCloudMode, applySpaceSnapshot, handleApiError]);

  useEffect(() => {
    if (!isCloudMode || activeTab !== 'shared') return;
    fetchCurrentSpaceApi()
      .then(applySpaceSnapshot)
      .catch(() => {
        // Silent background refresh when switching tabs
      });
  }, [isCloudMode, activeTab, applySpaceSnapshot]);

  const reminders = useDailyReminders({
    wins: appState.wins,
    tasks: appState.tasks,
    checkIns: appState.checkIns,
    onShowToast: showToast,
  });

  const handleTriggerReminderAction = useCallback(
    (slot) => {
      reminders.dismissDueReminder(slot);
      if (slot === 'wins') {
        setActiveTab('wins');
        return;
      }
      if (slot === 'evening') {
        setWrapUpOpen(true);
        return;
      }
      setActiveTab('today');
      setTimeout(() => {
        const blockerEl = document.getElementById('blocker-input');
        if (blockerEl) {
          blockerEl.focus();
          blockerEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 60);
    },
    [reminders]
  );

  // Open target view directly when launched from a push notification (?reminder=morning|wins|evening)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const reminderSlot = params.get('reminder');
      if (!reminderSlot) return;
      if (reminderSlot === 'wins') {
        setActiveTab('wins');
      } else if (reminderSlot === 'evening') {
        setActiveTab('today');
        setWrapUpOpen(true);
      } else if (reminderSlot === 'morning') {
        setActiveTab('today');
      }
      params.delete('reminder');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    } catch {
      // Ignore URL parsing errors
    }
  }, []);

  const handleSignIn = () => {
    setAuthModalOpen(true);
  };

  const handleLogin = async ({ email, password }) => {
    const data = await loginAccount({ email, password });
    setUser(data.user);
    try {
      await loadAuthenticatedData();
      showToast({ message: 'Signed in. Synced with Anchor Backend.' }, 3500);
    } catch (err) {
      handleApiError(err, 'Signed in, but could not load your workspace.');
    }
  };

  const handleRegister = async ({ displayName, email, password }) => {
    const data = await registerAccount({ displayName, email, password });
    setUser(data.user);
    try {
      await loadAuthenticatedData();
      showToast({ message: 'Account created. Your workspace is ready.' }, 3500);
    } catch (err) {
      handleApiError(err, 'Account created, but could not load your workspace.');
    }
  };

  const handleSignOut = async () => {
    try {
      await logoutAccount();
    } catch {
      // Clear local session state even if network call fails
    } finally {
      resetCloudSessionState();
      showToast({ message: 'Signed out. Switched to local browser storage.' }, 3500);
    }
  };

  // Check-In handler
  const handleRunCheckIn = ({ energy, mood, blocker }) => {
    const response = generateEmpatheticApproach({
      energy,
      mood,
      blocker,
      wins: appState.wins,
      tasks: appState.tasks,
    });

    const newCheckIn = {
      id: createId('ci'),
      timestamp: new Date().toISOString(),
      energy,
      mood,
      blocker,
      response,
    };

    if (isCloudMode) {
      setCloudState((prev) => ({
        ...prev,
        checkIns: [newCheckIn, ...prev.checkIns].slice(0, 30),
      }));
      createCheckInApi(newCheckIn)
        .then((res) => {
          if (Array.isArray(res?.checkIns)) {
            setCloudState((prev) => ({ ...prev, checkIns: res.checkIns }));
          }
        })
        .catch((err) => handleApiError(err, 'Could not save check-in.'));
    } else {
      setLocalAppState((prev) => ({
        ...prev,
        checkIns: [newCheckIn, ...prev.checkIns].slice(0, 30),
      }));
    }

    return newCheckIn;
  };

  // Win CRUD
  const handleSaveWin = (winPayload) => {
    if (isCloudMode) {
      const op = winPayload.id
        ? updateWinApi(winPayload.id, winPayload)
        : createWinApi(winPayload);

      op
        .then((res) => {
          if (Array.isArray(res?.wins)) {
            setCloudState((prev) => ({ ...prev, wins: res.wins }));
          }
          showToast(
            { message: winPayload.id ? 'Win updated.' : 'Win saved to your account.' },
            3500
          );
        })
        .catch((err) => handleApiError(err, 'Could not save win.'));
      return;
    }

    setLocalAppState((prev) => {
      let nextWins;
      if (winPayload.id) {
        nextWins = prev.wins.map((w) => {
          if (w.id === winPayload.id) return { ...w, ...winPayload };
          return winPayload.pinned ? { ...w, pinned: false } : w;
        });
      } else {
        const created = { ...winPayload, id: createId('win') };
        const existing = winPayload.pinned
          ? prev.wins.map((w) => ({ ...w, pinned: false }))
          : prev.wins;
        nextWins = [created, ...existing];
      }
      return { ...prev, wins: nextWins };
    });

    showToast(
      { message: winPayload.id ? 'Win updated.' : 'Win added to your ledger.' },
      3500
    );
  };

  const handleTogglePinWin = (winId) => {
    if (isCloudMode) {
      toggleWinPinApi(winId)
        .then((res) => {
          if (Array.isArray(res?.wins)) {
            setCloudState((prev) => ({ ...prev, wins: res.wins }));
          }
        })
        .catch((err) => handleApiError(err, 'Could not update pinned win.'));
      return;
    }

    setLocalAppState((prev) => {
      const target = prev.wins.find((w) => w.id === winId);
      const willPin = target ? !target.pinned : true;
      return {
        ...prev,
        wins: prev.wins.map((w) => {
          if (w.id === winId) return { ...w, pinned: willPin };
          return willPin ? { ...w, pinned: false } : w;
        }),
      };
    });
  };

  const handleDeleteWin = (winId) => {
    if (isCloudMode) {
      deleteWinApi(winId)
        .then((res) => {
          if (Array.isArray(res?.wins)) {
            setCloudState((prev) => ({ ...prev, wins: res.wins }));
          }
          showToast({ message: 'Win removed from ledger.' }, 3000);
        })
        .catch((err) => handleApiError(err, 'Could not delete win.'));
      return;
    }

    setLocalAppState((prev) => ({
      ...prev,
      wins: prev.wins.filter((w) => w.id !== winId),
    }));
    showToast({ message: 'Win removed from ledger.' }, 3000);
  };

  const handleOpenNewWin = () => {
    setWinModalDraft(null);
    setWinModalOpen(true);
  };

  const handleOpenEditWin = (win) => {
    setWinModalDraft(win);
    setWinModalOpen(true);
  };

  const handleSaveWrapUp = (wrapUpWin) => {
    if (isCloudMode) {
      createWinApi(wrapUpWin)
        .then((res) => {
          if (Array.isArray(res?.wins)) {
            setCloudState((prev) => ({ ...prev, wins: res.wins }));
          }
        })
        .catch((err) => handleApiError(err, 'Could not save evening wrap-up.'));
      return;
    }
    const newWin = {
      ...wrapUpWin,
      id: createId('win'),
    };
    setLocalAppState((prev) => ({
      ...prev,
      wins: [newWin, ...prev.wins],
    }));
  };

  // Task CRUD
  const handleAddTask = ({ title, category, energyNeeded, smallestStep }) => {
    const newTask = {
      id: createId('task'),
      title,
      category,
      energyNeeded,
      smallestStep,
      status: 'todo',
      createdAt: getTodayDateString(),
      createdDate: getTodayDateString(),
    };

    if (isCloudMode) {
      createTaskApi(newTask)
        .then((res) => {
          if (Array.isArray(res?.tasks)) {
            setCloudState((prev) => ({ ...prev, tasks: res.tasks }));
          }
          showToast({ message: 'Task saved.' }, 2800);
        })
        .catch((err) => handleApiError(err, 'Could not save task.'));
      return;
    }

    setLocalAppState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
    }));
    showToast({ message: 'Task added.' }, 2800);
  };

  const handleUpdateTask = (taskId, updates) => {
    if (isCloudMode) {
      updateTaskApi(taskId, updates)
        .then((res) => {
          if (Array.isArray(res?.tasks)) {
            setCloudState((prev) => ({ ...prev, tasks: res.tasks }));
          }
        })
        .catch((err) => handleApiError(err, 'Could not update task.'));
      return;
    }

    setLocalAppState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...updates } : t)),
    }));
  };

  const handleUpdateSmallestStep = (taskId, smallestStep) => {
    if (isCloudMode) {
      updateTaskApi(taskId, { smallestStep })
        .then((res) => {
          if (Array.isArray(res?.tasks)) {
            setCloudState((prev) => ({ ...prev, tasks: res.tasks }));
          }
          showToast({ message: 'Smallest step saved.' }, 2800);
        })
        .catch((err) => handleApiError(err, 'Could not update smallest step.'));
      return;
    }

    setLocalAppState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, smallestStep } : t)),
    }));
    showToast({ message: 'Smallest step saved.' }, 2800);
  };

  const handleSetTaskStatus = (taskId, status) => {
    if (status !== 'todo') {
      setFocusTask((prev) => (prev?.id === taskId ? null : prev));
    }

    const notifyStatus = () => {
      if (status === 'deferred') {
        showToast(
          {
            message: 'Moved out of today’s focus.',
            actionLabel: 'Undo',
            onAction: () => {
              dismissToast();
              handleSetTaskStatus(taskId, 'todo');
            },
          },
          4800
        );
      } else if (status === 'todo') {
        showToast({ message: 'Task moved back to Active.' }, 2800);
      }
    };

    if (isCloudMode) {
      updateTaskApi(taskId, { status })
        .then((res) => {
          if (Array.isArray(res?.tasks)) {
            setCloudState((prev) => ({ ...prev, tasks: res.tasks }));
          }
          notifyStatus();
        })
        .catch((err) => handleApiError(err, 'Could not update task status.'));
      return;
    }

    setLocalAppState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
    }));
    notifyStatus();
  };

  const handleCompleteTask = (task) => {
    setFocusTask((prev) => (prev?.id === task.id ? null : prev));
    const showWinCaptureToast = () => {
      showToast(
        {
          message: `Completed "${task.title}"`,
          actionLabel: 'Add this to Wins Ledger?',
          onAction: () => {
            dismissToast();
            setWinModalDraft({
              title: task.title,
              category: mapTaskCategoryToWinCategory(task.category),
              date: getTodayDateString(),
              hardContext: '',
              proofNote: task.smallestStep ? `Started with: ${task.smallestStep}` : '',
              pinned: false,
            });
            setWinModalOpen(true);
          },
        },
        7500
      );
    };

    if (isCloudMode) {
      updateTaskApi(task.id, { status: 'done' })
        .then((res) => {
          if (Array.isArray(res?.tasks)) {
            setCloudState((prev) => ({ ...prev, tasks: res.tasks }));
          }
          showWinCaptureToast();
        })
        .catch((err) => handleApiError(err, 'Could not complete task.'));
      return;
    }

    setLocalAppState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === task.id ? { ...t, status: 'done' } : t)),
    }));
    showWinCaptureToast();
  };

  const handleDeleteTask = (taskId) => {
    setFocusTask((prev) => (prev?.id === taskId ? null : prev));
    if (isCloudMode) {
      deleteTaskApi(taskId)
        .then((res) => {
          if (Array.isArray(res?.tasks)) {
            setCloudState((prev) => ({ ...prev, tasks: res.tasks }));
          }
          showToast({ message: 'Task deleted.' }, 2800);
        })
        .catch((err) => handleApiError(err, 'Could not delete task.'));
      return;
    }

    setLocalAppState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    showToast({ message: 'Task deleted.' }, 2800);
  };

  // Shared Space & Life Plans handlers
  const handleCreateSpace = async ({ name, displayName }) => {
    const res = await createSharedSpaceApi({ name, displayName });
    applySpaceSnapshot(res);
    showToast({ message: `Shared space created. Invite code: ${res.inviteCode}` }, 5000);
  };

  const handleJoinSpace = async ({ inviteCode, displayName }) => {
    const res = await joinSharedSpaceApi({ inviteCode, displayName });
    applySpaceSnapshot(res);
    showToast({ message: 'Joined your partner’s shared space.' }, 4000);
  };

  const handleRotateInvite = async () => {
    if (!activeSpaceId) return;
    try {
      const res = await updateSharedSpaceApi({ rotateInvite: true });
      applySpaceSnapshot(res);
      showToast({ message: `New invite code ready: ${res?.space?.inviteCode || ''}` }, 4000);
    } catch (err) {
      handleApiError(err, 'Could not generate a new invite code.');
    }
  };

  const handleRenameSpace = async (newName) => {
    if (!activeSpaceId) return;
    try {
      const res = await updateSharedSpaceApi({ name: newName });
      applySpaceSnapshot(res);
      showToast({ message: 'Shared space renamed.' }, 3000);
    } catch (err) {
      handleApiError(err, 'Could not rename shared space.');
    }
  };

  const handleLeaveSpace = async () => {
    if (!activeSpaceId) return;
    try {
      const res = await leaveSharedSpaceApi();
      applySpaceSnapshot(res);
      showToast({ message: 'Left shared space.' }, 3200);
    } catch (err) {
      handleApiError(err, 'Could not leave shared space.');
    }
  };

  const handleSaveLifePlan = (planPayload) => {
    if (isCloudMode && activeSpaceId) {
      const op = planPayload.id
        ? updateLifePlanApi(planPayload.id, planPayload)
        : createLifePlanApi(planPayload);

      op
        .then((res) => {
          if (Array.isArray(res?.plans)) {
            setSpacePlans(res.plans);
          }
          showToast(
            { message: planPayload.id ? 'Life plan updated.' : 'Life plan added to your shared space.' },
            3500
          );
        })
        .catch((err) => handleApiError(err, 'Could not save life plan.'));
      return;
    }

    setLocalAppState((prev) => {
      const existingPlans = prev.sharedPlans || [];
      let nextPlans;
      if (planPayload.id) {
        nextPlans = existingPlans.map((p) =>
          p.id === planPayload.id ? { ...p, ...planPayload } : p
        );
      } else {
        nextPlans = [{ ...planPayload, id: createId('plan') }, ...existingPlans];
      }
      return { ...prev, sharedPlans: nextPlans };
    });

    showToast(
      { message: planPayload.id ? 'Life plan updated.' : 'Life plan saved locally.' },
      3200
    );
  };

  const handleCelebratePlan = useCallback((plan) => {
    dismissToast();
    setWinModalDraft({
      title: plan.title,
      category: 'Personal',
      date: getTodayDateString(),
      hardContext: plan.whyItMatters || '',
      proofNote: `Shared life plan (${plan.horizon})`,
      pinned: false,
    });
    setWinModalOpen(true);
  }, [dismissToast]);

  const handleChangePlanStatus = (plan, nextStatus) => {
    const onDone = () => {
      if (nextStatus === 'achieved') {
        showToast(
          {
            message: `Achieved "${plan.title}"`,
            actionLabel: 'Celebrate in Wins Ledger?',
            onAction: () => handleCelebratePlan(plan),
          },
          7000
        );
      }
    };

    if (isCloudMode && activeSpaceId) {
      updateLifePlanApi(plan.id, { status: nextStatus })
        .then((res) => {
          if (Array.isArray(res?.plans)) {
            setSpacePlans(res.plans);
          }
          onDone();
        })
        .catch((err) => handleApiError(err, 'Could not update life plan status.'));
      return;
    }

    setLocalAppState((prev) => ({
      ...prev,
      sharedPlans: (prev.sharedPlans || []).map((p) =>
        p.id === plan.id ? { ...p, status: nextStatus } : p
      ),
    }));
    onDone();
  };

  const handleDeleteLifePlan = (planId) => {
    if (isCloudMode && activeSpaceId) {
      deleteLifePlanApi(planId)
        .then((res) => {
          if (Array.isArray(res?.plans)) {
            setSpacePlans(res.plans);
          }
          showToast({ message: 'Life plan removed.' }, 3000);
        })
        .catch((err) => handleApiError(err, 'Could not delete life plan.'));
      return;
    }

    setLocalAppState((prev) => ({
      ...prev,
      sharedPlans: (prev.sharedPlans || []).filter((p) => p.id !== planId),
    }));
    showToast({ message: 'Life plan removed.' }, 3000);
  };

  const handleSendStepToTasks = (plan) => {
    handleAddTask({
      title: plan.nextStep ? `${plan.title}: ${plan.nextStep}` : plan.title,
      category: 'Life',
      energyNeeded: 'Medium',
      smallestStep: plan.nextStep || '',
    });
  };

  const handleLoadStarterPlans = (starterPlans) => {
    if (isCloudMode && activeSpaceId) {
      (async () => {
        try {
          let lastPlans = null;
          for (const plan of starterPlans) {
            const res = await createLifePlanApi(plan);
            if (Array.isArray(res?.plans)) lastPlans = res.plans;
          }
          if (lastPlans) setSpacePlans(lastPlans);
          showToast({ message: 'Starter life plans added.' }, 3200);
        } catch (err) {
          handleApiError(err, 'Could not add starter plans.');
        }
      })();
      return;
    }

    setLocalAppState((prev) => ({
      ...prev,
      sharedPlans: starterPlans.map((p) => ({ ...p, id: createId('plan') })),
    }));
    showToast({ message: 'Starter life plans added.' }, 3200);
  };

  // Backup & Reset
  const handleExportBackup = () => {
    const exportObj = {
      ...appState,
      sharedPlans: activeSharedPlans,
    };
    const payload = JSON.stringify(exportObj, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `anchor-backup-${getTodayDateString()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast({ message: 'Backup exported as JSON.' }, 3200);
  };

  const handleImportBackup = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const normalized = validateAndNormalizeState(parsed);
        if (!normalized) {
          showToast({ message: 'Backup file did not match Anchor format.' }, 4000);
          return;
        }
        if (isCloudMode) {
          replaceWorkspaceApi(normalized)
            .then((res) => {
              setCloudState({
                wins: Array.isArray(res?.wins) ? res.wins : [],
                tasks: Array.isArray(res?.tasks) ? res.tasks : [],
                checkIns: Array.isArray(res?.checkIns) ? res.checkIns : [],
              });
              showToast({ message: 'Personal backup restored to your account.' }, 3500);
            })
            .catch((err) => handleApiError(err, 'Could not import backup to backend.'));
        } else {
          setLocalAppState(normalized);
          saveAppState(normalized);
          showToast({ message: 'Backup restored successfully.' }, 3500);
        }
      } catch {
        showToast({ message: 'Could not read JSON backup file.' }, 4000);
      }
    };
    reader.readAsText(file);
  };

  const handleResetDemoData = () => {
    if (isCloudMode) {
      replaceWorkspaceApi(SEED_DATA)
        .then((res) => {
          setCloudState({
            wins: Array.isArray(res?.wins) ? res.wins : [],
            tasks: Array.isArray(res?.tasks) ? res.tasks : [],
            checkIns: Array.isArray(res?.checkIns) ? res.checkIns : [],
          });
          setSelectedEnergy(3);
          showToast({ message: 'Personal demo data restored to your account.' }, 3200);
        })
        .catch((err) => handleApiError(err, 'Could not reset account data.'));
      return;
    }

    const fresh = resetToDemoData();
    setLocalAppState(fresh);
    setSelectedEnergy(3);
    showToast({ message: 'Demo data restored.' }, 3200);
  };

  return (
    <div className="min-h-[100dvh] bg-[#050507] text-[#f4f4f5] flex flex-col">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenLogWin={handleOpenNewWin}
        onOpenWrapUp={() => setWrapUpOpen(true)}
        onOpenQuickAdd={() => setQuickAddOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenReminders={() => {
          reminders.refreshPermission();
          setRemindersOpen(true);
        }}
        onOpenQuickJump={() => setQuickJumpOpen(true)}
        remindersEnabled={reminders.config.enabled}
        user={user}
        authReady={authReady}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:pt-7 lg:pb-12">
        <OfflineIndicator />

        {isCloudMode && cloudLoading ? (
          <div className="space-y-6">
            <div className="h-28 rounded-xl border border-white/[0.08] bg-[#111114] animate-pulse" />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="h-80 rounded-xl border border-white/[0.08] bg-[#111114] animate-pulse lg:col-span-7" />
              <div className="h-80 rounded-xl border border-white/[0.08] bg-[#111114] animate-pulse lg:col-span-5" />
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'today' && (
              <TodayView
                user={user}
                wins={appState.wins}
                tasks={appState.tasks}
                checkIns={appState.checkIns}
                selectedEnergy={selectedEnergy}
                onChangeEnergy={setSelectedEnergy}
                onRunCheckIn={handleRunCheckIn}
                onTogglePinWin={handleTogglePinWin}
                onAddTask={handleAddTask}
                onCompleteTask={handleCompleteTask}
                onDeferTask={(id) => handleSetTaskStatus(id, 'deferred')}
                onUpdateSmallestStep={handleUpdateSmallestStep}
                onOpenLogWin={handleOpenNewWin}
                onNavigateTasks={() => setActiveTab('tasks')}
                dueReminder={reminders.dueReminder}
                onDismissDueReminder={reminders.dismissDueReminder}
                onTriggerReminderAction={handleTriggerReminderAction}
                activeFocusTask={focusTask}
                onChangeFocusTask={setFocusTask}
              />
            )}

            {activeTab === 'wins' && (
              <WinsLedgerView
                wins={appState.wins}
                onTogglePin={handleTogglePinWin}
                onEditWin={handleOpenEditWin}
                onDeleteWin={handleDeleteWin}
                onOpenLogWin={handleOpenNewWin}
              />
            )}

            {activeTab === 'tasks' && (
              <AllTasksView
                tasks={appState.tasks}
                onAddTask={handleAddTask}
                onUpdateTask={handleUpdateTask}
                onCompleteTask={handleCompleteTask}
                onSetTaskStatus={handleSetTaskStatus}
                onDeleteTask={handleDeleteTask}
                onStartFocus={handleStartFocusTask}
              />
            )}

            {activeTab === 'shared' && (
              <SharedPlansView
                isCloudMode={isCloudMode}
                user={user}
                onSignIn={handleSignIn}
                spaceId={activeSpaceId}
                spaceInfo={spaceInfo}
                spaceMembers={spaceMembers}
                spaceLoading={spaceLoading}
                plans={activeSharedPlans}
                onRefreshSpace={handleRefreshSpace}
                onCreateSpace={handleCreateSpace}
                onJoinSpace={handleJoinSpace}
                onRotateInvite={handleRotateInvite}
                onRenameSpace={handleRenameSpace}
                onLeaveSpace={handleLeaveSpace}
                onOpenNewPlan={() => {
                  setPlanModalDraft(null);
                  setPlanModalOpen(true);
                }}
                onEditPlan={(plan) => {
                  setPlanModalDraft(plan);
                  setPlanModalOpen(true);
                }}
                onChangePlanStatus={handleChangePlanStatus}
                onDeletePlan={handleDeleteLifePlan}
                onSendStepToTasks={handleSendStepToTasks}
                onCelebrateWin={handleCelebratePlan}
                onLoadStarterPlans={handleLoadStarterPlans}
              />
            )}
          </>
        )}
      </main>

      <QuickAddSheet
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onLogWin={handleOpenNewWin}
        onWrapUp={() => setWrapUpOpen(true)}
        onAddTask={() => setActiveTab('tasks')}
        onAddPlan={() => {
          if (isCloudMode && !activeSpaceId) {
            setActiveTab('shared');
          } else {
            setActiveTab('shared');
            setPlanModalDraft(null);
            setPlanModalOpen(true);
          }
        }}
      />

      <SettingsSheet
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        user={user}
        isCloudSynced={isCloudMode}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onResetDemoData={handleResetDemoData}
        remindersEnabled={reminders.config.enabled}
        onOpenReminders={() => {
          reminders.refreshPermission();
          setRemindersOpen(true);
        }}
      />

      <RemindersSheet
        isOpen={remindersOpen}
        onClose={() => setRemindersOpen(false)}
        config={reminders.config}
        onUpdateConfig={reminders.updateConfig}
        permission={reminders.permission}
        notificationSupported={reminders.notificationSupported}
        pushSupported={reminders.pushSupported}
        pushSubscribed={reminders.pushSubscribed}
        pushBusy={reminders.pushBusy}
        iosNeedsHomeScreen={reminders.iosNeedsHomeScreen}
        isEmbedded={reminders.isEmbedded}
        onEnableWithPermission={reminders.enableWithPermission}
        onEnableBackgroundPush={reminders.enableBackgroundPush}
        onDisableBackgroundPush={reminders.disableBackgroundPush}
        onSendTestNotification={reminders.sendTestNotification}
        onSendBackgroundTestPush={reminders.sendBackgroundTestPush}
        onShowToast={showToast}
      />

      <WinModal
        isOpen={winModalOpen}
        initialWin={winModalDraft}
        onClose={() => {
          setWinModalOpen(false);
          setWinModalDraft(null);
        }}
        onSave={handleSaveWin}
      />

      <LifePlanModal
        isOpen={planModalOpen}
        initialPlan={planModalDraft}
        onClose={() => {
          setPlanModalOpen(false);
          setPlanModalDraft(null);
        }}
        onSave={handleSaveLifePlan}
      />

      <EveningWrapUpModal
        isOpen={wrapUpOpen}
        onClose={() => setWrapUpOpen(false)}
        onSaveWrapUp={handleSaveWrapUp}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onLogin={handleLogin}
        onRegister={handleRegister}
      />

      <CommandPalette
        isOpen={quickJumpOpen}
        onClose={() => setQuickJumpOpen(false)}
        wins={appState.wins}
        tasks={appState.tasks}
        plans={activeSharedPlans}
        onSelectTab={setActiveTab}
        onStartFocus={handleStartFocusTask}
        onLogWin={handleOpenNewWin}
        onWrapUp={() => setWrapUpOpen(true)}
        onOpenReminders={() => {
          reminders.refreshPermission();
          setRemindersOpen(true);
        }}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
