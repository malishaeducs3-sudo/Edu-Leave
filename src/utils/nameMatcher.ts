import { Employee } from '../types/leave';

export interface NameMatchCandidate {
  employee: Employee;
  score: number; // 0 - 100
  reason: string;
}

export interface NameAnalysisResult {
  status: 'confident' | 'ambiguous' | 'none';
  bestMatch: NameMatchCandidate | null;
  candidates: NameMatchCandidate[];
}

const HONORIFIC_TOKENS = new Set([
  'md',
  'mohd',
  'mohammad',
  'mohammed',
  'muhammad',
  'mr',
  'ms',
  'mrs',
  'dr',
  'sk',
  'bm',
]);

function normalizeBasic(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[._-]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeCompact(raw: string): string {
  return normalizeBasic(raw).replace(/\s+/g, '');
}

/**
 * Phonetic normalizer tuned for common South-Asian & English spelling variations
 * (e.g., i <-> e, u <-> o, j <-> z, ph <-> f, sh <-> s, double letters, trailing h).
 */
function normalizePhoneticToken(token: string): string {
  if (!token) return '';
  let s = token.toLowerCase().replace(/[^a-z0-9]/g, '');

  // Expand/normalize common consonant digraphs and equivalents
  s = s
    .replace(/ph/g, 'f')
    .replace(/bh/g, 'v')
    .replace(/dh/g, 'd')
    .replace(/th/g, 't')
    .replace(/kh/g, 'k')
    .replace(/gh/g, 'g')
    .replace(/sh/g, 's')
    .replace(/ch/g, 'c')
    .replace(/ck/g, 'k')
    .replace(/qu/g, 'k')
    .replace(/q/g, 'k')
    .replace(/z/g, 'j')
    .replace(/w/g, 'v')
    .replace(/ou/g, 'o')
    .replace(/au/g, 'o')
    .replace(/ow/g, 'o')
    .replace(/ee/g, 'i')
    .replace(/ea/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/ai/g, 'e')
    .replace(/ei/g, 'e');

  // Collapse vowel confusion pairs (i/e -> i, u/o -> u)
  s = s
    .replace(/e/g, 'i')
    .replace(/y/g, 'i')
    .replace(/o/g, 'u');

  // Collapse consecutive duplicate characters (e.g., jj -> j, ll -> l, ss -> s)
  s = s.replace(/(.)\1+/g, '$1');

  // Drop silent trailing 'h' or 'e' artifacts after collapse (e.g., mollah -> mula)
  if (s.length > 3 && s.endsWith('h')) {
    s = s.slice(0, -1);
  }
  return s;
}

function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1, // deletion
        dp[i][j - 1] + 1, // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + cost); // transposition
      }
    }
  }
  return dp[m][n];
}

function stringSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  const dist = damerauLevenshtein(a, b);
  return Math.max(0, 1 - dist / maxLen);
}

function tokenSimilarity(inputTok: string, targetTok: string): number {
  if (!inputTok || !targetTok) return 0;
  if (inputTok === targetTok) return 1;

  const basicSim = stringSimilarity(inputTok, targetTok);

  const pIn = normalizePhoneticToken(inputTok);
  const pTarget = normalizePhoneticToken(targetTok);
  let phoneticSim = stringSimilarity(pIn, pTarget);
  if (pIn && pIn === pTarget) {
    // Near-exact phonetic match (e.g., Soumik vs Sowmek, Uddin vs Udden, Monirujjaman vs Moniruzzaman)
    phoneticSim = Math.max(phoneticSim, 0.96);
  }

  let prefixBonus = 0;
  if (
    inputTok.length >= 4 &&
    (targetTok.startsWith(inputTok) || inputTok.startsWith(targetTok))
  ) {
    const ratio = Math.min(inputTok.length, targetTok.length) / Math.max(inputTok.length, targetTok.length);
    prefixBonus = Math.max(0, ratio * 0.94);
  }

  return Math.max(basicSim, phoneticSim * 0.98, prefixBonus);
}

