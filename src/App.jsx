import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import Navbar from './components/Navbar.jsx';
import TodayView from './components/TodayView.jsx';
import WinsLedgerView from './components/WinsLedgerView.jsx';
import AllTasksView from './components/AllTasksView.jsx';
import SharedPlansView from './components/SharedPlansView.jsx';
import WinModal from './components/WinModal.jsx';
import LifePlanModal from './components/LifePlanModal.jsx';
import EveningWrapUpModal from './components/EveningWrapUpModal.jsx';
import QuickAddSheet from './components/QuickAddSheet.jsx';
import SettingsSheet from './components/SettingsSheet.jsx';
import RemindersSheet from './components/RemindersSheet.jsx';
import Toast from './components/Toast.jsx';
import OfflineIndicator from './components/OfflineIndicator.jsx';
import { useDailyReminders } from './hooks/useDailyReminders.js';
import { auth, googleProvider } from './firebase.js';
import { SEED_DATA, createId, getTodayDateString } from './data/seedData.js';
import {
  loadAppState,
  resetToDemoData,
  saveAppState,
  validateAndNormalizeState,
} from './utils/storage.js';
import {
  createCheckInInFirestore,
  createTaskInFirestore,
  createWinInFirestore,
  deleteTaskInFirestore,
  deleteWinInFirestore,
  ensureUserWorkspaceSeeded,
  replaceWorkspaceInFirestore,
  subscribeToUserWorkspace,
  toggleWinPinInFirestore,
  updateTaskDetailsInFirestore,
  updateTaskStatusInFirestore,
  updateTaskStepInFirestore,
  updateWinInFirestore,
} from './utils/firestoreSync.js';
import {
  createLifePlanInFirestore,
  createSharedSpace,
  deleteLifePlanInFirestore,
  joinSharedSpaceByCode,
  leaveSharedSpace,
  renameSharedSpace,
  rotateSpaceInviteCode,
  subscribeToSharedSpace,
  updateLifePlanInFirestore,
  updateLifePlanStatusInFirestore,
} from './utils/sharedSpaceSync.js';
import { generateEmpatheticApproach } from './utils/empathyEngine.js';

function mapTaskCategoryToWinCategory(taskCategory) {
  if (taskCategory === 'Study') return 'Learning';
  if (taskCategory === 'Life') return 'Personal';
  return 'Shipped';
}

