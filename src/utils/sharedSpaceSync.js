import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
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
import { FIELD_LIMITS, prepareLifePlanPayload, sanitizeId } from './validation.js';

function generateInviteCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

function normalizeDisplayName(rawName) {
  const cleaned = String(rawName || '')
    .trim()
    .split(/\s+/)[0]
    .slice(0, FIELD_LIMITS.MEMBER_NAME_MAX);
  return cleaned || 'Partner';
}

export async function createSharedSpace(uid, { name, displayName }) {
  const spaceId = sanitizeId(`space_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, 'space');
  const inviteCode = generateInviteCode();
  const safeName = String(name || 'Our Life Plan').trim().slice(0, FIELD_LIMITS.SPACE_NAME_MAX) || 'Our Life Plan';
  const safeDisplayName = normalizeDisplayName(displayName);
  const now = serverTimestamp();

  const batch = writeBatch(db);
  batch.set(doc(db, 'sharedSpaces', spaceId), {
    name: safeName,
    createdBy: uid,
    inviteCode,
    memberCount: 1,
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'sharedSpaces', spaceId, 'members', uid), {
    uid,
    spaceId,
    displayName: safeDisplayName,
    role: 'creator',
    inviteCode: '',
    joinedAt: now,
  });

  batch.set(doc(db, 'spaceInvites', inviteCode), {
    spaceId,
    inviteCode,
    createdBy: uid,
    active: true,
    createdAt: now,
  });

  batch.update(doc(db, 'users', uid), {
    activeSpaceId: spaceId,
    updatedAt: now,
  });

  try {
    await batch.commit();
    return { spaceId, inviteCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `sharedSpaces/${spaceId}`);
  }
}

export async function joinSharedSpaceByCode(uid, { inviteCode, displayName }) {
  const normalizedCode = String(inviteCode || '').trim().toUpperCase();
  if (!FIELD_LIMITS.INVITE_CODE_PATTERN.test(normalizedCode)) {
    throw new Error('Please enter a valid 6–12 character invite code.');
  }

  const invitePath = `spaceInvites/${normalizedCode}`;
  let inviteSnap;
  try {
    inviteSnap = await getDoc(doc(db, 'spaceInvites', normalizedCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, invitePath);
  }

  if (!inviteSnap.exists()) {
    throw new Error('No shared space found for that invite code.');
  }

  const inviteData = inviteSnap.data();
  if (!inviteData.active) {
    throw new Error('That invite code has already been used or expired.');
  }

  const spaceId = inviteData.spaceId;
  const safeDisplayName = normalizeDisplayName(displayName);
  const now = serverTimestamp();

  const batch = writeBatch(db);
  batch.set(doc(db, 'sharedSpaces', spaceId, 'members', uid), {
    uid,
    spaceId,
    displayName: safeDisplayName,
    role: 'partner',
    inviteCode: normalizedCode,
    joinedAt: now,
  });

  batch.update(doc(db, 'sharedSpaces', spaceId), {
    memberCount: increment(1),
    updatedAt: now,
  });

  batch.update(doc(db, 'spaceInvites', normalizedCode), {
    active: false,
  });

  batch.update(doc(db, 'users', uid), {
    activeSpaceId: spaceId,
    updatedAt: now,
  });

  try {
    await batch.commit();
    return spaceId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `sharedSpaces/${spaceId}`);
  }
}

export async function rotateSpaceInviteCode(uid, spaceId, oldInviteCode) {
  const newCode = generateInviteCode();
  const now = serverTimestamp();
  const batch = writeBatch(db);

  if (oldInviteCode && FIELD_LIMITS.INVITE_CODE_PATTERN.test(oldInviteCode)) {
    batch.update(doc(db, 'spaceInvites', oldInviteCode), { active: false });
  }

  batch.set(doc(db, 'spaceInvites', newCode), {
    spaceId,
    inviteCode: newCode,
    createdBy: uid,
    active: true,
    createdAt: now,
  });

  batch.update(doc(db, 'sharedSpaces', spaceId), {
    inviteCode: newCode,
    updatedAt: now,
  });

  try {
    await batch.commit();
    return newCode;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `sharedSpaces/${spaceId}`);
  }
}

export async function renameSharedSpace(spaceId, newName) {
  const safeName = String(newName || '').trim().slice(0, FIELD_LIMITS.SPACE_NAME_MAX);
  if (!safeName) return;
  const path = `sharedSpaces/${spaceId}`;
  try {
    await updateDoc(doc(db, 'sharedSpaces', spaceId), {
      name: safeName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function leaveSharedSpace(uid, spaceId) {
  const path = `sharedSpaces/${spaceId}`;
  const now = serverTimestamp();

  const batch = writeBatch(db);
  batch.delete(doc(db, 'sharedSpaces', spaceId, 'members', uid));
  batch.update(doc(db, 'sharedSpaces', spaceId), {
    memberCount: increment(-1),
    updatedAt: now,
  });
  batch.update(doc(db, 'users', uid), {
    activeSpaceId: '',
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToSharedSpace(spaceId, { onSpace, onMembers, onPlans, onError }) {
  const spacePath = `sharedSpaces/${spaceId}`;
  const membersPath = `sharedSpaces/${spaceId}/members`;
  const plansPath = `sharedSpaces/${spaceId}/plans`;

  const unsubSpace = onSnapshot(
    doc(db, 'sharedSpaces', spaceId),
    (snapshot) => {
      if (!snapshot.exists()) {
        onSpace(null);
        return;
      }
      onSpace({ id: snapshot.id, ...snapshot.data() });
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.GET, spacePath);
    }
  );

  const membersQuery = query(
    collection(db, 'sharedSpaces', spaceId, 'members'),
    where('spaceId', '==', spaceId),
    limit(5)
  );
  const unsubMembers = onSnapshot(
    membersQuery,
    (snapshot) => {
      onMembers(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, membersPath);
    }
  );

  const plansQuery = query(
    collection(db, 'sharedSpaces', spaceId, 'plans'),
    where('spaceId', '==', spaceId),
    limit(100)
  );
  const unsubPlans = onSnapshot(
    plansQuery,
    (snapshot) => {
      const items = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          spaceId: data.spaceId,
          createdBy: data.createdBy,
          title: data.title,
          area: data.area,
          horizon: data.horizon,
          whyItMatters: data.whyItMatters || '',
          nextStep: data.nextStep || '',
          ownerLabel: data.ownerLabel || 'Together',
          status: data.status || 'exploring',
          partnerNote: data.partnerNote || '',
        };
      });
      onPlans(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, plansPath);
    }
  );

  return () => {
    unsubSpace();
    unsubMembers();
    unsubPlans();
  };
}

export async function createLifePlanInFirestore(spaceId, uid, planInput) {
  const planId = sanitizeId(planInput.id, 'plan');
  const path = `sharedSpaces/${spaceId}/plans/${planId}`;
  const payload = prepareLifePlanPayload(planInput, spaceId, uid);
  const now = serverTimestamp();

  try {
    await setDoc(doc(db, 'sharedSpaces', spaceId, 'plans', planId), {
      ...payload,
      createdAt: now,
      updatedAt: now,
    });
    return planId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateLifePlanInFirestore(spaceId, uid, planId, planInput) {
  const safeId = sanitizeId(planId, 'plan');
  const path = `sharedSpaces/${spaceId}/plans/${safeId}`;
  const payload = prepareLifePlanPayload(planInput, spaceId, uid);

  try {
    await updateDoc(doc(db, 'sharedSpaces', spaceId, 'plans', safeId), {
      title: payload.title,
      area: payload.area,
      horizon: payload.horizon,
      whyItMatters: payload.whyItMatters,
      nextStep: payload.nextStep,
      ownerLabel: payload.ownerLabel,
      status: payload.status,
      partnerNote: payload.partnerNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateLifePlanStatusInFirestore(spaceId, planId, status) {
  const path = `sharedSpaces/${spaceId}/plans/${planId}`;
  try {
    await updateDoc(doc(db, 'sharedSpaces', spaceId, 'plans', planId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLifePlanInFirestore(spaceId, planId) {
  const path = `sharedSpaces/${spaceId}/plans/${planId}`;
  try {
    await deleteDoc(doc(db, 'sharedSpaces', spaceId, 'plans', planId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
