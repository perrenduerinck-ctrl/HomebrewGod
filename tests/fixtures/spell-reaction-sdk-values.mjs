import assert from 'node:assert/strict';
import {doc,Timestamp,GeoPoint,Bytes} from 'firebase/firestore';
export const reactionSdkValues=(db,room)=>({savedAt:Timestamp.fromMillis(123456),savedReference:doc(db,'rooms',room,'characters','saved-reference'),savedPoint:new GeoPoint(12,34),savedBytes:Bytes.fromUint8Array(Uint8Array.from([1,2,3]))});
export function assertReactionSdkValues(value,room){assert(value.savedAt instanceof Timestamp);assert.equal(value.savedAt.toMillis(),123456);assert.equal(value.savedReference.path,'rooms/'+room+'/characters/saved-reference');assert(value.savedPoint instanceof GeoPoint);assert.equal(value.savedPoint.latitude,12);assert.equal(value.savedPoint.longitude,34);assert(value.savedBytes instanceof Bytes);assert.equal(value.savedBytes.toBase64(),'AQID');}
