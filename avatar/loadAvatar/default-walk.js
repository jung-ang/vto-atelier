import {fetchAsset} from '../../shared/io/asset-store.js';
import {parseBVH,retargetBVH,bakeWalkFootContacts} from './retarget.js';

const SOURCE_WALK_ID='quaternius-walk-forward-loop-v1';
export const DEFAULT_WALK_ID=SOURCE_WALK_ID+'-foot-ik';
let source;
export async function applyDefaultWalk(targetAvatar,{replace:replaceExisting=false}={}){
 if(!targetAvatar?.rig)return targetAvatar;
 const saved=targetAvatar.preparedClip;
 if(saved?.sourceId===SOURCE_WALK_ID){
  bakeWalkFootContacts(targetAvatar,saved);
  if(saved.footContactVersion)saved.sourceId=DEFAULT_WALK_ID;
  return targetAvatar;
 }
 if(saved?.sourceId===DEFAULT_WALK_ID||(!replaceExisting&&saved))return targetAvatar;
 source??=fetchAsset(new URL('../../assets/animations/walk-forward-loop.bvh',import.meta.url)).then(async assetResponse=>{
  if(!assetResponse.ok)throw Error('Default walk HTTP '+assetResponse.status);return parseBVH(await assetResponse.text());
 }).catch(caughtError=>{source=null;throw caughtError;});
 const motionClip=retargetBVH(await source,targetAvatar.rig,targetAvatar);
 bakeWalkFootContacts(targetAvatar,motionClip);
 motionClip.sourceId=motionClip.footContactVersion?DEFAULT_WALK_ID:SOURCE_WALK_ID;motionClip.title='Quaternius · Walk Forward Loop';
 targetAvatar.preparedClip=motionClip;return targetAvatar;
}