function scoreEmployeeName(
  inputRaw: string,
  empNameRaw: string
): { score: number; reason: string; coreMatchedCount: number } {
  const inBasic = normalizeBasic(inputRaw);
  const empBasic = normalizeBasic(empNameRaw);
  if (!inBasic || !empBasic) {
    return { score: 0, reason: '', coreMatchedCount: 0 };
  }

  // 1. Exact or spacing/punctuation-only match (e.g., "Kamruz zaman" vs "Kamruz-zaman")
  const inCompact = normalizeCompact(inputRaw);
  const empCompact = normalizeCompact(empNameRaw);
  if (inBasic === empBasic || inCompact === empCompact) {
    return { score: 100, reason: 'Exact full name match', coreMatchedCount: 99 };
  }

  // 2. Full-string similarity (basic & phonetic compact)
  const fullBasicSim = stringSimilarity(inCompact, empCompact) * 100;
  const inPhoneticFull = normalizePhoneticToken(inCompact);
  const empPhoneticFull = normalizePhoneticToken(empCompact);
  const fullPhoneticSim = stringSimilarity(inPhoneticFull, empPhoneticFull) * 98;

  // 3. Token-by-token alignment (handles partial names like "Soumik" -> "Azaharul Islam Soumik",
  // omitted middle names like "Md Aziz" -> "Md Abdul Aziz", extra spaces, & minor letter typos)
  const rawInputTokens = inBasic.split(' ').filter(Boolean);
  const rawEmpTokens = empBasic.split(' ').filter(Boolean);

  // Merge B M -> BM if needed
  const inputCoreTokens = rawInputTokens.filter((t) => !HONORIFIC_TOKENS.has(t));
  const empCoreTokens = rawEmpTokens.filter((t) => !HONORIFIC_TOKENS.has(t));

  // Reject honorific-only inputs like just "Md" or "Mr"
  if (inputCoreTokens.length === 0) {
    return { score: 0, reason: '', coreMatchedCount: 0 };
  }

  // Compare each input core token against the best matching employee core token (without double-matching)
  const usedEmpIdx = new Set<number>();
  let sumBest = 0;
  let coreMatchedCount = 0;
  let exactTokenHits = 0;

  for (const inTok of inputCoreTokens) {
    let bestTokScore = 0;
    let bestIdx = -1;
    rawEmpTokens.forEach((empTok, idx) => {
      if (usedEmpIdx.has(idx)) return;
      // Prefer core tokens when comparing core tokens
      const isEmpHonorific = HONORIFIC_TOKENS.has(empTok);
      if (isEmpHonorific && empCoreTokens.length > 0) return;
      const sim = tokenSimilarity(inTok, empTok);
      if (sim > bestTokScore) {
        bestTokScore = sim;
        bestIdx = idx;
      }
    });

    if (bestIdx !== -1 && bestTokScore >= 0.62) {
      usedEmpIdx.add(bestIdx);
      coreMatchedCount += 1;
      if (bestTokScore >= 0.94) exactTokenHits += 1;
    }
    sumBest += bestTokScore;
  }

  const avgInputTokenCoverage = sumBest / inputCoreTokens.length;

  // Compute completeness bonus: matching more of the employee's name tokens scores higher
  const targetCoverage =
    empCoreTokens.length > 0 ? coreMatchedCount / empCoreTokens.length : 0;

  // Token-based score:
  // - If user typed all/most of their name tokens accurately (e.g. "Md Aziz" or "Azaharol Sowmek"), high score
  // - If user typed a single distinctive name token (e.g. "Soumik"), strong score (~92-95) so unique matches succeed
  let tokenScore = 0;
  if (coreMatchedCount > 0) {
    if (inputCoreTokens.length === 1 && empCoreTokens.length > 1) {
      // Single name like "Soumik" or "Israfil" or "Choity"
      tokenScore = avgInputTokenCoverage * 93 + targetCoverage * 4;
    } else {
      tokenScore = avgInputTokenCoverage * 88 + targetCoverage * 12;
    }
  }

  // Ordered subsequence/phrase bonus so "Hasan Rahat" ranks MinhaJUL Hasan Rahat above Md Rahat Hasan
  const orderedPhraseMatch =
    inBasic.length >= 4 && empBasic.includes(inBasic) ? 4 : 0;

  // Also check compact joined-token phonetic match (handles "azaharulislam" vs "azaharul islam")
  const bestScore = Math.min(
    99,
    Math.round(
      Math.max(fullBasicSim, fullPhoneticSim, tokenScore) +
        (coreMatchedCount > 0 ? orderedPhraseMatch : 0)
    )
  );

  let reason = 'Fuzzy name analysis match';
  if (bestScore >= 96 && exactTokenHits === inputCoreTokens.length) {
    reason =
      inputCoreTokens.length < empCoreTokens.length
        ? 'Matched name part in full record'
        : 'High-confidence full name match';
  } else if (fullPhoneticSim >= 90 || bestScore >= 90) {
    reason = 'Spelling/spacing variation matched';
  } else if (coreMatchedCount > 0) {
    reason = 'Partial name match';
  }

  return { score: bestScore, reason, coreMatchedCount };
}

export function analyzeEmployeeNameMatch(
  inputName: string,
  employees: Employee[]
): NameAnalysisResult {
  const clean = normalizeBasic(inputName);
  if (clean.length < 2) {
    return { status: 'none', bestMatch: null, candidates: [] };
  }

  const scored: NameMatchCandidate[] = [];
  for (const emp of employees) {
    const res = scoreEmployeeName(inputName, emp.name);
    if (res.score >= 70 && res.coreMatchedCount > 0) {
      scored.push({
        employee: emp,
        score: res.score,
        reason: res.reason,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const topCandidates = scored.slice(0, 4);
  const best = topCandidates[0] || null;
  const second = topCandidates[1] || null;

  if (!best) {
    return { status: 'none', bestMatch: null, candidates: [] };
  }

  // Exact 100% match or clearly ahead of runner-up -> confident automatic identification
  const scoreGap = second ? best.score - second.score : 100;
  const isClearWinner =
    best.score === 100 ||
    (best.score >= 86 && scoreGap >= 7) ||
    (best.score >= 90 && !second);

  if (isClearWinner) {
    return {
      status: 'confident',
      bestMatch: best,
      candidates: topCandidates,
    };
  }

  // Multiple employees share the partial name (e.g. "Fariha" or "Rahat" or "Abdul")
  return {
    status: 'ambiguous',
    bestMatch: best,
    candidates: topCandidates.filter((c) => best.score - c.score <= 12),
  };
}
