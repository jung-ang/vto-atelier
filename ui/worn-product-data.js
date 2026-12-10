import {garmentThumbnail} from './garment-thumbnails.js';

const won = new Intl.NumberFormat('ko-KR');
const superNonIronFile = /^UNICLO_Shirts_(M|L|XL|XXL)\.garment$/i;
const uniqloSuperNonIron = {
  store: '유니클로 공식몰',
  url: 'https://www.uniqlo.com/kr/ko/products/E475945-000/01?colorDisplayCode=60',
  priceKRW: 39900,
  priceType: 'reference',
};
const priceLabels = {reference:'참고가 ', demo:'데모 가격 '};

const productDetails = {
  '슈퍼논아이론셔츠': {
    description: '유니클로 슈퍼논아이론셔츠(레귤러칼라). E475945 · 60 LIGHT BLUE · 면 100% · 레귤러핏.',
    specs: [
      ['품번', 'E475945'],
      ['컬러', '60 LIGHT BLUE'],
      ['칼라', '레귤러칼라'],
      ['핏', '레귤러핏'],
      ['소재', '면 100%'],
      ['여밈', '앞면 전체 단추'],
      ['디테일', '가슴 포켓 · 긴소매 커프스'],
      ['착장 사이즈', 'M · L · XL · XXL'],
    ],
  },
  '올리브 배색 폴로': {
    description: '올리브색 몸판에 짙은 칼라와 소맷단을 맞춘 반소매 폴로. 잔잔한 요철이 있는 몸판과 폭이 좁은 배색 단이 또렷이 구분됩니다. 허리까지 곧게 떨어지는 레귤러 핏입니다.',
    specs: [
      ['컬러', '올리브 · 블랙'],
      ['핏', '레귤러 핏'],
      ['원단 표면', '잔점처럼 촘촘한 요철'],
      ['여밈', '목 아래 단추 3개'],
      ['소매', '반소매 · 검은 배색 단'],
    ],
  },
  '레드 배색 트랙 재킷': {
    description: '검은 어깨 아래로 흰 띠가 둥글게 지나가는 트랙 재킷. 가슴에서 양 소매까지 이어지는 배색이 붉은 몸판과 만납니다. 앞지퍼를 올리면 칼라가 목을 감쌉니다.',
    specs: [
      ['컬러', '레드 · 화이트 · 블랙'],
      ['칼라', '짧은 스탠드칼라'],
      ['원단 표면', '세로로 이어지는 가는 편직 결'],
      ['여밈', '앞면 전체 지퍼'],
      ['마감', '검은 소맷단과 밑단 밴드'],
    ],
  },
  '버건디 라인 폴로': {
    description: '짙은 버건디색에 가는 선을 두른 반소매 폴로. 몸판과 칼라의 색이 자연스럽게 이어지고, 소매 끝에만 밝은 라인이 드러납니다. 밑단은 허리를 조이지 않고 일자로 떨어집니다.',
    specs: [
      ['컬러', '딥 버건디'],
      ['실루엣', '몸판에서 밑단까지 일자형'],
      ['원단 표면', '잔결 몸판 · 골이 잡힌 칼라'],
      ['여밈', '목 아래 단추 3개'],
      ['포인트', '소맷단의 가는 배색 라인'],
    ],
  },
  '차콜 하이넥 집업': {
    description: '목을 덮는 높은 칼라와 군더더기 없는 앞면이 특징인 차콜 집업. 몸판과 소매를 같은 색으로 이어주고, 가슴 한쪽에 작은 직사각 패치를 더했습니다.',
    specs: [
      ['컬러', '차콜 그레이'],
      ['실루엣', '허리선까지 곧게 내려오는 긴소매 재킷'],
      ['원단 표면', '무늬 없이 매끈한 겉감'],
      ['칼라', '목을 감싸는 하이넥'],
      ['여밈', '밑단부터 칼라 끝까지 이어지는 앞지퍼'],
      ['디테일', '왼쪽 가슴 패치'],
    ],
  },
  '플럼 브라운 후디': {
    description: '자줏빛이 도는 브라운 컬러의 풀오버 후디. 얼굴을 감싸는 후드와 넉넉한 소매를 두고, 손목과 허리에서는 넓은 밴드로 폭을 모았습니다.',
    specs: [
      ['컬러', '플럼 브라운'],
      ['핏', '여유 있는 몸판과 긴소매'],
      ['원단 표면', '매끈한 몸판 · 결이 도드라지는 밴드'],
      ['착용 방식', '머리 위로 입는 풀오버'],
      ['마감', '손목과 밑단의 넓은 시보리'],
    ],
  },
};

export function wornProductData(entry) {
  if (!entry) return null;
  if (typeof entry === 'string') entry = {title: entry};
  const source = entry.path || entry.asset || entry.id || entry.title;
  if (!source || entry.slot === 'lower' || entry.kind === 'pants' || source === '선택 없음') return null;
  const path = source.replace(/^asset:/, '');
  const shirt = superNonIronFile.exec(path);
  const isSuperNonIron = Boolean(shirt) || entry.productId === 'super-non-iron-shirt';
  const photo = garmentThumbnail({path, title: entry.title});
  const title = entry.productTitle || photo?.title || (entry.title || path).replace(/\.garment$/i, '');
  const details = productDetails[isSuperNonIron ? '슈퍼논아이론셔츠' : photo?.title || title];
  const commerce = entry.commerce ?? (isSuperNonIron ? uniqloSuperNonIron : {});
  const store = typeof commerce.store === 'string' && commerce.store.trim() || null;
  let storeUrl = null;
  if (store && typeof commerce.url === 'string') {
    try {
      const link = new URL(commerce.url);
      if (link.protocol === 'https:') storeUrl = link.href;
    } catch {}
  }
  return {
    title,
    description: details?.description || '',
    specs: details?.specs || [],
    brand: commerce.brand || (isSuperNonIron ? 'UNIQLO' : 'ATELIER WARDROBE'),
    size: entry.size || shirt?.[1] || null,
    thumbnail: photo?.url ?? null,
    price: Number.isSafeInteger(commerce.priceKRW) && commerce.priceKRW >= 0
      ? (priceLabels[commerce.priceType] || '') + won.format(commerce.priceKRW) + '원' : null,
    store,
    storeUrl,
  };
}
