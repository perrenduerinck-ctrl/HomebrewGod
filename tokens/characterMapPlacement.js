export function characterMapPlacementState({supported=false,roomCode='',isDm=false,hasMap=false,existingTokenId='',characterId='',portraitUrl='',dirty=false,busy=false}={}){
 const label=existingTokenId?(dirty?'Save & View on Current Map':'View on Current Map'):dirty?'Save & Add to Current Map':'Add to Current Map';
 const reason=!supported?'Map token controls are unavailable.':!roomCode?'Open a room first.':!characterId?'Save this character first.':!hasMap?'Load a battle map or puzzle map first.':busy?'Wait for the current character action to finish.':existingTokenId?'This character already has a token on the current map. Open and select it.':!isDm?'The room DM needs to add your character to this map.':!portraitUrl?'Places a named token using this character’s initial. You can add a portrait later.':dirty?'Saves the latest character changes and places its linked token on the current map.':'Places a linked token at the center of the current map, using this character’s portrait, HP and Armor Class.';
 return {label,reason,available:Boolean(supported&&roomCode&&characterId&&hasMap&&!busy&&(existingTokenId||isDm))};
}

// Reuse an existing controlled token on this view. Never move an older token
// from another floor/tile, and never navigate a different room after an await.
export async function addCharacterToCurrentMap({character,getScope,findToken,createToken,showMap,selectToken}){
 const initial=getScope(),sameScope=()=>{const now=getScope();return now.roomCode===initial.roomCode&&now.userUid===initial.userUid&&now.viewKey===initial.viewKey;};
 if(!initial.roomCode||!initial.userUid)throw Error('Open a room before adding this character to the map.');
 const existing=await findToken(character);if(!sameScope())throw Error('The room, map or account changed. Add the character again on the current map.');
 let token=existing||await createToken(character);
 if(!sameScope())throw Error('The token was added to the original map. The room, map or account changed, so it was not opened.');
 if(!token?.id)throw Error('The map token could not be found. Refresh the room and try again.');
 await showMap();if(!sameScope())throw Error('The room, map or account changed before the token could be selected.');
 // Opening the map starts its token listeners and can reset an older cache.
 // Load after that initialization, as the existing map targeting flow does.
 token=await findToken(character);if(!sameScope())throw Error('The room, map or account changed before the token could be shown.');if(!token?.id)throw Error('The token is no longer on this map. Refresh the room before trying again.');
 selectToken(token);return {token,created:!existing};
}
