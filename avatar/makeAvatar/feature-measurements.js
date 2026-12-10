 
 
import {jointAt} from './anny-pack.js';
import {prepareMesh, slice} from './tape.js';

export const FEATURE_MEASUREMENTS = [
  {key:'shoulders', label:'어깨 너비', method:'좌우 어깨 관절 중심 사이의 직선 거리. 피부 표면의 어깨끝·의류 어깨선과 다릅니다.'},
  {key:'armLength', label:'팔 길이 (좌우 평균)', method:'어깨→팔꿈치→손목 관절 거리의 합. 손 길이는 제외합니다.'},
  {key:'armLeft', label:'왼팔 길이', method:'왼쪽 어깨→팔꿈치→손목 관절 거리의 합.'},
  {key:'armRight', label:'오른팔 길이', method:'오른쪽 어깨→팔꿈치→손목 관절 거리의 합.'},
  {key:'upperArm', label:'위팔 둘레 (좌우 평균)', method:'각 위팔의 중간에서 팔 축에 수직인 메시 단면을 가상 줄자로 측정합니다.'},
  {key:'neckLength', label:'목 길이 (관절 기준)', method:'목 밑 neck01에서 머리 시작 head 관절까지의 직선 거리.'},
  {key:'neckGirth', label:'목둘레', method:'기존 가상 줄자로 찾은 목의 최소 단면 둘레.'},
  {key:'chestWidth', label:'가슴 단면 너비', method:'가상 줄자로 찾은 가슴 높이에서 몸통 단면의 좌우 폭. 앞가슴 표면을 따라 잰 길이는 아닙니다.'},
  {key:'torsoDepth', label:'가슴 단면 두께', method:'같은 가슴 단면에서 앞면과 뒷면 사이의 거리.'},
  {key:'chestProjection', label:'가슴 앞쪽 거리', method:'가슴 높이에서 몸통 관절 기준선(root→spine01)으로부터 앞쪽 피부까지의 거리.'},
  {key:'torsoLength', label:'상체 길이 (관절 기준)', method:'목 밑 neck01에서 허리 높이의 몸통 관절 기준선까지의 직선 거리. 등 표면 길이와 다릅니다.'},
  {key:'belly', label:'배 앞쪽 거리', method:'엉덩이 높이부터 허리·가슴 사이 중간 높이까지 복부 단면에서 몸통 관절 기준선으로부터 앞쪽 피부까지의 최대 거리.'},
];
const sub = (subFirst,subSecond) => subFirst.map((firstComponent,firstIndex)=>firstComponent-subSecond[firstIndex]);
const dot = (dotFirst,dotSecond) => dotFirst.reduce((featureMeasurementsSample,featureMeasurementsVertex,featureMeasurementsIndex)=>featureMeasurementsSample+featureMeasurementsVertex*dotSecond[featureMeasurementsIndex],0);
const unit = unitFirst => unitFirst.map(firstComponent=>firstComponent/Math.hypot(...unitFirst));
const cross = (crossFirst,crossSecond) => [crossFirst[1]*crossSecond[2]-crossFirst[2]*crossSecond[1],crossFirst[2]*crossSecond[0]-crossFirst[0]*crossSecond[2],crossFirst[0]*crossSecond[1]-crossFirst[1]*crossSecond[0]];
const distance = (distanceFirst,distanceSecond) => Math.hypot(...sub(distanceFirst,distanceSecond));
const central = (meshData,centralCoordY) => slice(meshData,centralCoordY).filter(sliceElement=>sliceElement.minx<meshData.cx && sliceElement.maxx>meshData.cx).sort((featureMeasurementsFirst,featureMeasurementsSecond)=>featureMeasurementsSecond.girth-featureMeasurementsFirst.girth)[0];

function upperArmGirth(upperArmGirthBody, upperArmGirthShoulder, upperArmGirthElbow) {
  const upperArmGirthAxis=unit(sub(upperArmGirthElbow,upperArmGirthShoulder)), upperArmGirthCoordX=unit(cross(upperArmGirthAxis,Math.abs(upperArmGirthAxis[2])<.9?[0,0,1]:[1,0,0])), upperArmGirthCoordZ=cross(upperArmGirthCoordX,upperArmGirthAxis);
  const upperArmGirthOrigin=upperArmGirthShoulder.map((shoulderItem,shoulderIndex)=>(shoulderItem+upperArmGirthElbow[shoulderIndex])/2), vertexPositions=new Float32Array(upperArmGirthBody.vertices.length);
  for(let positionIndex=0;positionIndex<vertexPositions.length;positionIndex+=3) {
    const upperArmGirthPoint=sub(Array.from(upperArmGirthBody.vertices.subarray(positionIndex,positionIndex+3)),upperArmGirthOrigin);
    vertexPositions.set([dot(upperArmGirthPoint,upperArmGirthCoordX),dot(upperArmGirthPoint,upperArmGirthAxis),dot(upperArmGirthPoint,upperArmGirthCoordZ)],positionIndex);
  }
  const upperArmGirthLoops=slice(prepareMesh(vertexPositions,upperArmGirthBody.faces,false),0);
   
  return upperArmGirthLoops.find(loopItem=>loopItem.minx<=0 && loopItem.maxx>=0 && loopItem.minz<=0 && loopItem.maxz>=0)?.girth ?? null;
}

