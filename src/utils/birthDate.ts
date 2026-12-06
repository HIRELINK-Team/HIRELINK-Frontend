/** Calculate full years as of the browser's current local date. */
export function getFullAge(
  birthDate: string,
  today = new Date(),
): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;

  const [year, month, day] = birthDate.split('-').map(Number);
  const date = new Date(`${birthDate}T00:00:00`);
  if (
    Number.isNaN(today.getTime()) ||
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  const hasNotHadBirthday =
    today.getMonth() < month - 1 ||
    (today.getMonth() === month - 1 && today.getDate() < day);
  const age = today.getFullYear() - year - (hasNotHadBirthday ? 1 : 0);

  return age >= 0 ? age : null;
}
