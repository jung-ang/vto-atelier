                                                                             
                                                                                    
import fs from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {decodePrepared,encodePrepared} from '../shared/io/precomputed.js';
import {decodeStartupGraph} from '../shared/io/startup-graph.js';
import {bakeBackdropPants,backdropPantsKey} from '../garment/backdrop-pants-core.js';
import {backgroundMotionKey} from '../garment/background-motion-file.js';
import {packGarments} from '../garment/blend.js';
import {CPUPhysics} from '../simulation/cpu-physics.js';
import {AvatarPlayback} from '../simulation/physics-policy.js';
import {applyDefaultWalk} from '../avatar/loadAvatar/default-walk.js';

const root=new URL('../',import.meta.url);
globalThis.fetch=async input=>new Response(await fs.readFile(new URL(input)));
const startup=decodeStartupGraph(decodePrepared(gunzipSync(await fs.readFile(new URL('assets/base.startup.bin.gz',root)))));
const {avatar,options}=startup;
await applyDefaultWalk(avatar,{replace:true});
const pantsOptions={hem:options.pantsHem,legHem:options.legHem,triangleMode:options.constraintModel==='triangle',density:options.sourceMaterial==='garment'};
const pantsURL=new URL('assets/base.backdrop-pants.bin.gz',root);
let part;
try{part=decodePrepared(gunzipSync(await fs.readFile(pantsURL))).part;}catch(error){if(error.code!=='ENOENT')throw error;}
const rebuildPants=part?.backdrop?.key!==backdropPantsKey(avatar,pantsOptions);
if(rebuildPants)part=await bakeBackdropPants(avatar,pantsOptions);
delete part.motionFrames;
const mesh=packGarments([part],p=>p.prepared.material);
const physics=new CPUPhysics({avatar,mesh,settings:{frameTime:1/60,substeps:10,materialResponse:'linear',adaptive:false,native:false,cloth:false,self:false,bodyFaceGrid:true,bodyCombinedQueries:true}});
physics.playback=new AvatarPlayback({returnDuration:2});physics.playback.time=-1/60;physics.walking=true;
const clip=avatar.preparedClip,vertices=part.p.length/4;
const motion={version:1,signature:backgroundMotionKey(avatar,part),count:vertices,frameTime:1/60,introFrames:clip.introFrames,frames:clip.frames,intro:new Float32Array(clip.introFrames*vertices*3),loop:new Float32Array(clip.frames*vertices*3)};
for(let frame=0;frame<clip.introFrames+clip.frames;frame++){
 physics.tick();
 const target=frame<clip.introFrames?motion.intro:motion.loop,index=frame<clip.introFrames?frame:frame%clip.frames;
 for(let i=0;i<vertices;i++)for(let k=0;k<3;k++)target[(index*vertices+i)*3+k]=physics.p[4*i+k];
 if(frame%15===0)console.log('Background motion',frame,'/',clip.introFrames+clip.frames);
}
if(!motion.intro.every(Number.isFinite)||!motion.loop.every(Number.isFinite))throw Error('Invalid background motion');
                                                                                 
if(rebuildPants)await fs.writeFile(pantsURL,gzipSync(encodePrepared({version:1,part})));
await fs.writeFile(new URL('assets/base.backdrop-motion.bin.gz',root),gzipSync(encodePrepared(motion)));
console.log(JSON.stringify({vertices,frames:motion.frames,introFrames:motion.introFrames,signature:motion.signature}));