export function measureFavoriteFeatures(measureFavoriteFeaturesPack, measureFavoriteFeaturesBody, meshData, measureFavoriteFeaturesTape) {
  const joint=entryName=>jointAt(measureFavoriteFeaturesPack,measureFavoriteFeaturesBody.joints,entryName), measureFavoriteFeaturesNeck=joint('neck01'), rootNode=joint('root'), measureFavoriteFeaturesSpine=joint('spine01');
  const axisAt=axisAtCoordY=>rootNode.map((rootItem,rootIndex)=>rootItem+(measureFavoriteFeaturesSpine[rootIndex]-rootItem)*(axisAtCoordY-rootNode[1])/(measureFavoriteFeaturesSpine[1]-rootNode[1]));
  const arm=armSide=>{
    const armFirst=joint('upperarm01.'+armSide), armEntry=joint('lowerarm01.'+armSide), armWeight=joint('wrist.'+armSide);
    return {length:distance(armFirst,armEntry)+distance(armEntry,armWeight), girth:upperArmGirth({...measureFavoriteFeaturesBody,faces:measureFavoriteFeaturesBody.faces||measureFavoriteFeaturesPack.faces},armFirst,armEntry)};
  };
  const measureFavoriteFeaturesLeft=arm('L'),measureFavoriteFeaturesRight=arm('R'), measureFavoriteFeaturesBustY=meshData.lo[1]+measureFavoriteFeaturesTape.bustHeight,measureFavoriteFeaturesWaistY=meshData.lo[1]+measureFavoriteFeaturesTape.waistHeight;
   
  let measureFavoriteFeaturesFootZ=0,measureFavoriteFeaturesFootN=0,measureFavoriteFeaturesAllZ=0;
  for(let nvIndex=0;nvIndex<meshData.nv;nvIndex++){measureFavoriteFeaturesAllZ+=meshData.P[3*nvIndex+2];if(meshData.P[3*nvIndex+1]<meshData.lo[1]+.06*meshData.height){measureFavoriteFeaturesFootZ+=meshData.P[3*nvIndex+2];measureFavoriteFeaturesFootN++;}}
  const measureFavoriteFeaturesForward=measureFavoriteFeaturesFootN && measureFavoriteFeaturesFootZ/measureFavoriteFeaturesFootN<measureFavoriteFeaturesAllZ/meshData.nv?-1:1;
  const frontDistance=(frontDistanceComponent,frontDistanceCoordY)=>frontDistanceComponent ? (measureFavoriteFeaturesForward>0?frontDistanceComponent.maxz-axisAt(frontDistanceCoordY)[2]:axisAt(frontDistanceCoordY)[2]-frontDistanceComponent.minz) : null;
  const measureFavoriteFeaturesChest=central(meshData,measureFavoriteFeaturesBustY);
  let measureFavoriteFeaturesBelly=null;
  for(let measureFavoriteFeaturesCoordY=meshData.lo[1]+measureFavoriteFeaturesTape.hipHeight;measureFavoriteFeaturesCoordY<=measureFavoriteFeaturesWaistY+(measureFavoriteFeaturesBustY-measureFavoriteFeaturesWaistY)/2+.000001;measureFavoriteFeaturesCoordY+=.005){const measureFavoriteFeaturesDifference=frontDistance(central(meshData,measureFavoriteFeaturesCoordY),measureFavoriteFeaturesCoordY);if(measureFavoriteFeaturesDifference!==null)measureFavoriteFeaturesBelly=measureFavoriteFeaturesBelly===null?measureFavoriteFeaturesDifference:Math.max(measureFavoriteFeaturesBelly,measureFavoriteFeaturesDifference);}
  const measureFavoriteFeaturesMetres={shoulders:distance(joint('upperarm01.L'),joint('upperarm01.R')),armLength:(measureFavoriteFeaturesLeft.length+measureFavoriteFeaturesRight.length)/2,armLeft:measureFavoriteFeaturesLeft.length,armRight:measureFavoriteFeaturesRight.length,
    upperArm:measureFavoriteFeaturesLeft.girth!==null&&measureFavoriteFeaturesRight.girth!==null?(measureFavoriteFeaturesLeft.girth+measureFavoriteFeaturesRight.girth)/2:null,neckLength:distance(measureFavoriteFeaturesNeck,joint('head')),neckGirth:measureFavoriteFeaturesTape.neck,
    chestWidth:measureFavoriteFeaturesTape.bustSection?.width,torsoDepth:measureFavoriteFeaturesTape.bustSection?.depth,chestProjection:frontDistance(measureFavoriteFeaturesChest,measureFavoriteFeaturesBustY),torsoLength:distance(measureFavoriteFeaturesNeck,axisAt(measureFavoriteFeaturesWaistY)),belly:measureFavoriteFeaturesBelly};
  return Object.fromEntries(FEATURE_MEASUREMENTS.map(({key:fEATUREMEASUREMENTSItem})=>[fEATUREMEASUREMENTSItem,Number.isFinite(measureFavoriteFeaturesMetres[fEATUREMEASUREMENTSItem])?measureFavoriteFeaturesMetres[fEATUREMEASUREMENTSItem]*100:null]));
}
