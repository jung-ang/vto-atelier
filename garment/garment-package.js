import {readBakedGarment} from './baked-garment.js';
import {FORMAT,VERSION,RIG_REGIONS,CHANNELS,readRecord} from './package-schema.js';
import {MATERIAL_IMPORT_VERSION} from './material-version.js';

const MAX_BYTES=256*1024*1024,MAX_PIXELS=16*1024*1024;
const TYPES={f32:Float32Array,f64:Float64Array,u32:Uint32Array,i32:Int32Array,u16:Uint16Array,i16:Int16Array,u8:Uint8Array,i8:Int8Array};
const fail=message=>{throw Error('Garment: '+message);};
const integer=(x,max)=>Number.isSafeInteger(x)&&x>=0&&x<max;
const keys=(object,allowed)=>{if(!object||typeof object!=='object'||Array.isArray(object))fail('invalid record');for(const key of Object.keys(object))if(!allowed.includes(key))fail('unknown field '+key);};
function finite(value){
 if(typeof value==='number'&&!Number.isFinite(value))fail('nonfinite value');
 if(ArrayBuffer.isView(value)){if(value instanceof Float32Array||value instanceof Float64Array)for(const n of value)if(!Number.isFinite(n))fail('nonfinite buffer');}
 else if(Array.isArray(value))value.forEach(finite);
 else if(value&&typeof value==='object')Object.values(value).forEach(finite);
}
async function inflate(bytes){
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(),chunks=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>MAX_BYTES)fail('expanded package too large');chunks.push(value);}}
 catch(error){await reader.cancel().catch(()=>{});throw error;}
 const result=new Uint8Array(total);let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}return result;
}
export function decodeGarmentPackage(input){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input);
 if(bytes.length<16||bytes.length>MAX_BYTES||new TextDecoder().decode(bytes.subarray(0,8))!=='VTOGRM01')fail('unsupported format');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),jsonLength=view.getUint32(8,true),binaryLength=view.getUint32(12,true),start=Math.ceil((16+jsonLength)/8)*8;
 if(jsonLength>8*1024*1024||start+binaryLength!==bytes.length)fail('invalid package length');
 const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(16,16+jsonLength)),(key,value)=>{
  if(key==='__proto__'||key==='constructor'||key==='prototype')fail('invalid property');
  if(value&&Object.hasOwn(value,'bufferType')){
   keys(value,['bufferType','byteOffset','byteLength']);const Type=TYPES[value.bufferType],{byteOffset:offset,byteLength:length}=value;
   if(!Type||!Number.isSafeInteger(offset)||!Number.isSafeInteger(length)||offset<0||length<0||offset+length>binaryLength||offset%Type.BYTES_PER_ELEMENT||length%Type.BYTES_PER_ELEMENT)fail('invalid buffer');
   const absolute=bytes.byteOffset+start+offset;
   const array=absolute%Type.BYTES_PER_ELEMENT?new Type(bytes.slice(start+offset,start+offset+length).buffer):new Type(bytes.buffer,absolute,length/Type.BYTES_PER_ELEMENT);
                                                                                 
   return value.bufferType==='u8'?array:array.slice();
  }
  return value;
 });
 keys(data,['format','version','dynamics','pieces','stitches','closures','pictures']);
 if(data.format!==FORMAT||data.version!==VERSION)fail('unsupported version');
 if(!Array.isArray(data.pieces)||!data.pieces.length||data.pieces.length>1024||!Array.isArray(data.pictures)||data.pictures.length>256||!Array.isArray(data.stitches)||!Array.isArray(data.closures))fail('invalid collections');
 finite(data);
 const imageName=id=>'image_'+id;
 function texture(t){
  const out=readRecord(t,'texture',['picture','channel']);
  const type=Object.keys(CHANNELS).find(k=>CHANNELS[k]===t.channel);
  if(type===undefined||!integer(t.picture,data.pictures.length))fail('invalid texture reference');
  return {...out,name:imageName(t.picture),type:Number(type)};
 }
 function surface(s){if(s==null)return s;return {...readRecord(s,'surface',['maps']),textures:(s.maps||[]).map(texture)};}
 function ornament(o){
  const result=readRecord(o,'ornament',['category','finish']);
  if(!['button','zipper-slider','zipper-top-stopper','zipper-bottom-stopper'].includes(o.category)||!(result.local instanceof Float32Array)||result.local.length%3||!(result.indices instanceof Uint32Array)||result.indices.length%3||result.indices.some(i=>i>=result.local.length/3)||!Array.isArray(result.anchor)||result.anchor.length!==2||!Array.isArray(result.edge)||result.edge.length!==2)fail('invalid hardware');
  return {...result,kind:o.category,material:surface(o.finish)};
 }
 function overlay(o){keys(o,['map','boundsMin','boundsMax']);return {texture:texture(o.map),lo:o.boundsMin,hi:o.boundsMax};}
 const appearance=new Map();
 const panels=data.pieces.map((p,index)=>{
  keys(p,['flatPositions','triangles','initialPositions','grainDegrees','placement','physics','finish']);
  const rest=p.flatPositions,idx=p.triangles,n=rest?.length/2;
  if(!(rest instanceof Float32Array||rest instanceof Float64Array)||!Number.isInteger(n)||n<3||n>500000||!(idx instanceof Uint32Array)||!idx.length||idx.length%3||idx.some(x=>x>=n))fail('invalid mesh');
  if(p.initialPositions&&p.initialPositions.length!==n*3)fail('invalid initial positions');
  if(!integer(p.placement?.region,RIG_REGIONS.length))fail('invalid body region');
  const placement=readRecord(p.placement,'placement',['region','surfaceRange']);
  if(p.placement.surfaceRange){
   const range=p.placement.surfaceRange;
   keys(range,['uMM','vMM','turns','levels','wrapRows']);
   for(const key of ['uMM','vMM','turns','levels'])
    if(!Array.isArray(range[key])||range[key].length!==2||!range[key].every(Number.isFinite))fail('invalid surface range');
   if(range.uMM[1]<=range.uMM[0]||range.vMM[1]<=range.vMM[0])fail('empty surface range');
   if(range.wrapRows!==undefined){
    if(!Array.isArray(range.wrapRows)||range.wrapRows.length<2||range.wrapRows.length>64)fail('invalid wrap rows');
    let previous=-Infinity;
    for(const row of range.wrapRows){
     keys(row,['vMM','uMM','turns']);
     if(!Number.isFinite(row.vMM)||row.vMM<=previous)fail('unordered wrap rows');
     for(const key of ['uMM','turns'])if(!Array.isArray(row[key])||row[key].length!==2||!row[key].every(Number.isFinite))fail('invalid wrap row');
     if(row.uMM[1]<=row.uMM[0])fail('empty wrap row');
     previous=row.vMM;
    }
   }
   placement.surfaceRange=range;
  }
  if(!Array.isArray(placement.B)||placement.B.length!==4||placement.B.some(row=>!Array.isArray(row)||row.length!==4))fail('invalid placement transform');
  const physics=readRecord(p.physics,'physics',['bendingDirections','response']);
  if(p.physics.bendingDirections)physics.bending={version:1,directional:p.physics.bendingDirections};
  if(p.physics.response)physics.sourceLaw=readRecord(p.physics.response,'response');
  if(p.finish){const s=p.finish;keys(s,['uv','front','back','prints','teeth','buttons','hardware']);
   if(s.uv&&s.uv.length!==n*2)fail('invalid texture coordinates');
   appearance.set(index,{slot:index,rest,texUV:s.uv||rest,material:surface(s.front),backMaterial:surface(s.back),decals:(s.prints||[]).map(overlay),zipperDecals:(s.teeth||[]).map(overlay),buttons:(s.buttons||[]).map(ornament),decorations:(s.hardware||[]).map(ornament)});
  }
  return {slot:index,rest,idx,n,arrangement:{...placement,name:RIG_REGIONS[p.placement.region]},material:physics,savedPositions:p.initialPositions??null,...(p.grainDegrees===undefined?{}:{grainAngle:p.grainDegrees})};
 });
 const side=s=>{keys(s,['piece','vertices','reverse']);if(!integer(s.piece,panels.length)||!Array.isArray(s.vertices)||s.vertices.some(i=>!integer(i,panels[s.piece].n)))fail('invalid stitch');return {slot:s.piece,ids:s.vertices,direction:s.reverse};};
 const seams=data.stitches.map(pair=>{if(!Array.isArray(pair)||pair.length!==2)fail('invalid stitch pair');return pair.map(side);});
 const fasteners=data.closures.map(c=>{keys(c,['attachments']);if(!Array.isArray(c.attachments)||c.attachments.length!==2)fail('invalid closure');return {kind:'button',anchors:c.attachments.map(a=>{
  keys(a,['piece','face','barycentric']);if(!integer(a.piece,panels.length)||!integer(a.face,panels[a.piece].idx.length/3)||!Array.isArray(a.barycentric)||a.barycentric.length!==3||a.barycentric.some(x=>x<-.0001||x>1.0001)||Math.abs(a.barycentric.reduce((s,x)=>s+x,0)-1)>.001)fail('invalid attachment');
  return {slot:a.piece,triangle:a.face,weights:a.barycentric};
 })};});
 for(const image of data.pictures){keys(image,['width','height','encoding','content']);if(!integer(image.width-1,2048)||!integer(image.height-1,2048)||!['image/png','image/webp'].includes(image.encoding)||!(image.content instanceof Uint8Array))fail('invalid picture');}
 if(data.pictures.reduce((n,p)=>n+p.width*p.height,0)>MAX_PIXELS)fail('picture budget exceeded');
 const simulation=readRecord(data.dynamics,'simulation');
 if(!simulation||!(simulation.frameTime>0&&simulation.frameTime<=.1)||!integer(simulation.cgIterations-1,10000)||![0,1].includes(simulation.finishMode)||!(simulation.givenResidual>=0&&simulation.givenResidual<=1)||!['solidProximity','solidTriangleToClothVertex','solidVertexToClothTriangle'].every(k=>typeof simulation[k]==='boolean'))fail('invalid dynamics');
 return {doc:{materialImportVersion:MATERIAL_IMPORT_VERSION,simulation,panels,seams,fasteners,appearance,images:new Map(),issues:[],source:'의상'},pictures:data.pictures};
}
export async function readGarment(file,{decodeImages=true,precompute=true,precomputeURL,fetcher}={}){
 if(!/\.garment$/i.test(file.name)||file.size<=0||file.size>MAX_BYTES)fail('expected .garment package');
 const input=new Uint8Array(await file.arrayBuffer()),bytes=input[0]===31&&input[1]===139?await inflate(input):input;
 const {doc,pictures}=decodeGarmentPackage(bytes);
 if(precompute)await readBakedGarment(bytes,doc,{name:file.name,url:precomputeURL,fetcher});else doc.precomputation={status:'absent'};
 try{for(const [id,image]of pictures.entries()){
  if(decodeImages&&typeof createImageBitmap==='function'){
   const bitmap=await createImageBitmap(new Blob([image.content],{type:image.encoding}));
   if(bitmap.width!==image.width||bitmap.height!==image.height){bitmap.close();fail('picture dimensions mismatch');}
   doc.images.set('image_'+id,bitmap);
  }else doc.images.set('image_'+id,{bytes:image.content});
 }}catch(error){for(const image of doc.images.values())image.close?.();throw error;}
 return doc;
}
