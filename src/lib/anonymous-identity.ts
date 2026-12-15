export function getAnonymousAthleteLabel(athleteId: string): string {
  return /^SH-\d{3}$/.test(athleteId) ? athleteId : "匿名人才";
}
