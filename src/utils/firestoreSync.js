import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase.js';
import { SEED_DATA } from '../data/seedData.js';
import {
  FIELD_LIMITS,
  prepareCheckInPayload,
  prepareTaskPayload,
  prepareWinPayload,
  sanitizeId,
} from './validation.js';

export async function ensureUserWorkspaceSeeded(uid) {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let userSnap;
  try {
    userSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (userSnap.exists()) {
    return;
  }

  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.set(userRef, {
    ownerId: uid,
    seededDemo: true,
    createdAt: now,
    updatedAt: now,
  });

  SEED_DATA.wins.forEach((win) => {
    const winId = sanitizeId(win.id, 'win');
    batch.set(doc(db, 'users', uid, 'wins', winId), {
      ...prepareWinPayload(win, uid),
      createdAt: now,
      updatedAt: now,
    });
  });

  SEED_DATA.tasks.forEach((task) => {
    const taskId = sanitizeId(task.id, 'task');
    batch.set(doc(db, 'users', uid, 'tasks', taskId), {
      ...prepareTaskPayload(task, uid),
      createdAt: now,
      updatedAt: now,
    });
  });

  SEED_DATA.checkIns.forEach((ci) => {
    const ciId = sanitizeId(ci.id, 'ci');
    batch.set(doc(db, 'users', uid, 'checkIns', ciId), {
      ...prepareCheckInPayload(ci, uid),
      createdAt: now,
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeToUserWorkspace(uid, { onWins, onTasks, onCheckIns, onSpaceId, onError }) {
  const userPath = `users/${uid}`;
  const winsPath = `users/${uid}/wins`;
  const tasksPath = `users/${uid}/tasks`;
  const checkInsPath = `users/${uid}/checkIns`;

  const unsubUser = onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => {
      const spaceId = snapshot.exists() ? snapshot.data()?.activeSpaceId || '' : '';
      if (onSpaceId) onSpaceId(spaceId);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.GET, userPath);
    }
  );

  const winsQuery = query(
    collection(db, 'users', uid, 'wins'),
    where('ownerId', '==', uid),
    limit(100)
  );

  const tasksQuery = query(
    collection(db, 'users', uid, 'tasks'),
    where('ownerId', '==', uid),
    limit(100)
  );

  const checkInsQuery = query(
    collection(db, 'users', uid, 'checkIns'),
    where('ownerId', '==', uid),
    limit(30)
  );

  const unsubWins = onSnapshot(
    winsQuery,
    (snapshot) => {
      const items = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title,
          category: data.category,
          date: data.date,
          hardContext: data.hardContext || '',
          proofNote: data.proofNote || '',
          pinned: Boolean(data.pinned),
        };
      });
      items.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      onWins(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, winsPath);
    }
  );

  const unsubTasks = onSnapshot(
    tasksQuery,
    (snapshot) => {
      const items = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title,
          category: data.category,
          energyNeeded: data.energyNeeded,
          smallestStep: data.smallestStep || '',
          status: data.status,
          createdAt: data.createdDate || '',
          createdDate: data.createdDate || '',
        };
      });
      items.sort((a, b) => (b.createdDate || '').localeCompare(a.createdDate || ''));
      onTasks(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, tasksPath);
    }
  );

  const unsubCheckIns = onSnapshot(
    checkInsQuery,
    (snapshot) => {
      const items = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          timestamp: data.timestamp,
          energy: data.energy,
          mood: data.mood || '',
          blocker: data.blocker || '',
          response: data.response,
        };
      });
      items.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
      onCheckIns(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, checkInsPath);
    }
  );

  return () => {
    unsubUser();
    unsubWins();
    unsubTasks();
    unsubCheckIns();
  };
}

