// A companion body belongs to one original paid guided cast. Table judgments
// (ground, occupancy, invisible-force interactions and simple tasks) stay with DM.
const plain = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const exact = (value, fields) => plain(value) && Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
const text = (value, maximum = 180) => typeof value === 'string' && value.trim().length > 0 && value.length <= maximum;
const identifier = value => text(value) && !value.includes('/');
const point = value => plain(value) && Number.isFinite(value.x) && value.x >= 0 && value.x <= 100 && Number.isFinite(value.y) && value.y >= 0 && value.y <= 100 && (value.elevation === null || Number.isFinite(value.elevation));

export const UNSEEN_SERVANT_BODY = Object.freeze({
  version: 1,
  kind: 'unseen-force',
  armorClass: 10,
  hitPoints: 1,
  strength: 2,
  commandMovementFeet: 15,
  placementRangeFeet: 60,
  taskRangeFeet: 60,
  canAttack: false
});

export function validGuidedCompanion(profile) {
  return exact(profile, Object.keys(UNSEEN_SERVANT_BODY)) && Object.entries(UNSEEN_SERVANT_BODY).every(([key, value]) => profile[key] === value);
}

export const UNSEEN_SERVANT_OPERATIONS = Object.freeze([
  {id:'command-task', cost:'bonus', ends:false},
  {id:'task-progress', cost:'free', ends:false},
  {id:'range-command-end', cost:'bonus', ends:true},
  {id:'destroyed-end', cost:'free', ends:true},
  {id:'dispelled-end', cost:'free', ends:true}
]);

export function validGuidedCompanionMode(mode) {
  const operations = mode?.control?.operations;
  return validGuidedCompanion(mode?.companion) && mode.duration?.kind === 'timed' && mode.duration.seconds === 3600 && mode.duration.concentration === false && exact(mode.control, ['version','operations']) && mode.control.version === 1 && Array.isArray(operations) && operations.length === UNSEEN_SERVANT_OPERATIONS.length && UNSEEN_SERVANT_OPERATIONS.every(expected => {
    const operation = operations.find(row => row?.id === expected.id);
    return exact(operation, ['id','label','cost','ends']) && text(operation.label,120) && Object.entries(expected).every(([key,value]) => operation[key] === value);
  });
}

export function guidedCompanionIdentity(request) {
  const record = request?.guided;
  if (request?.kind !== 'guided' || record?.mode?.version !== 3 || !validGuidedCompanion(record.mode.mode?.companion) || !identifier(request.id) || !identifier(record.context?.roomCode) || !identifier(request.mapId) || !identifier(request.sourceTokenId) || request.sourceCollection !== 'tokens' || !['characters', 'monsters'].includes(record.source?.kind) || !identifier(record.source.id) || request.sourceActorKey !== record.source.kind + ':' + record.source.id || !point(record.declaration?.point)) {
    throw Error('Review the original companion, public source and mapped placement.');
  }
  return {version: 1, roomCode: record.context.roomCode, castId: request.id, sourceKind: record.source.kind, sourceActorId: record.source.id};
}

export function validGuidedCompanionCapture(request) {
  if (request?.guided?.mode?.version !== 3) return true;
  try { guidedCompanionIdentity(request); return true; } catch { return false; }
}

export async function guidedCompanionTokenId(request) {
  const identity = guidedCompanionIdentity(request);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(identity)));
  return 'companion-' + [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export function createGuidedCompanionToken(request, {ownerUid, name = request?.spellName || 'Unseen servant'} = {}) {
  const identity = guidedCompanionIdentity(request);
  if (!identifier(ownerUid) || !text(name, 120)) throw Error('Choose the actual public owner and companion name.');
  const placement = request.guided.declaration.point;
  return {
    name,
    ownerUid,
    type: 'object',
    sourceType: 'custom',
    visibility: 'shared',
    imageUrl: '',
    x: placement.x,
    y: placement.y,
    elevation: placement.elevation ?? 0,
    sceneId: request.sceneId || '',
    floorId: request.floorId || '',
    mapId: request.mapId || '',
    armorClass: 10,
    currentHp: 1,
    maxHp: 1,
    movementSpeed: 0,
    guidedCompanion: {...identity, profile: {...UNSEEN_SERVANT_BODY}}
  };
}

export function isOriginalGuidedCompanion(token, request) {
  let identity;
  try { identity = guidedCompanionIdentity(request); } catch { return false; }
  const saved = token?.guidedCompanion;
  return plain(saved) && Object.keys(saved).length === Object.keys(identity).length + 1 && Object.entries(identity).every(([key, value]) => saved[key] === value) && validGuidedCompanion(saved.profile) && token.type === 'object' && token.sourceType === 'custom' && token.visibility === 'shared' && !token.linkedCharacterId && !token.linkedCharacter && !token.linkedMonsterId && !token.linkedMonster && !token.spellForm;
}
