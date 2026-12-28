import 'dotenv/config';
import { getEcosystemDb } from '../db/ecosystem-db.ts';
import { saveLessonQuality } from '../db/media-db.ts';
import { evaluateLessonQuality } from '../services/content-quality.ts';
import { generateAndPersistLesson } from '../services/lesson-author.ts';

async function main() {
  const limit = Math.max(1, Math.min(20, Number(process.argv[2] ?? 3)));
  const db = getEcosystemDb();
  const candidates = db
    .prepare("SELECT id, level_code, title_en FROM lessons WHERE status = 'syllabus' ORDER BY global_order ASC LIMIT ?")
    .all(limit) as Array<{ id: string; level_code: string; title_en: string }>;

  if (candidates.length === 0) {
    console.log('No pending syllabus lessons left.');
    return;
  }

  console.log(`Pre-generating ${candidates.length} syllabus lesson(s)...`);
  let succeeded = 0;
  for (const row of candidates) {
    try {
      const lesson = await generateAndPersistLesson(row.id);
      const report = evaluateLessonQuality(lesson);
      saveLessonQuality(lesson.id, report.score, report.qualityStatus, report.issues.join('; '));
      console.log(`OK ${row.id} (${row.level_code}) score=${report.score} status=${report.qualityStatus}`);
      succeeded += 1;
    } catch (err) {
      console.error(`FAIL ${row.id}:`, err instanceof Error ? err.message : err);
    }
  }
  console.log(`Done: ${succeeded}/${candidates.length} pre-generated.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
