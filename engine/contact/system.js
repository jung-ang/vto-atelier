






export function linearContactData(meshGroups,linearContactDataCount){
 const linearContactDataData=new Float32Array(linearContactDataCount*16);
 for(let elementIndex=0;elementIndex<linearContactDataCount;elementIndex++){linearContactDataData[16*elementIndex+12]=100000;linearContactDataData[16*elementIndex+13]=.03;linearContactDataData[16*elementIndex+14]=1;}
 for(const currentGroup of meshGroups)for(const garmentPanel of currentGroup.materialPanels||[]){
  const linearContactDataComponentIndex=garmentPanel.material?.stretchU,linearContactDataMu=garmentPanel.material?.friction;
  if(!Number.isInteger(garmentPanel.start)||!Number.isInteger(garmentPanel.count)||garmentPanel.start<0||garmentPanel.count<0||garmentPanel.start+garmentPanel.count>currentGroup.count)throw Error('Invalid contact material range');
  for(let panelStart=garmentPanel.start;panelStart<garmentPanel.start+garmentPanel.count;panelStart++){
   const linearContactDataIndex=currentGroup.start+panelStart;if(linearContactDataIndex<currentGroup.start||linearContactDataIndex>=currentGroup.start+currentGroup.count)throw Error('Invalid contact material range');
   if(Number.isFinite(linearContactDataComponentIndex)&&linearContactDataComponentIndex>0&&Number.isFinite(Math.fround(linearContactDataComponentIndex)))linearContactDataData[16*linearContactDataIndex+12]=linearContactDataComponentIndex;
   if(Number.isFinite(linearContactDataMu)&&linearContactDataMu>=0&&linearContactDataMu<=1)linearContactDataData[16*linearContactDataIndex+13]=linearContactDataMu;
  }
 }
 for(const currentGroup of meshGroups)if(currentGroup.simulation?.solidProximity===false)for(let elementIndex=0;elementIndex<currentGroup.count;elementIndex++)linearContactDataData[16*(currentGroup.start+elementIndex)+14]=0;
 return linearContactDataData;
}
