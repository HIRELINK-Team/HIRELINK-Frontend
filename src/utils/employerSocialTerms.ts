export function getEmployerTermContentId(name: string) {
  name = name.replace(/\s/g, '');
  if (name.includes('제3자')) return 'third-party';
  if (name.includes('마케팅') || name.includes('광고')) return 'marketing';
  if (name.includes('수집')) return 'collection';
  if (name.includes('처리방침')) return 'privacy';
  if (name.includes('이용약관')) return 'service';
  return null;
}
