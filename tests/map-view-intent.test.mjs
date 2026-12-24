import {test} from 'node:test';
import assert from 'node:assert/strict';
import {roomMapViewFields, changedToSharedRoomMap} from '../battleMap/mapViewIntent.js';

test('explicit puzzle and ordinary map choices clear the current floor without changing saved content', () => {
  const room = {activeSceneId:'keep', activeFloorId:'keep', puzzleTiles:[{key:'0,0'}], scenes:{keep:{name:'Saved'}}};
  for (const mode of ['board','focus','single']) {
    const fields = roomMapViewFields(mode, mode === 'focus' ? '0,0' : null);
    assert.deepEqual(Object.keys(fields).sort(), ['activeFloorId','activePuzzleTileKey','activeSceneId','puzzleViewMode']);
    assert.equal(fields.activeFloorId, '');
    assert.equal(fields.activeSceneId, '');
    assert.deepEqual({...room,...fields}.scenes, room.scenes);
    assert.equal(changedToSharedRoomMap(room, {...room,...fields}), true);
  }
  assert.throws(() => roomMapViewFields('unknown'));
});

test('room ticks and floor acknowledgments do not steal the current view', () => {
  const room = {...roomMapViewFields('focus','0,0'),currentMap:{id:'0,0',url:'one'}};
  assert.equal(changedToSharedRoomMap(room,{...room,updatedAt:42,worldTime:43}),false);
  assert.equal(changedToSharedRoomMap(room,{...room,activeSceneId:'dungeon',activeFloorId:'ground'}),false);
  assert.equal(changedToSharedRoomMap(room,{...room,puzzleViewMode:'board'}),true);
  assert.equal(changedToSharedRoomMap(room,{...room,currentMap:{id:'1,0',url:'two'}}),true);
  assert.equal(changedToSharedRoomMap(room,{...room,puzzleViewMode:undefined}),false);
});
