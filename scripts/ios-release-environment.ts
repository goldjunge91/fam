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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isHttpsUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function checkStoreMetadata(metadata: unknown) {
  if (!isRecord(metadata) || !isRecord(metadata.apple) || !isRecord(metadata.apple.info)) {
    return ['Apple-Metadaten fehlen.'];
  }
  const problems: string[] = [];
  for (const locale of ['de-DE', 'en-US']) {
    const fields = metadata.apple.info[locale];
    if (!isRecord(fields)) {
      problems.push(`${locale}: Store-Eintrag fehlt.`);
      continue;
    }
    for (const field of ['title', 'description'] as const) {
      if (!isText(fields[field])) problems.push(`${locale}: Pflichtfeld ${field} fehlt.`);
    }
    const keywords = isText(fields.keywords) ? fields.keywords.split(',') : fields.keywords;
    if (!Array.isArray(keywords) || !keywords.length || !keywords.every(isText)) {
      problems.push(`${locale}: Pflichtfeld keywords fehlt.`);
    } else if (Buffer.byteLength(keywords.join(','), 'utf8') > 100) {
      problems.push(`${locale}: Keywords überschreiten 100 Byte.`);
    }
    for (const field of ['supportUrl', 'privacyPolicyUrl'] as const) {
      const value = fields[field];
      if (!isText(value)) problems.push(`${locale}: Pflichtfeld ${field} fehlt.`);
      else if (!isHttpsUrl(value))
        problems.push(`${locale}: ${field} muss eine gültige HTTPS-Adresse sein.`);
    }
    if (fields.promotionalText !== undefined && typeof fields.promotionalText !== 'string') {
      problems.push(`${locale}: Werbetext hat ein ungültiges Format.`);
    }
  }
  return problems;
}