export async function createWinInFirestore(uid, winInput, currentWins = []) {
  const winId = sanitizeId(winInput.id, 'win');
  const path = `users/${uid}/wins/${winId}`;
  const payload = prepareWinPayload(winInput, uid);
  const now = serverTimestamp();

  const batch = writeBatch(db);
  if (payload.pinned) {
    currentWins
      .filter((w) => w.pinned && w.id !== winId)
      .forEach((w) => {
        batch.update(doc(db, 'users', uid, 'wins', w.id), {
          pinned: false,
          updatedAt: now,
        });
      });
  }

  batch.set(doc(db, 'users', uid, 'wins', winId), {
    ...payload,
    createdAt: now,
    updatedAt: now,
  });

  try {
    await batch.commit();
    return winId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWinInFirestore(uid, winId, winInput, currentWins = []) {
  const safeId = sanitizeId(winId, 'win');
  const path = `users/${uid}/wins/${safeId}`;
  const payload = prepareWinPayload(winInput, uid);
  const now = serverTimestamp();

  const batch = writeBatch(db);
  if (payload.pinned) {
    currentWins
      .filter((w) => w.pinned && w.id !== safeId)
      .forEach((w) => {
        batch.update(doc(db, 'users', uid, 'wins', w.id), {
          pinned: false,
          updatedAt: now,
        });
      });
  }

  batch.update(doc(db, 'users', uid, 'wins', safeId), {
    title: payload.title,
    category: payload.category,
    date: payload.date,
    hardContext: payload.hardContext,
    proofNote: payload.proofNote,
    pinned: payload.pinned,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleWinPinInFirestore(uid, winId, currentWins = []) {
  const target = currentWins.find((w) => w.id === winId);
  const willPin = target ? !target.pinned : true;
  const path = `users/${uid}/wins/${winId}`;
  const now = serverTimestamp();

  const batch = writeBatch(db);
  if (willPin) {
    currentWins
      .filter((w) => w.pinned && w.id !== winId)
      .forEach((w) => {
        batch.update(doc(db, 'users', uid, 'wins', w.id), {
          pinned: false,
          updatedAt: now,
        });
      });
  }

  batch.update(doc(db, 'users', uid, 'wins', winId), {
    pinned: willPin,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWinInFirestore(uid, winId) {
  const path = `users/${uid}/wins/${winId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'wins', winId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createTaskInFirestore(uid, taskInput) {
  const taskId = sanitizeId(taskInput.id, 'task');
  const path = `users/${uid}/tasks/${taskId}`;
  const payload = prepareTaskPayload(taskInput, uid);
  const now = serverTimestamp();

  try {
    await setDoc(doc(db, 'users', uid, 'tasks', taskId), {
      ...payload,
      createdAt: now,
      updatedAt: now,
    });
    return taskId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTaskDetailsInFirestore(uid, taskId, updates) {
  const path = `users/${uid}/tasks/${taskId}`;
  const trimmedTitle = String(updates.title ?? '').trim().slice(0, FIELD_LIMITS.TASK_TITLE_MAX);
  const trimmedStep = String(updates.smallestStep ?? '').trim().slice(0, FIELD_LIMITS.TASK_STEP_MAX);

  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      title: trimmedTitle,
      category: updates.category,
      energyNeeded: updates.energyNeeded,
      smallestStep: trimmedStep,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTaskStepInFirestore(uid, taskId, smallestStep) {
  const path = `users/${uid}/tasks/${taskId}`;
  const trimmedStep = String(smallestStep ?? '').trim().slice(0, FIELD_LIMITS.TASK_STEP_MAX);

  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      smallestStep: trimmedStep,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTaskStatusInFirestore(uid, taskId, status) {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTaskInFirestore(uid, taskId) {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCheckInInFirestore(uid, checkInInput) {
  const checkInId = sanitizeId(checkInInput.id, 'ci');
  const path = `users/${uid}/checkIns/${checkInId}`;
  const payload = prepareCheckInPayload(checkInInput, uid);

  try {
    await setDoc(doc(db, 'users', uid, 'checkIns', checkInId), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return checkInId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function replaceWorkspaceInFirestore(uid, data) {
  const userPath = `users/${uid}`;
  const now = serverTimestamp();

  let userExists = false;
  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    userExists = userSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const batch = writeBatch(db);
  const subcollections = ['wins', 'tasks', 'checkIns'];
  for (const colName of subcollections) {
    const colPath = `users/${uid}/${colName}`;
    try {
      const snap = await getDocs(
        query(collection(db, 'users', uid, colName), where('ownerId', '==', uid), limit(100))
      );
      snap.docs.forEach((d) => batch.delete(d.ref));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, colPath);
    }
  }

  if (userExists) {
    batch.update(doc(db, 'users', uid), {
      seededDemo: true,
      updatedAt: now,
    });
  } else {
    batch.set(doc(db, 'users', uid), {
      ownerId: uid,
      seededDemo: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  (data.wins || []).slice(0, 80).forEach((win) => {
    const winId = sanitizeId(win.id, 'win');
    batch.set(doc(db, 'users', uid, 'wins', winId), {
      ...prepareWinPayload(win, uid),
      createdAt: now,
      updatedAt: now,
    });
  });

  (data.tasks || []).slice(0, 80).forEach((task) => {
    const taskId = sanitizeId(task.id, 'task');
    batch.set(doc(db, 'users', uid, 'tasks', taskId), {
      ...prepareTaskPayload(task, uid),
      createdAt: now,
      updatedAt: now,
    });
  });

  (data.checkIns || []).slice(0, 30).forEach((ci) => {
    const ciId = sanitizeId(ci.id, 'ci');
    batch.set(doc(db, 'users', uid, 'checkIns', ciId), {
      ...prepareCheckInPayload(ci, uid),
      createdAt: now,
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}
