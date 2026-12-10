const finiteArray = (value, count) => Array.isArray(value) && value.length === count && value.every(Number.isFinite);
const numericRecord = value => value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length <= 256 && Object.values(value).every(Number.isFinite);

export function normalizeAvatarEditorState(value) {
  if (value?.version !== 1 || !finiteArray(value.vals, 9) || !Array.isArray(value.offset) || value.offset.length > 64 || !value.offset.every(Number.isFinite)) return null;
  if (!numericRecord(value.features ?? {}) || !numericRecord(value.lengthTargets ?? {})) return null;
  if (value.refined && (!numericRecord(value.refined.phenotypes) || !numericRecord(value.refined.local))) return null;
  return {
    version: 1,
    preset: ['slim', 'standard', 'large'].includes(value.preset) ? value.preset : null,
    vals: value.vals.slice(),
    offset: value.offset.slice(),
    features: {...value.features},
    lengthTargets: {...value.lengthTargets},
    independentLengths: value.independentLengths === true,
    ...(value.refined ? {refined: {phenotypes: {...value.refined.phenotypes}, local: {...value.refined.local}}} : {}),
  };
}
