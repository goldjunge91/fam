export function checkProductionEnvironment(output: string) {
  const problems: string[] = [];
  const values = new Map<string, string>();
  for (const line of output.split(/\r?\n/)) {
    const match = /^(EXPO_PUBLIC_[A-Z_]+)=(.*)$/.exec(line);
    if (!match) continue;
    const value = match[2].trim();
    values.set(match[1], value);
    if (
      ['EXPO_PUBLIC_ADS_ENABLED', 'EXPO_PUBLIC_DEV_TOOLS'].includes(match[1]) &&
      !['false', '0'].includes(value.toLowerCase())
    ) {
      problems.push(`${match[1]} muss in Produktion ausgeschaltet bleiben.`);
    }
  }
  if (values.get('EXPO_PUBLIC_SUPABASE_URL') !== 'https://ivvebtqasotqpikuydov.supabase.co') {
    problems.push('EXPO_PUBLIC_SUPABASE_URL fehlt oder gehört zum falschen Projekt.');
  }
  if (!values.get('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY')?.startsWith('sb_publishable_')) {
    problems.push('Der öffentliche Supabase-Schlüssel fehlt oder ist ungültig.');
  }
  if (!values.get('EXPO_PUBLIC_REVENUECAT_IOS_API_KEY')?.startsWith('appl_')) {
    problems.push('Der iOS-Schlüssel für RevenueCat fehlt oder ist ungültig.');
  }
  const base = values.get('EXPO_PUBLIC_WEBSITE_URL') || 'https://scrappy.tozzi-test.de';
  if (!/^https:\/\/[a-z\d.-]+\/?$/i.test(base)) problems.push('Ungültige Website-Adresse.');
  return { problems, base: base.replace(/\/$/, '') };
}
