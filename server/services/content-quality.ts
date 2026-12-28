import type { ContentQualityReport, FullLessonRecord } from '../../src/contracts/ecosystem.ts';
import { getEcosystemDb, getFullLessonFromDb } from '../db/ecosystem-db.ts';
import { saveLessonQuality } from '../db/media-db.ts';

export function evaluateLessonQuality(
  lesson: FullLessonRecord,
  duplicateCheckSet?: Map<string, string>
): ContentQualityReport {
  const issues: string[] = [];
  const duplicateSignals: string[] = [];
  let score = 100;

  if (!lesson.pedagogy) {
    return {
      lessonId: lesson.id,
      levelCode: lesson.levelCode,
      status: lesson.status,
      qualityStatus: 'draft',
      score: 0,
      issues: ['Lesson has syllabus outline only (not yet authored or generated).'],
      duplicateSignals: [],
      version: 1,
    };
  }

  const p = lesson.pedagogy;

  // 1. Vocabulary completeness
  if (lesson.vocabItems.length < 3) {
    issues.push(`Only ${lesson.vocabItems.length} vocabulary items (recommended >= 4).`);
    score -= 15;
  }
  const missingIpa = lesson.vocabItems.filter((v) => !v.ipa || !v.ipa.includes('/')).length;
  if (missingIpa > 0) {
    issues.push(`${missingIpa} vocabulary item(s) missing IPA transcription.`);
    score -= missingIpa * 4;
  }
  const missingTranslations = lesson.vocabItems.filter(
    (v) => !v.translationRu.trim() || !v.translationUk.trim()
  ).length;
  if (missingTranslations > 0) {
    issues.push(`${missingTranslations} vocabulary item(s) missing RU/UK translation.`);
    score -= missingTranslations * 5;
  }

  // 2. Grammar & contrasts
  if (!lesson.grammarRule.ru.trim() || !lesson.grammarRule.uk.trim() || !lesson.grammarRule.en.trim()) {
    issues.push('Grammar explanation incomplete across RU/UK/EN.');
    score -= 12;
  }
  if (!Array.isArray(p.contrasts) || p.contrasts.length < 2) {
    issues.push('Fewer than 2 wrong-vs-right contrast pairs.');
    score -= 8;
  }

  // 3. Exercises
  if (!Array.isArray(p.grammarChecks) || p.grammarChecks.length < 2) {
    issues.push('Fewer than 2 grammar MCQ checks.');
    score -= 10;
  }
  if (!Array.isArray(p.clozeItems) || p.clozeItems.length < 2) {
    issues.push('Fewer than 2 cloze gap-fill items.');
    score -= 10;
  }
  if (!Array.isArray(p.errorFixes) || p.errorFixes.length < 1) {
    issues.push('Missing error-correction task.');
    score -= 6;
  }

  // 4. Reading / speaking / writing
  if (!p.reading?.passageEn || p.reading.passageEn.trim().length < 40) {
    issues.push('Reading passage missing or too short.');
    score -= 10;
  }
  if (!p.speakingTarget?.trim()) {
    issues.push('Speaking target sentence missing.');
    score -= 5;
  }
  if (!p.writingAnswer?.trim()) {
    issues.push('Writing reference answer missing.');
    score -= 5;
  }

  // 5. Duplicate signal check across authored/generated lessons
  if (duplicateCheckSet && p.reading?.passageEn) {
    const sig = p.reading.passageEn.trim().toLowerCase().slice(0, 80);
    const otherId = duplicateCheckSet.get(sig);
    if (otherId && otherId !== lesson.id) {
      duplicateSignals.push(`Reading passage overlaps with ${otherId}`);
      score -= 15;
    } else {
      duplicateCheckSet.set(sig, lesson.id);
    }
  }

  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const qualityStatus: ContentQualityReport['qualityStatus'] =
    clamped >= 80 && issues.length <= 1 ? 'published' : 'needs_review';

  return {
    lessonId: lesson.id,
    levelCode: lesson.levelCode,
    status: lesson.status,
    qualityStatus,
    score: clamped,
    issues,
    duplicateSignals,
    version: 1,
  };
}

export function runQualityAudit(persist = true): {
  summary: {
    totalLessons: number;
    authoredOrGenerated: number;
    published: number;
    needsReview: number;
    draftSyllabus: number;
    duplicatesFound: number;
    avgQualityScore: number;
  };
  reports: ContentQualityReport[];
} {
  const db = getEcosystemDb();
  const rows = db
    .prepare("SELECT id FROM lessons WHERE status IN ('authored','generated') ORDER BY global_order ASC")
    .all() as Array<{ id: string }>;
  const totalLessons = (db.prepare('SELECT COUNT(*) as c FROM lessons').get() as { c: number }).c;

  const seenPassages = new Map<string, string>();
  const reports: ContentQualityReport[] = [];

  for (const r of rows) {
    const full = getFullLessonFromDb(r.id);
    if (!full) continue;
    const report = evaluateLessonQuality(full, seenPassages);
    if (persist) {
      report.version = saveLessonQuality(
        report.lessonId,
        report.score,
        report.qualityStatus,
        report.issues.join('; ') || 'Passed automated quality audit.'
      );
    }
    reports.push(report);
  }

  const published = reports.filter((r) => r.qualityStatus === 'published').length;
  const needsReview = reports.filter((r) => r.qualityStatus === 'needs_review').length;
  const duplicatesFound = reports.filter((r) => r.duplicateSignals.length > 0).length;
  const avgQualityScore =
    reports.length > 0
      ? Math.round(reports.reduce((acc, r) => acc + r.score, 0) / reports.length)
      : 0;

  return {
    summary: {
      totalLessons,
      authoredOrGenerated: reports.length,
      published,
      needsReview,
      draftSyllabus: Math.max(0, totalLessons - reports.length),
      duplicatesFound,
      avgQualityScore,
    },
    reports,
  };
}
