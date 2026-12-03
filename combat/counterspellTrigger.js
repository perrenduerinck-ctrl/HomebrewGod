import { validForcedMovementScale } from '../spells/spellForcedMovement.js';
const number = value => typeof value === 'number' && Number.isFinite(value);
export function captureInterruptionPosition(token = {}) {
  const x = Number(token.x), y = Number(token.y), rawElevation = token.elevation ?? token.elevationFeet;
  if (token.x == null || token.y == null || token.x === '' || token.y === '' || !number(x) || !number(y) || x < 0 || x > 100 || y < 0 || y > 100) return null;
  const elevation = rawElevation == null || rawElevation === '' ? null : Number(rawElevation);
  if (elevation !== null && (!number(elevation) || Math.abs(elevation) > 1000)) return null;
  return { x, y, elevation };
}
export function validInterruptionPosition(position) {
  return position === null || Boolean(position && Object.keys(position).every(key=>['x','y','elevation'].includes(key)) && number(position.x) && number(position.y) && position.x >= 0 && position.x <= 100 &&
    position.y >= 0 && position.y <= 100 && (position.elevation === null || number(position.elevation) && Math.abs(position.elevation) <= 1000));
}
export function counterspellRangeReview(caster, reactor, scale, rangeFeet = 60) {
  if (!number(rangeFeet) || rangeFeet < 1 || rangeFeet > 1000) throw new Error('Use a valid interruption range.');
  if (!validInterruptionPosition(caster) || !validInterruptionPosition(reactor)) throw new Error('Review valid casting and reacting positions.');
  if (!caster || !reactor || !validForcedMovementScale(scale)) return { status: 'unknown', reason: 'The saved positions or map scale are unavailable. The DM must confirm range.' };
  const horizontalFeet = Math.hypot((reactor.x - caster.x) * scale.feetPerPercentX, (reactor.y - caster.y) * scale.feetPerPercentY);
  const distanceFeet = caster.elevation == null || reactor.elevation == null ? null : Math.hypot(horizontalFeet, reactor.elevation - caster.elevation);
  if ((distanceFeet ?? horizontalFeet) > rangeFeet + .000001) return { status: 'out-of-range', distanceFeet: distanceFeet ?? horizontalFeet, reason: 'The casting creature is beyond ' + rangeFeet + ' feet.' };
  return distanceFeet == null ? { status: 'unknown', horizontalFeet, reason: 'Confirm the vertical separation and total range with the DM.' } : { status: 'in-range', distanceFeet };
}
export function confirmCounterspellTrigger({ range, canSeeCasting, rangeConfirmed = false, reason = '' }) {
  if (canSeeCasting !== true) throw new Error('The DM must confirm that this creature can see the spell being cast.');
  if (range.status === 'out-of-range') throw new Error(range.reason);
  if (range.status !== 'in-range' && (rangeConfirmed !== true || typeof reason !== 'string' || !reason.trim() || reason.length > 500)) {
    throw new Error('Confirm the unknown range and record how the DM checked it before spending Counterspell.');
  }
  return { canSeeCasting: true, range: range.status === 'in-range' ? 'measured' : 'confirmed-by-dm',
    ...(range.distanceFeet != null ? { distanceFeet: range.distanceFeet } : {}),
    ...(range.status === 'in-range' ? {} : { reason: reason.trim() }) };
}
export function validCounterspellTriggerReceipt(receipt) {
  return Boolean(receipt && receipt.canSeeCasting === true && ['measured', 'confirmed-by-dm'].includes(receipt.range) &&
    Object.keys(receipt).every(key => ['canSeeCasting', 'range', 'distanceFeet', 'reason'].includes(key)) &&
    (!Object.hasOwn(receipt,'distanceFeet') || number(receipt.distanceFeet) && receipt.distanceFeet>=0 && receipt.distanceFeet<=60.000001) &&
    (!Object.hasOwn(receipt,'reason') || typeof receipt.reason==='string' && receipt.reason.length<=500) &&
    (receipt.range !== 'measured' || number(receipt.distanceFeet) && receipt.distanceFeet >= 0 && receipt.distanceFeet <= 60.000001) &&
    (receipt.range !== 'confirmed-by-dm' || typeof receipt.reason === 'string' && receipt.reason.trim().length > 0 && receipt.reason.length <= 500));
}
