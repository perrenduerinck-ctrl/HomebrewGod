import {isSpellTurnReviewHistoryRecord} from './spellTurnReviewModel.js';
import {runActorTransaction} from '../combat/actorTransaction.js';
import { normalizeEffectInstance, serializeEffectInstance } from "./effectModel.js";

const text = (value, maximum = 240) => String(value ?? "").trim().slice(0, maximum);

export function createEffectPersistence({
  db,
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  getRoomId = () => "",
  getUserId = () => "",
  getIsDm = () => false,
  onWarning = () => {},
  onHistory = () => {},
  runTransaction = null,
  prepareTargetMutation = null,
  onTargetCommitted = null
} = {}) {
  let unsubscribe = null;
  let listeningRoom = "";
  const path = (roomCode, id) => doc(db, "rooms", roomCode, "effects", id);

  async function save(value) {
    if (getIsDm() !== true) throw new Error("Only the room DM can apply gameplay effects.");
    const roomCode = text(value?.roomCode || getRoomId(), 32).toUpperCase();
    const createdByUid = text(value?.createdByUid || getUserId(), 180);
    const record = normalizeEffectInstance({
      ...value,
      roomCode,
      createdByUid,
      updatedAtMillis: Date.now()
    });
    if (!record || !createdByUid) throw new Error("A signed-in DM, room, and target are required.");
    const saved = { ...serializeEffectInstance(record), updatedAt: serverTimestamp() };
    let committedRecord=record;
    if (runTransaction && prepareTargetMutation) {
      let target;
      const userUid=text(getUserId(),180),scope=()=>({roomCode:text(getRoomId(),32).toUpperCase(),userUid:text(getUserId(),180)});
      await runActorTransaction({db,doc,runTransaction,roomCode,userUid,getCurrentScope:scope}, async (transaction,captureActorRevision) => {
        if(scope().roomCode!==roomCode||scope().userUid!==userUid)throw Error('The room or account changed.');
        target = await prepareTargetMutation(transaction, record, false,captureActorRevision,value.wardSourceReview?{wardSourceReview:value.wardSourceReview}:{});
        if(scope().roomCode!==roomCode||scope().userUid!==userUid)throw Error('The room or account changed.');
        committedRecord=target?.record||record;
        transaction.set(path(roomCode, record.id), {...serializeEffectInstance(committedRecord),updatedAt:serverTimestamp()});
        target?.write?.();
      });
      try { await onTargetCommitted?.(target, roomCode); } catch (error) { onWarning(error.message); }
    } else await setDoc(path(roomCode, record.id), saved);
    return committedRecord;
  }

  async function remove(value, {automaticReason = ""} = {}) {
    if (getIsDm() !== true) return false;
    const roomCode = text(value?.roomCode || getRoomId(), 32).toUpperCase();
    const id = text(value?.id || value, 180);
    if (!roomCode || !id) return false;
    if (runTransaction && prepareTargetMutation && value?.targetTokenId) {
      let target;
      const userUid=text(getUserId(),180),scope=()=>({roomCode:text(getRoomId(),32).toUpperCase(),userUid:text(getUserId(),180)});
      await runActorTransaction({db,doc,runTransaction,roomCode,userUid,getCurrentScope:scope}, async (transaction,captureActorRevision) => {
        if(scope().roomCode!==roomCode||scope().userUid!==userUid)throw Error('The room or account changed.');
        target = await prepareTargetMutation(transaction, value, true,captureActorRevision,{automaticReason});
        if(scope().roomCode!==roomCode||scope().userUid!==userUid)throw Error('The room or account changed.');
        transaction.delete(path(roomCode, id));
        target?.write?.();
      });
      try { await onTargetCommitted?.(target, roomCode); } catch (error) { onWarning(error.message); }
    } else {
      if(automaticReason)throw Error("Automatic effect cleanup requires a fresh transaction check.");
      await deleteDoc(path(roomCode, id));
    }
    return true;
  }

  function stop() {
    try { unsubscribe?.(); } catch {}
    unsubscribe = null;
    listeningRoom = "";
    onHistory([]);
  }

  function listen(roomCode, onRecords) {
    const cleanRoom = text(roomCode, 32).toUpperCase();
    if (!cleanRoom) {
      stop();
      return () => {};
    }
    if (cleanRoom === listeningRoom && unsubscribe) return unsubscribe;
    stop();
    listeningRoom = cleanRoom;
    unsubscribe = onSnapshot(
      collection(db, "rooms", cleanRoom, "effects"),
      { includeMetadataChanges: true },
      (snapshot) => {
        if (listeningRoom !== cleanRoom || snapshot.metadata?.hasPendingWrites) return;
        const records = snapshot.docs
          .map((entry) => normalizeEffectInstance({ id: entry.id, ...entry.data() }))
          .filter(Boolean);
        onHistory(records.filter(record=>isSpellTurnReviewHistoryRecord(record)));
        onRecords?.(records.filter(record=>!isSpellTurnReviewHistoryRecord(record)));
      },
      (error) => onWarning(error?.message || "Gameplay effects could not be synchronized.")
    );
    return unsubscribe;
  }

  return Object.freeze({ save, remove, listen, stop });
}
