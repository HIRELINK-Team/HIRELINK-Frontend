export function hasResidenceExpired(expirationDate: string | null | undefined) {
  if (!expirationDate) return false;
  const expiration = new Date(`${expirationDate}T00:00:00`);
  if (Number.isNaN(expiration.getTime())) return false;
  const today = new Date();
  const todayStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  return expiration < todayStart;
}
