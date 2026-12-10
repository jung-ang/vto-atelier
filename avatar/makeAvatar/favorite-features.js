 
 
export const FAVORITE_FEATURES = [
  {key: 'shoulders', label: '어깨 너비', low: '좁게', high: '넓게', hint: '정면에서 내 어깨 끝의 위치를 비교하십시오.', view: 'front', required: true, changes: ['measure-shoulder-dist-incr']},
  {key: 'neckLength', label: '목 길이', low: '짧게', high: '길게', hint: '측면에서 목과 옷깃이 만나는 모습을 떠올려 보십시오.', view: 'side', changes: ['measure-neck-height-incr']},
  {key: 'neckGirth', label: '목 굵기', low: '가늘게', high: '굵게', hint: '기본 목둘레로 만든 형태에서 조금씩 조절하십시오.', view: 'front', changes: ['measure-neck-circ-incr']},
  {key: 'chestWidth', label: '앞가슴 너비', low: '좁게', high: '넓게', hint: '어깨 너비와 별도로 가슴 앞쪽의 폭을 비교하십시오.', view: 'front', changes: ['measure-frontchest-dist-incr']},
  {key: 'chestProjection', label: '가슴 돌출', low: '덜 나오게', high: '더 나오게', hint: '측면에서 가슴 앞쪽이 도드라진 정도를 맞추세요. 가슴 근육과 따로 조절합니다.', view: 'side', changes: ['breast-point-incr']},
  {key: 'chestMuscle', label: '가슴 근육', low: '덜 도드라지게', high: '더 도드라지게', hint: '가슴 근육의 형태를 조절합니다. 앞쪽 돌출은 위 항목에서 따로 맞출 수 있습니다.', view: 'front', changes: ['torso-muscle-pectoral-incr']},
  {key: 'torsoDepth', label: '몸통 두께', low: '얇게', high: '두껍게', hint: '측면에서 가슴과 등 사이의 두께를 비교하십시오.', view: 'side', changes: ['torso-scale-depth-incr']},
  {key: 'torsoLength', label: '상체 길이', low: '짧게', high: '길게', hint: '목뒤에서 허리까지의 길이입니다.', view: 'front', changes: ['measure-napetowaist-dist-incr']},
  {key: 'armLength', label: '팔 길이', low: '짧게', high: '길게', hint: '위팔과 아래팔을 함께 조절합니다. 손목 위치를 비교하십시오.', view: 'front', changes: ['measure-upperarm-length-incr', 'measure-lowerarm-length-incr']},
  {key: 'upperArm', label: '팔뚝 굵기', low: '가늘게', high: '굵게', hint: '반팔 소매가 닿는 위팔 부분입니다.', view: 'front', changes: ['measure-upperarm-circ-incr']},
  {key: 'belly', label: '배 돌출', low: '덜 나오게', high: '더 나오게', hint: '측면에서 배가 앞으로 나온 정도를 비교하십시오.', view: 'side', changes: ['stomach-pregnant-incr']},
];

export function applyFavoriteFeatures(favoriteFeaturesArgumentsList, favoriteFeaturesValues = {}, favoriteFeaturesAvailable = null) {
  const favoriteFeaturesLocal = {...favoriteFeaturesArgumentsList.local};
  for (const fAVORITEFEATURESItem of FAVORITE_FEATURES) {
    const fieldValue = favoriteFeaturesValues?.[fAVORITEFEATURESItem.key] ?? 0;
    if (!Number.isFinite(fieldValue)) throw Error('Invalid body adjustment: ' + fAVORITEFEATURESItem.key);
    const favoriteFeaturesDelta = Math.max(-.6, Math.min(.6, fieldValue));
    if (!favoriteFeaturesDelta) continue;
    for (const changeItem of fAVORITEFEATURESItem.changes) {
      if (favoriteFeaturesAvailable && !favoriteFeaturesAvailable.has(changeItem)) throw Error('Body model does not support: ' + changeItem);
      favoriteFeaturesLocal[changeItem] = Math.max(-1, Math.min(1, (favoriteFeaturesLocal[changeItem] || 0) + favoriteFeaturesDelta));
    }
  }
  return {...favoriteFeaturesArgumentsList, phenotypes: {...favoriteFeaturesArgumentsList.phenotypes}, local:favoriteFeaturesLocal};
}
