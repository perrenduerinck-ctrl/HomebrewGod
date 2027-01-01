import {test as base,expect} from '@playwright/test';
import {createPublicAssetCache} from './publicAssetCache.mjs';
const deployedUrl=process.env.PLAYWRIGHT_BASE_URL||'',cache=/^https?:\/\//.test(deployedUrl)?createPublicAssetCache(deployedUrl):null;
export const test=base.extend({
 context:async({context},use)=>{if(cache)await cache.attach(context);await use(context);}
});
export {expect};
