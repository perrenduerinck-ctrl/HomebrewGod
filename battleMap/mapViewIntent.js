const text = value => String(value ?? '').trim();
const modes = ['board', 'focus', 'single'];

// A room/puzzle selection leaves the floor view, keeping saved floors intact.
export function roomMapViewFields(mode = 'single', tileKey = null) {
  if (!modes.includes(mode)) throw new Error('Choose a supported map view.');
  return {puzzleViewMode: mode, activePuzzleTileKey: tileKey || null, activeSceneId: '', activeFloorId: ''};
}

// Ignore background room ticks and floor-selection acknowledgments, which
// must not reset a DM's in-progress navigation to a floor.
export function changedToSharedRoomMap(previous = {}, next = {}) {
  if (text(next.activeSceneId) || text(next.activeFloorId) || !modes.includes(next.puzzleViewMode)) return false;
  const key = room => JSON.stringify([
    text(room.activeSceneId), text(room.activeFloorId), room.puzzleViewMode || '',
    text(room.activePuzzleTileKey), text(room.currentMap?.id || room.currentMapId),
    text(room.currentMap?.url || room.currentMapUrl)
  ]);
  return key(previous) !== key(next);
}
