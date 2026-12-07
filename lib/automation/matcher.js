/**
 * Parses keywords stored as JSON array, JS array, or comma-separated string.
 */
export function parseKeywords(keywordsField) {
  if (Array.isArray(keywordsField)) {
    return keywordsField.map((k) => String(k).trim().toLowerCase()).filter(Boolean);
  }
  if (typeof keywordsField === 'string') {
    const trimmed = keywordsField.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((k) => String(k).trim().toLowerCase()).filter(Boolean);
        }
      } catch (_) {}
    }
    return trimmed
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
  }
  return [];
}

/**
 * Evaluates whether incoming text matches a rule's keywords under matchType.
 * All matching is case-insensitive and whitespace-trimmed.
 */
export function matchKeywordRule(messageText, keywordsField, matchType = 'CONTAINS') {
  const normalizedText = String(messageText || '').trim().toLowerCase();
  if (!normalizedText) return { matched: false, matchedKeyword: null };

  const keywords = parseKeywords(keywordsField);
  if (keywords.length === 0) return { matched: false, matchedKeyword: null };

  const mode = String(matchType || 'CONTAINS').toUpperCase();

  for (const keyword of keywords) {
    if (!keyword) continue;
    if (mode === 'EXACT' && normalizedText === keyword) {
      return { matched: true, matchedKeyword: keyword };
    }
    if (mode === 'STARTS_WITH' && normalizedText.startsWith(keyword)) {
      return { matched: true, matchedKeyword: keyword };
    }
    if (mode === 'CONTAINS' && normalizedText.includes(keyword)) {
      return { matched: true, matchedKeyword: keyword };
    }
  }

  return { matched: false, matchedKeyword: null };
}
