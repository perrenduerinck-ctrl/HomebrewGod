import {test,expect} from '@playwright/test';

for(const viewport of [{name:'desktop',width:1400,height:900},{name:'phone',width:390,height:844}]){
  test(`class disease immunity follows actual creator levels and reload on ${viewport.name}`,async({page})=>{
    await page.setViewportSize(viewport);
    await page.goto('tests/browser-pages/character-creator-performance.html',{waitUntil:'domcontentloaded'});
    await expect(page.locator('body')).toHaveAttribute('data-test-status','ready');
    const results=await page.evaluate(async()=>{
      const {getDiseaseImmunityContext}=await import(new URL('../../effects/diseaseImmunity.js',location.href).href);
      const creator=window.__CHARACTER_CREATOR_PERFORMANCE__,results=[];
      for(const [classId,level,otherClass,otherLevel] of [['paladin',2,'druid',18],['paladin',3,'druid',17],['paladin',19,'druid',1],['monk',9,'cleric',11],['monk',10,'cleric',10]]){
        const draft=structuredClone(creator.getDraft());draft.id='disease-hero';draft.classProgression={totalLevel:20,classes:[{entryId:'first',classId,className:classId,level},{entryId:'second',classId:otherClass,className:otherClass,level:otherLevel}],levelOrder:[...Array(level).fill('first'),...Array(otherLevel).fill('second')]};
        creator.replaceDraft(draft,{characterId:'disease-hero',skipDiscardGuard:true});
        const saved=creator.getCharacter(),read=actor=>getDiseaseImmunityContext({actor:{...actor,id:'disease-hero'},actorKey:'characters:disease-hero',token:{id:'body',linkedCharacterId:'disease-hero'}}).status;
        const status=read(saved);creator.replaceDraft({...JSON.parse(JSON.stringify(saved)),id:'disease-hero'},{characterId:'disease-hero',skipDiscardGuard:true});
        results.push({classId,level,status,reloaded:read(creator.getCharacter())});
      }
      return results;
    });
    expect(results).toEqual([
      {classId:'paladin',level:2,status:'review',reloaded:'review'},
      {classId:'paladin',level:3,status:'immune',reloaded:'immune'},
      {classId:'paladin',level:19,status:'immune',reloaded:'immune'},
      {classId:'monk',level:9,status:'review',reloaded:'review'},
      {classId:'monk',level:10,status:'immune',reloaded:'immune'}
    ]);
  });
}
