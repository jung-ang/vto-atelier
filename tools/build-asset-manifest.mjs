import {createHash} from 'node:crypto';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

export async function buildAssetManifest(root=path.resolve(fileURLToPath(new URL('../',import.meta.url)))){
 const tracked=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
 async function assetPaths(directory='assets'){
  const result=[];for(const item of await readdir(path.join(root,directory),{withFileTypes:true})){
   const name=directory+'/'+item.name;
   if(item.isDirectory())result.push(...await assetPaths(name));
   else if(item.isFile()&&!/\.(?:tmp|lock|zpac|zprj)$/i.test(name))result.push(name);
  }return result;
 }
 const inventory=[...new Set([...tracked,...await assetPaths()])];
 const files={};
 for(const name of inventory.sort()){
  if(name==='assets/versions.json'||/\.(?:js|mjs|css|html|py|md|txt|map|cmd)$/i.test(name))continue;
  if(!/^(?:assets\/|ui\/assets\/|avatar\/makeAvatar\/|solver\/native\/.*\.wasm$)/.test(name))continue;
  const resolved=path.resolve(root,name);if(!resolved.startsWith(path.resolve(root)+path.sep))throw Error('Invalid asset path');
  try{files[name]=createHash('sha256').update(await readFile(resolved)).digest('hex');}catch(error){if(error.code!=='ENOENT')throw error;}
 }
 const result={version:1,files};
 await writeFile(path.join(root,'assets/versions.json'),JSON.stringify(result,null,2)+'\n');
 return result;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const manifest=await buildAssetManifest();console.log('Asset versions: '+Object.keys(manifest.files).length+' files');
}
