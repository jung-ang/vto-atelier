import {crc32} from '../shared/io/zip.js';
const crc=crcFirst=>crcFirst?crc32(new Uint8Array(crcFirst.buffer,crcFirst.byteOffset,crcFirst.byteLength)):0;
export function backgroundMotionKey(targetAvatar,backgroundMotionKeyPart){
 const avatarPreparedClip=targetAvatar.preparedClip;if(!avatarPreparedClip)return null;

 const skeletonRig=crc(new TextEncoder().encode(JSON.stringify(targetAvatar.rig)));
 return JSON.stringify([2,'full-body-vertex-centroid-7mm-pelvis-seat-v2',skeletonRig,crc(targetAvatar.vertices),crc(targetAvatar.indices),crc(targetAvatar.packed),crc(targetAvatar.identity),crc(avatarPreparedClip.data),crc(avatarPreparedClip.intro),avatarPreparedClip.frames,avatarPreparedClip.introFrames,avatarPreparedClip.frameTime,crc(backgroundMotionKeyPart.p),crc(backgroundMotionKeyPart.r),crc(backgroundMotionKeyPart.idx),crc(backgroundMotionKeyPart.mobility),backgroundMotionKeyPart.crotch]);
}
export function backgroundFrame(backgroundFramePack,backgroundFrameTime){const backgroundFrameTick=Math.max(0,Math.round(backgroundFrameTime/backgroundFramePack.frameTime)),backgroundFrameIntro=backgroundFrameTick<backgroundFramePack.introFrames,backgroundFrameFrame=backgroundFrameIntro?backgroundFrameTick:backgroundFrameTick%backgroundFramePack.frames,backgroundFrameSource=backgroundFrameIntro?backgroundFramePack.intro:backgroundFramePack.loop;return backgroundFrameSource.subarray(backgroundFrameFrame*backgroundFramePack.count*3,(backgroundFrameFrame+1)*backgroundFramePack.count*3);}
export function applyBackgroundTargets(mesh,pins,previousTime,time,amount=1,previousAmount=1){
 if(!pins)return;
 const offset=mesh.p.length;
 for(const group of mesh.groups){
  if(!group.motionFrames)continue;
  group.backgroundLivePose=amount<1;
  if(amount!==1 && previousAmount!==1)continue;
  const write=(target,source)=>{
   for(let j=4*group.start,i=0;i<source.length;i+=3,j+=4){
    pins[target+j]=source[i];pins[target+j+1]=source[i+1];pins[target+j+2]=source[i+2];
   }
  };
  if(amount===1)write(0,backgroundFrame(group.motionFrames,time));
  if(previousAmount===1)write(offset,backgroundFrame(group.motionFrames,previousTime));
 }
}
