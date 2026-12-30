import {test, expect} from '@playwright/test';

const firebase = 'https://www.gstatic.com/firebasejs/10.12.5/';
const image = name => 'https://example.test/puzzle-' + name + '.svg';

async function openApp(page, name) {
  page.setDefaultTimeout(15000);
  await page.route('https://example.test/puzzle-*.svg', route => route.fulfill({
    contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200"><rect width="1600" height="1200" fill="' + (route.request().url().includes('two') ? '#228855' : '#224488') + '"/></svg>'
  }));
  await page.goto('?firebaseEmulator=1&smokeTest=1');
  await expect(page.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS', {timeout:60000});
  await page.locator('#guestNameInput').fill(name);
  await page.locator('#guestButton').click();
  await expect(page.locator('#lobbyScreen')).toBeVisible();
}
async function battle(page) {
  await page.evaluate(() => window.__HOMEBREW_GOD_RELEASE_TEST__.openScreen('battle'));
}
async function setup(page, withFloor = false) {
  await openApp(page, 'Puzzle navigator');
  await page.locator('#roomNameInput').fill('Puzzle navigation');
  await page.locator('#createRoomButton').click();
  await expect(page.locator('#roomCodeText')).toHaveText(/^[A-Z0-9]+-[A-Z0-9]+$/);
  const roomCode = (await page.locator('#roomCodeText').textContent()).trim();
  await page.evaluate(async ({base, roomCode, withFloor}) => {
    const {getFirestore, doc, setDoc, updateDoc, serverTimestamp} = await import(base + 'firebase-firestore.js'), db = getFirestore();
    for (const tile of [{key:'0,0',name:'Puzzle one',x:0,y:0,url:'https://example.test/puzzle-one.svg'}, {key:'1,0',name:'Puzzle two',x:1,y:0,url:'https://example.test/puzzle-two.svg'}]) {
      await setDoc(doc(db, 'rooms', roomCode, 'puzzleTiles', tile.key), tile);
    }
    await setDoc(doc(db, 'rooms', roomCode, 'maps', 'regular'), {name:'Regular saved map',url:'https://example.test/puzzle-regular.svg',createdAt:serverTimestamp()});
    if (withFloor) {
      const {normalizeScene, normalizeFloor} = await import('/battleMap/sceneModel.js');
      await setDoc(doc(db, 'rooms', roomCode, 'scenes', 'dungeon'), normalizeScene({id:'dungeon',roomCode,name:'Saved dungeon'}));
      await setDoc(doc(db, 'rooms', roomCode, 'scenes', 'dungeon', 'floors', 'ground'), normalizeFloor({id:'ground',sceneId:'dungeon',roomCode,name:'Saved floor',map:{id:'saved-floor-map',name:'Floor picture',url:'https://example.test/puzzle-floor.svg'}}));
    }
    await updateDoc(doc(db, 'rooms', roomCode), {puzzleViewMode:'focus',activePuzzleTileKey:'0,0',currentMap:{id:'0,0',name:'Puzzle one',url:'https://example.test/puzzle-one.svg',puzzleTileKey:'0,0'}});
  }, {base:firebase, roomCode, withFloor});
  await battle(page);
  await expect(page.locator('#battleMapImage')).toHaveAttribute('src', image('one'));
  return roomCode;
}
async function savedFloor(page) {
  await page.locator('[data-floor-manage-toggle]').click();
  await page.locator('[data-floor-location]').selectOption('dungeon');
  await expect(page.locator('[data-floor-jump]')).toHaveValue('ground');
  await page.keyboard.press('Escape');
  await expect(page.locator('#battleMapImage')).toHaveAttribute('src', image('floor'));
}
async function reloadBattle(page) {
  await page.reload();
  await expect(page.locator('#homebrewGodSmokeResult')).toContainText('SMOKE TEST PASS', {timeout:60000});
  await battle(page);
}
for (const withFloor of [false, true]) test('puzzle navigation ' + (withFloor ? 'with an existing floor' : 'without floors') + ' unfocuses, switches tile image and survives reload', async ({page}) => {
  test.setTimeout(120000);
  await page.setViewportSize({width:1600,height:1000});
  const dialogs=[];
  page.on('dialog', async dialog => { dialogs.push(dialog.message()); await dialog.dismiss(); });
  const roomCode = await setup(page, withFloor);
  if (withFloor) await savedFloor(page);
  // Keep the original builder control usable as well as the new shortcut.
  await page.locator('#homebrewGodSidebar [data-sidebar-target="mapBuilder"]').click();
  await page.locator('#centerPuzzleBoardButton').click();
  await expect(page.locator('#puzzleMapStatus')).toContainText('Showing full puzzle board');
  await page.locator('[data-tool-drawer-close]').click();
  await expect(page.locator('#puzzleMapBoard')).toBeVisible();
  await expect(page.locator('#battleMapViewer')).toBeHidden();
  await expect(page.locator('#puzzleMapBoard .map-tile')).toHaveCount(2);
  // Artwork edges meet without the placement-anchor frame from the screenshot.
  const edges = await page.locator('#puzzleMapBoard').evaluate(board => {
    const tiles=[...board.querySelectorAll('.map-tile')], [left,right]=tiles.map(t=>t.getBoundingClientRect());
    return {gap:getComputedStyle(board).columnGap, edge:right.left-left.right,
      widths:tiles.map(t=>t.querySelector('img').getBoundingClientRect().width-t.getBoundingClientRect().width),
      frames:tiles.map(t=>{const s=getComputedStyle(t);return [s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth,s.borderLeftWidth,s.outlineStyle,s.boxShadow];}),
      label:getComputedStyle(board.querySelector('.map-tile.is-active .puzzle-tile-label'),'::before').content};
  });
  expect(edges.gap).toBe('0px');expect(Math.abs(edges.edge)).toBeLessThan(.05);
  for(const width of edges.widths)expect(Math.abs(width)).toBeLessThan(.05);
  for(const frame of edges.frames)expect(frame).toEqual(['0px','0px','0px','0px','none','none']);
  expect(edges.label).toContain('Selected');

  await page.locator('.map-tile[data-tile-key="1,0"] button').first().focus();
  await page.evaluate(async ({base,roomCode}) => {
    window.__puzzleTileBeforeTick = document.querySelector('.map-tile[data-tile-key="1,0"]');
    const {getFirestore,doc,updateDoc,serverTimestamp}=await import(base+'firebase-firestore.js');
    await updateDoc(doc(getFirestore(),'rooms',roomCode),{updatedAt:serverTimestamp()});
  },{base:firebase,roomCode});
  await expect(page.locator('.map-tile[data-tile-key="1,0"] button').first()).toBeFocused();
  expect(await page.evaluate(() => window.__puzzleTileBeforeTick === document.querySelector('.map-tile[data-tile-key="1,0"]'))).toBe(true);
  await reloadBattle(page);
  await expect(page.locator('[data-floor-jump]')).toHaveValue('');
  await expect(page.locator('#puzzleMapBoard')).toBeVisible();
  await page.locator('.map-tile[data-tile-key="1,0"]').getByRole('button',{name:'Focus',exact:true}).click();
  await expect(page.locator('#battleMapViewer')).toBeVisible();
  await expect(page.locator('#battleMapImage')).toHaveAttribute('src',image('two'));
  await expect(page.locator('#puzzleMapBoard')).toBeHidden();
  await expect(page.locator('#battleMapImage')).toBeVisible();
  await page.locator('#puzzleTileFocusSelect').selectOption('0,0');
  await expect(page.locator('#battleMapImage')).toHaveAttribute('src',image('one'));
  await page.locator('#zoomInButton').click();
  await page.locator('#zoomInButton').click();
  await page.locator('#battleMapViewer').evaluate(el => el.scrollTo(200,200));
  await expect(page.locator('#battleZoomText')).toHaveText('150%');
  expect(await page.locator('#battleMapViewer').evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await page.locator('#zoomResetButton').click();
  await expect(page.locator('#battleZoomText')).toHaveText('100%');
  expect(await page.locator('#battleMapViewer').evaluate(el => [el.scrollLeft,el.scrollTop])).toEqual([0,0]);
  await page.locator('#puzzleBoardReturnButton').click();
  await expect(page.locator('#puzzleMapBoard')).toBeVisible();
  if (withFloor) {
    await savedFloor(page);
    await page.locator('#puzzleTileFocusSelect').selectOption('1,0');
    await expect(page.locator('#battleMapImage')).toHaveAttribute('src',image('two'));
    const floor = await page.evaluate(async ({base,roomCode}) => { const {getFirestore,doc,getDoc}=await import(base+'firebase-firestore.js'); return (await getDoc(doc(getFirestore(),'rooms',roomCode,'scenes','dungeon','floors','ground'))).data(); },{base:firebase,roomCode});
    expect(floor.map.url).toBe(image('floor'));
  }
  // Using a normal library map must explicitly leave puzzle/floor mode.
  await page.locator('#backToRoomButton').click();
  await page.locator('#roomMapsList .row').filter({hasText:'Regular saved map'}).getByRole('button',{name:'Use Map',exact:true}).click();
  await battle(page);
  await expect(page.locator('#battleMapImage')).toHaveAttribute('src',image('regular'));
  await expect(page.locator('#puzzleMapBoard')).toBeHidden();
  await reloadBattle(page);
  await expect(page.locator('#battleMapImage')).toHaveAttribute('src',image('regular'));
  await page.locator('#puzzleBoardReturnButton').click();
  await expect(page.locator('#puzzleMapBoard .map-tile')).toHaveCount(2);
  expect(dialogs).toEqual([]);
});

test('DM and player stay in sync across board, tile, saved floor and reload; map shortcuts work on mobile', async ({page,browser,baseURL}) => {
  test.setTimeout(150000);
  await page.setViewportSize({width:1600,height:1000});
  const roomCode = await setup(page,true);
  const playerContext = await browser.newContext({baseURL,viewport:{width:1280,height:900}});
  try {
    const player = await playerContext.newPage();
    await openApp(player,'Puzzle player');
    await player.locator('#joinRoomCodeInput').fill(roomCode);
    await player.locator('#joinRoomButton').click();
    await expect(player.locator('#roomDashboardScreen')).toBeVisible();
    await battle(player);
    await expect(player.locator('#battleMapImage')).toHaveAttribute('src',image('one'));
    await expect(player.locator('#puzzleTileFocusSelect')).toBeHidden();
    await expect(player.locator('#puzzleBoardReturnButton')).toBeHidden();
    await savedFloor(page);
    await expect(player.locator('#battleMapImage')).toHaveAttribute('src',image('floor'));
    await page.locator('#puzzleBoardReturnButton').click();
    await expect(player.locator('#puzzleMapBoard')).toBeVisible();
    await expect(player.locator('#puzzleMapBoard .map-tile')).toHaveCount(2);
    await expect(player.locator('.puzzle-tile-actions')).toHaveCount(0);
    await page.setViewportSize({width:390,height:760});
    await page.keyboard.press('Escape');
    await expect(page.locator('body')).not.toHaveClass(/hg-sidebar-mobile-open/);
    expect((await page.locator('#battleTopBar').boundingBox()).height).toBeLessThanOrEqual(75);
    await page.locator('#puzzleTileFocusSelect').click();
    await page.keyboard.press('Escape');
    await page.locator('#puzzleTileFocusSelect').selectOption('1,0');
    await expect(page.locator('#battleMapImage')).toHaveAttribute('src',image('two'));
    await expect(player.locator('#battleMapImage')).toHaveAttribute('src',image('two'));
    await reloadBattle(player);
    await expect(player.locator('#battleMapImage')).toHaveAttribute('src',image('two'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
    await page.locator('#puzzleBoardReturnButton').click();
    await expect(page.locator('#puzzleMapBoard')).toBeVisible();
    await expect(player.locator('#puzzleMapBoard')).toBeVisible();
    // An oversized board must allow reaching its first column on a phone.
    await page.locator('#puzzleMapBoard').evaluate(el => el.scrollTo({left:0,top:0}));
    const boardBox = await page.locator('#puzzleMapBoard').boundingBox();
    const firstTile = page.locator('.map-tile[data-tile-key="0,0"]');
    expect((await firstTile.boundingBox()).x).toBeGreaterThanOrEqual(boardBox.x - 1);
    await firstTile.getByRole('button',{name:'Focus',exact:true}).click();
    await expect(page.locator('#battleMapImage')).toHaveAttribute('src',image('one'));
    await expect(player.locator('#battleMapImage')).toHaveAttribute('src',image('one'));
  } finally { await playerContext.close(); }
});
