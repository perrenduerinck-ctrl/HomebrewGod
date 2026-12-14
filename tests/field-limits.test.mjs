import {initializeApp,deleteApp} from 'firebase/app';
import {getFirestore,doc,Timestamp,GeoPoint,Bytes} from 'firebase/firestore';
import test from "node:test";
import assert from "node:assert/strict";
import {
  assertCharacterImportSize,
  assertCharacterSerializedSize,
  CHARACTER_FIELD_LIMITS,
  countUnicodeCharacters,
  getCharacterFieldLimit,
  normalizeCharacterTextFields,
  truncateUnicode
} from "../characterCreator/fieldLimits.js";

test(
  "character field limits use the requested central categories",
  () => {
    assert.equal(
      getCharacterFieldLimit({
        path: "identity.name"
      }),
      CHARACTER_FIELD_LIMITS.name
    );
    assert.equal(
      getCharacterFieldLimit({
        path:
          "background.backstory",
        type: "textarea"
      }),
      CHARACTER_FIELD_LIMITS.backstory
    );
    assert.equal(
      getCharacterFieldLimit({
        path:
          "magic.customSpells.0.description",
        type: "textarea"
      }),
      CHARACTER_FIELD_LIMITS.spellDescription
    );
  }
);

test(
  "Unicode truncation never splits a surrogate pair",
  () => {
    const value = "A🧙B";
    const truncated =
      truncateUnicode(value, 2);

    assert.equal(truncated, "A🧙");
    assert.equal(
      countUnicodeCharacters(
        truncated
      ),
      2
    );
  }
);

test(
  "normalization limits content but leaves IDs and security metadata unchanged",
  () => {
    const longName = "N".repeat(150);
    const longId = "i".repeat(300);
    const character = {
      id: longId,
      ownerUid: longId,
      identity: {
        name: longName
      },
      background: {
        backstory:
          "B".repeat(12000)
      },
      customUnknown: {
        description:
          "D".repeat(7000)
      }
    };

    normalizeCharacterTextFields(
      character
    );

    assert.equal(
      character.identity.name
        .length,
      100
    );
    assert.equal(
      character.background
        .backstory.length,
      10000
    );
    assert.equal(
      character.id,
      longId
    );
    assert.equal(
      character.ownerUid,
      longId
    );
    assert.ok(
      character.customUnknown
        .description.length <=
      2000
    );
  }
);

test(
  "oversized imports and save payloads are rejected before persistence",
  () => {
    assert.throws(
      () => {
        assertCharacterImportSize(
          3 * 1024 * 1024
        );
      },
      /too large/i
    );
    assert.throws(
      () => {
        assertCharacterSerializedSize({
          notes:
            "x".repeat(910000)
        });
      },
      /too large/i
    );
  }
);


test('text limits preserve native database values without walking reference internals',async()=>{
 const app=initializeApp({projectId:'demo-field-limits'},'field-limit-native-values');
 try{const reference=doc(getFirestore(app),'characters','hero'),timestamp=Timestamp.fromMillis(123456),point=new GeoPoint(12,34),bytes=Bytes.fromUint8Array(new Uint8Array([1,2,3])),character={identity:{name:'N'.repeat(150)},combat:{reference,timestamp,point,bytes,metadata:[reference,timestamp]}};
  normalizeCharacterTextFields(character);assert.equal(character.identity.name.length,100);assert.equal(character.combat.reference,reference);assert.equal(character.combat.timestamp,timestamp);assert.equal(timestamp.toMillis(),123456);assert.equal(character.combat.point,point);assert.equal(character.combat.bytes,bytes);assert.equal(character.combat.metadata[0],reference);
 }finally{await deleteApp(app);}
});