export default function App() {
  const [localAppState, setLocalAppState] = useState(() => loadAppState());
  const [cloudState, setCloudState] = useState({ wins: [], tasks: [], checkIns: [] });
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [syncError, setSyncError] = useState(null);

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
  const [winModalOpen, setWinModalOpen] = useState(false);
  const [winModalDraft, setWinModalDraft] = useState(null);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planModalDraft, setPlanModalDraft] = useState(null);
  const [wrapUpOpen, setWrapUpOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);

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

  // Auth listener
  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return undefined;
    }
    getRedirectResult(auth).catch((error) => {
      if (error?.code === 'auth/unauthorized-domain') {
        showToast(
          {
            message: `Add "${window.location.hostname}" to Firebase Auth Authorized domains.`,
          },
          6500
        );
      } else if (error?.code) {
        showToast({ message: `Sign-in failed (${error.code}).` }, 5000);
      }
    });
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setCloudState({ wins: [], tasks: [], checkIns: [] });
        setCloudLoading(false);
        setActiveSpaceId('');
        setSpaceInfo(null);
        setSpaceMembers([]);
        setSpacePlans([]);
        setSpaceLoading(false);
        setSyncError(null);
      }
    });
    return unsubscribe;
  }, [showToast]);

  // Personal Firestore workspace sync when signed in
  const uid = user?.uid || null;
  useEffect(() => {
    if (!authReady || !uid) return undefined;

    let cancelled = false;
    let unsubscribeWorkspace = null;

    setCloudLoading(true);
    setSyncError(null);

    ensureUserWorkspaceSeeded(uid)
      .then(() => {
        if (cancelled) return;
        let winsLoaded = false;
        let tasksLoaded = false;
        let checkInsLoaded = false;

        const markReadyIfAllLoaded = () => {
          if (winsLoaded && tasksLoaded && checkInsLoaded) {
            setCloudLoading(false);
          }
        };

        unsubscribeWorkspace = subscribeToUserWorkspace(uid, {
          onWins: (wins) => {
            winsLoaded = true;
            setCloudState((prev) => ({ ...prev, wins }));
            markReadyIfAllLoaded();
          },
          onTasks: (tasks) => {
            tasksLoaded = true;
            setCloudState((prev) => ({ ...prev, tasks }));
            markReadyIfAllLoaded();
          },
          onCheckIns: (checkIns) => {
            checkInsLoaded = true;
            setCloudState((prev) => ({ ...prev, checkIns }));
            markReadyIfAllLoaded();
          },
          onSpaceId: (nextSpaceId) => {
            setActiveSpaceId(nextSpaceId || '');
          },
          onError: (err) => {
            setCloudLoading(false);
            setSyncError(err?.message || 'Unable to sync with Firestore.');
          },
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setCloudLoading(false);
        setSyncError(err?.message || 'Unable to initialize cloud workspace.');
      });

    return () => {
      cancelled = true;
      if (unsubscribeWorkspace) unsubscribeWorkspace();
    };
  }, [authReady, uid]);

  // Partner shared space sync when activeSpaceId is set
  useEffect(() => {
    if (!authReady || !uid || !activeSpaceId) {
      setSpaceInfo(null);
      setSpaceMembers([]);
      setSpacePlans([]);
      setSpaceLoading(false);
      return undefined;
    }

    setSpaceLoading(true);
    let spaceLoaded = false;
    let membersLoaded = false;
    let plansLoaded = false;

    const checkSpaceLoaded = () => {
      if (spaceLoaded && membersLoaded && plansLoaded) {
        setSpaceLoading(false);
      }
    };

    const unsubscribe = subscribeToSharedSpace(activeSpaceId, {
      onSpace: (info) => {
        spaceLoaded = true;
        setSpaceInfo(info);
        checkSpaceLoaded();
      },
      onMembers: (members) => {
        membersLoaded = true;
        setSpaceMembers(members);
        checkSpaceLoaded();
      },
      onPlans: (plans) => {
        plansLoaded = true;
        setSpacePlans(plans);
        checkSpaceLoaded();
      },
      onError: (err) => {
        setSpaceLoading(false);
        setSyncError(err?.message || 'Unable to sync shared space.');
      },
    });

    return unsubscribe;
  }, [authReady, uid, activeSpaceId]);

  if (syncError) {
    throw new Error(syncError);
  }

  const isCloudMode = Boolean(authReady && uid);
  const appState = isCloudMode ? cloudState : localAppState;
  const activeSharedPlans = isCloudMode ? spacePlans : localAppState.sharedPlans || [];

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

  const handleSignIn = async () => {
    if (!auth || !googleProvider) {
      showToast(
        { message: 'Add FIREBASE_* keys in Vercel to enable Google Sign-In.' },
        4500
      );
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
      showToast({ message: 'Signed in. Syncing with Anchor Cloud.' }, 3500);
    } catch (error) {
      const code = error?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;

      if (code === 'auth/unauthorized-domain') {
        showToast(
          {
            message: `Add "${window.location.hostname}" to Firebase Console → Authentication → Settings → Authorized domains.`,
          },
          7000
        );
        return;
      }

      if (code === 'auth/invalid-api-key' || code === 'auth/api-key-not-valid.-please-pass-a-valid-api-key.') {
        showToast(
          { message: 'Invalid Firebase API key. Check FIREBASE_API_KEY in Vercel (no quotes or spaces).' },
          6000
        );
        return;
      }

      if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
        showToast(
          { message: 'Enable Google Sign-In in Firebase Console → Authentication → Sign-in method.' },
          6000
        );
        return;
      }

      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        const isTopLevel = (() => {
          try {
            return window.self === window.top;
          } catch {
            return false;
          }
        })();
        if (isTopLevel) {
          try {
            await signInWithRedirect(auth, googleProvider);
            return;
          } catch {
            // Fall through to message below
          }
        }
        showToast(
          { message: 'Popup was blocked by your browser. Allow popups for this site and try again.' },
          5500
        );
        return;
      }

      if (code === 'auth/network-request-failed') {
        showToast({ message: 'Network error during sign-in. Check your connection and try again.' }, 5000);
        return;
      }

      showToast(
        {
          message: code
            ? `Google Sign-In failed (${code}).`
            : 'Sign-in was cancelled or blocked by popup settings.',
        },
        5500
      );
    }
  };

  const handleSignOut = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      showToast({ message: 'Signed out. Switched to local browser storage.' }, 3500);
    } catch {
      showToast({ message: 'Could not sign out right now.' }, 3500);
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
      createCheckInInFirestore(uid, newCheckIn).catch((err) => setSyncError(err.message));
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
        ? updateWinInFirestore(uid, winPayload.id, winPayload, appState.wins)
        : createWinInFirestore(uid, { ...winPayload, id: createId('win') }, appState.wins);

      op
        .then(() => {
          showToast(
            { message: winPayload.id ? 'Win updated.' : 'Win saved to cloud ledger.' },
            3500
          );
        })
        .catch((err) => setSyncError(err.message));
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
      toggleWinPinInFirestore(uid, winId, appState.wins).catch((err) => setSyncError(err.message));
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
      deleteWinInFirestore(uid, winId)
        .then(() => showToast({ message: 'Win removed from ledger.' }, 3000))
        .catch((err) => setSyncError(err.message));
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
    const newWin = {
      ...wrapUpWin,
      id: createId('win'),
    };
    if (isCloudMode) {
      createWinInFirestore(uid, newWin, appState.wins).catch((err) => setSyncError(err.message));
      return;
    }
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
      createTaskInFirestore(uid, newTask)
        .then(() => showToast({ message: 'Task saved.' }, 2800))
        .catch((err) => setSyncError(err.message));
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
      updateTaskDetailsInFirestore(uid, taskId, updates).catch((err) => setSyncError(err.message));
      return;
    }

    setLocalAppState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...updates } : t)),
    }));
  };

  const handleUpdateSmallestStep = (taskId, smallestStep) => {
    if (isCloudMode) {
      updateTaskStepInFirestore(uid, taskId, smallestStep)
        .then(() => showToast({ message: 'Smallest step saved.' }, 2800))
        .catch((err) => setSyncError(err.message));
      return;
    }

    setLocalAppState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, smallestStep } : t)),
    }));
    showToast({ message: 'Smallest step saved.' }, 2800);
  };

  const handleSetTaskStatus = (taskId, status) => {
    const notifyStatus = () => {
      if (status === 'deferred') {
        showToast({ message: 'Gently moved out of today’s focus.' }, 3200);
      } else if (status === 'todo') {
        showToast({ message: 'Task moved back to Active.' }, 2800);
      }
    };

    if (isCloudMode) {
      updateTaskStatusInFirestore(uid, taskId, status)
        .then(notifyStatus)
        .catch((err) => setSyncError(err.message));
      return;
    }

    setLocalAppState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
    }));
    notifyStatus();
  };

  const handleCompleteTask = (task) => {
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
      updateTaskStatusInFirestore(uid, task.id, 'done')
        .then(showWinCaptureToast)
        .catch((err) => setSyncError(err.message));
      return;
    }

    setLocalAppState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === task.id ? { ...t, status: 'done' } : t)),
    }));
    showWinCaptureToast();
  };

  const handleDeleteTask = (taskId) => {
    if (isCloudMode) {
      deleteTaskInFirestore(uid, taskId)
        .then(() => showToast({ message: 'Task deleted.' }, 2800))
        .catch((err) => setSyncError(err.message));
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
    const res = await createSharedSpace(uid, { name, displayName });
    showToast({ message: `Shared space created. Invite code: ${res.inviteCode}` }, 5000);
  };

  const handleJoinSpace = async ({ inviteCode, displayName }) => {
    await joinSharedSpaceByCode(uid, { inviteCode, displayName });
    showToast({ message: 'Joined your partner’s shared space.' }, 4000);
  };

  const handleRotateInvite = async (oldCode) => {
    if (!activeSpaceId) return;
    const newCode = await rotateSpaceInviteCode(uid, activeSpaceId, oldCode);
    showToast({ message: `New invite code ready: ${newCode}` }, 4000);
  };

  const handleRenameSpace = async (newName) => {
    if (!activeSpaceId) return;
    await renameSharedSpace(activeSpaceId, newName);
    showToast({ message: 'Shared space renamed.' }, 3000);
  };

  const handleLeaveSpace = async () => {
    if (!activeSpaceId) return;
    await leaveSharedSpace(uid, activeSpaceId);
    showToast({ message: 'Left shared space.' }, 3200);
  };

  const handleSaveLifePlan = (planPayload) => {
    if (isCloudMode && activeSpaceId) {
      const op = planPayload.id
        ? updateLifePlanInFirestore(activeSpaceId, uid, planPayload.id, planPayload)
        : createLifePlanInFirestore(activeSpaceId, uid, { ...planPayload, id: createId('plan') });

      op
        .then(() => {
          showToast(
            { message: planPayload.id ? 'Life plan updated.' : 'Life plan added to your shared space.' },
            3500
          );
        })
        .catch((err) => setSyncError(err.message));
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
      updateLifePlanStatusInFirestore(activeSpaceId, plan.id, nextStatus)
        .then(onDone)
        .catch((err) => setSyncError(err.message));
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
      deleteLifePlanInFirestore(activeSpaceId, planId)
        .then(() => showToast({ message: 'Life plan removed.' }, 3000))
        .catch((err) => setSyncError(err.message));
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
      Promise.all(
        starterPlans.map((p) =>
          createLifePlanInFirestore(activeSpaceId, uid, { ...p, id: createId('plan') })
        )
      )
        .then(() => showToast({ message: 'Starter life plans added.' }, 3200))
        .catch((err) => setSyncError(err.message));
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
          replaceWorkspaceInFirestore(uid, normalized)
            .then(() => showToast({ message: 'Personal backup restored to cloud workspace.' }, 3500))
            .catch((err) => setSyncError(err.message));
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
      replaceWorkspaceInFirestore(uid, SEED_DATA)
        .then(() => {
          setSelectedEnergy(3);
          showToast({ message: 'Personal demo data restored to cloud workspace.' }, 3200);
        })
        .catch((err) => setSyncError(err.message));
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
                wins={appState.wins}
                tasks={appState.tasks}
                checkIns={appState.checkIns}
                selectedEnergy={selectedEnergy}
                onChangeEnergy={setSelectedEnergy}
                onRunCheckIn={handleRunCheckIn}
                onTogglePinWin={handleTogglePinWin}
                onCompleteTask={handleCompleteTask}
                onDeferTask={(id) => handleSetTaskStatus(id, 'deferred')}
                onUpdateSmallestStep={handleUpdateSmallestStep}
                onOpenLogWin={handleOpenNewWin}
                onNavigateTasks={() => setActiveTab('tasks')}
                dueReminder={reminders.dueReminder}
                onDismissDueReminder={reminders.dismissDueReminder}
                onTriggerReminderAction={handleTriggerReminderAction}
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

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
