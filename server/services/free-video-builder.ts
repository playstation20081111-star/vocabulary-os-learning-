import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import type { MediaAssetRecord, VideoLessonSpec } from '../../src/contracts/ecosystem.ts';
import {
  createGenerationJob,
  insertMediaAsset,
  logSystemEvent,
  updateGenerationJob,
  updateVideoMediaLink,
} from '../db/media-db.ts';
import { extractVideoPoster, probeMediaFile } from './media-processor.ts';
import { getActiveStorageAdapter, getLocalDiskAdapter } from './storage-adapter.ts';
import { synthesizeSpeechCached } from './tts-service.ts';
import { listEnrichedVideos } from './video-service.ts';

const execFileAsync = promisify(execFile);

const FONT_BOLD = fs.existsSync('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
  ? '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
  : '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
const FONT_REG = fs.existsSync('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')
  ? '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
  : FONT_BOLD;

const CEFR_PALETTES: Record<string, { bgTop: string; bgCard: string; accent: string; badge: string }> = {
  A0: { bgTop: '0x0f1f3d', bgCard: '0x172b52', accent: '0x38bdf8', badge: 'PRE-A1' },
  A1: { bgTop: '0x0f2442', bgCard: '0x163159', accent: '0x3b82f6', badge: 'A1' },
  A2: { bgTop: '0x0f2a38', bgCard: '0x14384a', accent: '0x14b8a6', badge: 'A2' },
  B1: { bgTop: '0x1a1f42', bgCard: '0x232959', accent: '0x6366f1', badge: 'B1' },
  B2: { bgTop: '0x24193f', bgCard: '0x302254', accent: '0x8b5cf6', badge: 'B2' },
  C1: { bgTop: '0x2b1733', bgCard: '0x3b2045', accent: '0xec4899', badge: 'C1' },
  C2: { bgTop: '0x18212b', bgCard: '0x22303e', accent: '0xf59e0b', badge: 'C2' },
};

export interface SlideSubtitleCue {
  startSec: number;
  endSec: number;
  text: string;
}

export function wrapSlideText(text: string, maxChars = 34, maxLines = 4): string {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length === 0) return '';
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word.length > maxChars ? word.slice(0, maxChars - 1) + '…' : word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  // Append remaining words truncated if needed on last line
  const usedWords = lines.join(' ').split(' ').filter(Boolean).length;
  if (usedWords < words.length && lines.length > 0) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] = last.length > maxChars - 1 ? last.slice(0, maxChars - 1) + '…' : last + '…';
  }
  return lines.join('\n');
}

export function formatVttTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  const adjSecs = ms === 1000 ? secs + 1 : secs;
  const adjMs = ms === 1000 ? 0 : ms;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(adjSecs).padStart(2, '0')}.${String(adjMs).padStart(3, '0')}`;
}

export function generateVttFromCues(cues: SlideSubtitleCue[]): string {
  const blocks = cues.map(
    (c, i) => `${i + 1}\n${formatVttTime(c.startSec)} --> ${formatVttTime(c.endSec)}\n${c.text.trim()}`
  );
  return `WEBVTT\n\n${blocks.join('\n\n')}\n`;
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let candidate: string | null = null;
    if (host === 'youtu.be') {
      candidate = parsed.pathname.slice(1).split('/')[0] ?? null;
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/shorts/')) {
        candidate = parsed.pathname.split('/')[2] ?? null;
      }
    }
    if (candidate && /^[a-zA-Z0-9_-]{11}$/.test(candidate)) {
      return candidate;
    }
    return null;
  } catch {
    return null;
  }
}

interface SlideSpec {
  kicker: string;
  headline: string;
  subline: string;
  spokenText: string;
  subtitleText: string;
  slideIndex: number;
  totalSlides: number;
}

function buildSlidesForVideo(spec: VideoLessonSpec): SlideSpec[] {
  const palette = CEFR_PALETTES[spec.cefr] ?? CEFR_PALETTES.B1;
  const accentLabel = spec.accent === 'en-GB' ? 'UK' : 'US';
  const typeLabel = spec.type.replace(/_/g, ' ').toUpperCase();
  const slides: Array<Omit<SlideSpec, 'slideIndex' | 'totalSlides'>> = [];

  // 1. Intro slide
  slides.push({
    kicker: `${palette.badge}  •  ${typeLabel}  •  ${accentLabel}`,
    headline: wrapSlideText(spec.title.en, 28, 3),
    subline: wrapSlideText(spec.summary.en, 58, 2),
    spokenText: `${spec.title.en}. ${spec.summary.en}`,
    subtitleText: `${spec.title.en} — ${spec.summary.en}`,
  });

  // 2. Key spoken lines (one clean slide per line)
  spec.keyLines.forEach((line, idx) => {
    const vocabHint = spec.vocab[idx];
    const subline = vocabHint
      ? `${vocabHint.word}  ${vocabHint.ipa}`
      : `Repeat clearly after the speaker`;
    slides.push({
      kicker: `KEY LINE ${idx + 1} / ${spec.keyLines.length}  •  ${accentLabel}`,
      headline: wrapSlideText(line, 34, 4),
      subline: wrapSlideText(subline, 56, 2),
      spokenText: line,
      subtitleText: line,
    });
  });

  // 3. Vocabulary recap slide
  if (spec.vocab.length > 0) {
    const vocabLines = spec.vocab
      .slice(0, 4)
      .map((v) => `• ${v.word}  ${v.ipa}`)
      .join('\n');
    const vocabSpoken = `Key vocabulary: ${spec.vocab
      .slice(0, 4)
      .map((v) => v.word)
      .join(', ')}. Now complete the check below.`;
    slides.push({
      kicker: `VOCABULARY RECAP  •  ${palette.badge}`,
      headline: vocabLines,
      subline: 'Complete the check and speaking task below.',
      spokenText: vocabSpoken,
      subtitleText: `Key vocabulary: ${spec.vocab.slice(0, 4).map((v) => v.word).join(', ')}.`,
    });
  }

  return slides.map((s, idx) => ({
    ...s,
    slideIndex: idx,
    totalSlides: slides.length,
  }));
}

function escapeFilterPath(p: string): string {
  return p.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
}

async function renderSlideSegmentMp4(opts: {
  slide: SlideSpec;
  cefr: string;
  audioWavPath: string | null;
  durationSec: number;
  outMp4Path: string;
  tmpDir: string;
}): Promise<void> {
  const palette = CEFR_PALETTES[opts.cefr] ?? CEFR_PALETTES.B1;
  const W = 960;
  const H = 540;
  const pad = 48;
  const progressRatio = (opts.slide.slideIndex + 1) / Math.max(1, opts.slide.totalSlides);
  const barWidth = Math.round((W - pad * 2) * progressRatio);

  const brandFile = path.join(opts.tmpDir, `s${opts.slide.slideIndex}_brand.txt`);
  const kickerFile = path.join(opts.tmpDir, `s${opts.slide.slideIndex}_kicker.txt`);
  const headFile = path.join(opts.tmpDir, `s${opts.slide.slideIndex}_head.txt`);
  const subFile = path.join(opts.tmpDir, `s${opts.slide.slideIndex}_sub.txt`);
  const counterFile = path.join(opts.tmpDir, `s${opts.slide.slideIndex}_cnt.txt`);

  fs.writeFileSync(brandFile, 'AURA ENGLISH', 'utf-8');
  fs.writeFileSync(kickerFile, opts.slide.kicker, 'utf-8');
  fs.writeFileSync(headFile, opts.slide.headline, 'utf-8');
  fs.writeFileSync(subFile, opts.slide.subline, 'utf-8');
  fs.writeFileSync(counterFile, `${opts.slide.slideIndex + 1} / ${opts.slide.totalSlides}`, 'utf-8');

  const isVocabSlide = opts.slide.kicker.startsWith('VOCABULARY');
  const headFontSize = opts.slide.slideIndex === 0 ? 40 : isVocabSlide ? 30 : 34;

  const vf = [
    // Subtle layered backdrop
    `drawbox=x=0:y=0:w=${W}:h=${H}:color=${palette.bgTop}:t=fill`,
    `drawbox=x=${pad}:y=78:w=${W - pad * 2}:h=396:color=${palette.bgCard}:t=fill`,
    `drawbox=x=${pad}:y=78:w=${W - pad * 2}:h=6:color=${palette.accent}:t=fill`,
    `drawbox=x=${pad}:y=78:w=${W - pad * 2}:h=396:color=0xffffff@0.12:t=2`,
    // Progress track & active bar
    `drawbox=x=${pad}:y=498:w=${W - pad * 2}:h=8:color=0xffffff@0.18:t=fill`,
    `drawbox=x=${pad}:y=498:w=${barWidth}:h=8:color=${palette.accent}:t=fill`,
    // Brand header
    `drawtext=fontfile='${escapeFilterPath(FONT_BOLD)}':textfile='${escapeFilterPath(brandFile)}':fontcolor=0xffffff@0.92:fontsize=20:x=${pad}:y=34`,
    `drawtext=fontfile='${escapeFilterPath(FONT_REG)}':textfile='${escapeFilterPath(counterFile)}':fontcolor=0xffffff@0.65:fontsize=18:x=${W - pad}-text_w:y=36`,
    // Slide kicker
    `drawtext=fontfile='${escapeFilterPath(FONT_BOLD)}':textfile='${escapeFilterPath(kickerFile)}':fontcolor=${palette.accent}:fontsize=17:x=${pad + 38}:y=114`,
    // Main headline text (centered vertically in card)
    `drawtext=fontfile='${escapeFilterPath(FONT_BOLD)}':textfile='${escapeFilterPath(headFile)}':fontcolor=0xffffff:fontsize=${headFontSize}:line_spacing=12:x=${pad + 38}:y=${isVocabSlide ? 168 : 178}`,
    // Supporting subline
    `drawtext=fontfile='${escapeFilterPath(FONT_REG)}':textfile='${escapeFilterPath(subFile)}':fontcolor=0xcbd5e1:fontsize=20:line_spacing=8:x=${pad + 38}:y=388`,
    // Soft fade-in on slide transition
    `fade=t=in:st=0:d=0.25`,
  ].join(',');

  const dur = Math.max(2.6, Number(opts.durationSec.toFixed(2)));
  const args: string[] = [
    '-y',
    '-f', 'lavfi',
    '-i', `color=c=${palette.bgTop}:s=${W}x${H}:r=24:d=${dur}`,
  ];

  if (opts.audioWavPath && fs.existsSync(opts.audioWavPath)) {
    args.push('-i', opts.audioWavPath);
    // Pad tail briefly by 0.6s for comfortable pacing between slides
    args.push(
      '-filter_complex', `[0:v]${vf}[v];[1:a]apad=pad_dur=0.65,atrim=0:${dur}[a]`,
      '-map', '[v]',
      '-map', '[a]',
    );
  } else {
    args.push(
      '-f', 'lavfi',
      '-i', `anullsrc=r=24000:cl=mono`,
      '-vf', vf,
      '-shortest',
    );
  }

  args.push(
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '26',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-ar', '24000',
    '-ac', '1',
    '-b:a', '96k',
    '-t', String(dur),
    opts.outMp4Path,
  );

  await execFileAsync('ffmpeg', args, { timeout: 45_000 });
}

export async function buildFreeVideoLesson(videoId: string): Promise<{
  video: VideoLessonSpec;
  mediaAsset: MediaAssetRecord;
  subtitleAsset: MediaAssetRecord;
  durationSec: number;
  usedNeuralAudio: number;
  totalSlides: number;
}> {
  const target = listEnrichedVideos().find((v) => v.id === videoId);
  if (!target) throw new Error(`Video lesson "${videoId}" not found.`);

  const jobId = createGenerationJob({
    jobType: 'video_build_free_ffmpeg',
    entityId: videoId,
    provider: 'ffmpeg_local_plus_tts',
    status: 'running',
  });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `aura-freevid-${videoId}-`));
  try {
    const slides = buildSlidesForVideo(target);
    const localDisk = getLocalDiskAdapter();
    const segmentPaths: string[] = [];
    const subtitleCues: SlideSubtitleCue[] = [];
    let cursorSec = 0;
    let usedNeuralAudio = 0;
    let ttsQuotaExhausted = false;

    for (const slide of slides) {
      let wavPath: string | null = null;
      let audioDurSec = 3.2;

      if (!ttsQuotaExhausted) {
        try {
          const tts = await synthesizeSpeechCached({
            text: slide.spokenText,
            accent: target.accent,
            linkedEntityType: 'video_slide',
            linkedEntityId: `${videoId}_s${slide.slideIndex}`,
            title: `Slide TTS: ${target.title.en} #${slide.slideIndex + 1}`,
          });
          const candidate = localDisk.getLocalPath(tts.mediaAsset.storageKey);
          if (candidate && fs.existsSync(candidate)) {
            wavPath = candidate;
            const probed = await probeMediaFile(candidate);
            if (probed.durationSec && probed.durationSec > 0.3) {
              audioDurSec = probed.durationSec;
            }
            usedNeuralAudio += 1;
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (/429|per day|quota|free tier/i.test(msg)) {
            ttsQuotaExhausted = true;
          }
          logSystemEvent('warn', 'free_video_builder', `TTS skipped on ${videoId} slide ${slide.slideIndex}: ${msg}`);
        }
      }

      const segDuration = Math.max(2.6, audioDurSec + 0.65);
      const outSeg = path.join(tmpDir, `seg_${slide.slideIndex}.mp4`);
      await renderSlideSegmentMp4({
        slide,
        cefr: target.cefr,
        audioWavPath: wavPath,
        durationSec: segDuration,
        outMp4Path: outSeg,
        tmpDir,
      });
      segmentPaths.push(outSeg);

      subtitleCues.push({
        startSec: cursorSec + 0.1,
        endSec: cursorSec + Math.max(1.5, segDuration - 0.25),
        text: slide.subtitleText,
      });
      cursorSec += segDuration;
    }

    // Concat segments cleanly into one fast-start MP4
    const concatList = path.join(tmpDir, 'concat.txt');
    fs.writeFileSync(
      concatList,
      segmentPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'),
      'utf-8'
    );
    const finalMp4Path = path.join(tmpDir, `${videoId}.mp4`);
    await execFileAsync(
      'ffmpeg',
      [
        '-y',
        '-f', 'concat',
        '-safe', '0',
        '-i', concatList,
        '-c', 'copy',
        '-movflags', '+faststart',
        finalMp4Path,
      ],
      { timeout: 60_000 }
    );

    const mp4Buf = fs.readFileSync(finalMp4Path);
    const probedFinal = await probeMediaFile(finalMp4Path);
    const finalDurationSec = Math.max(1, Math.round(probedFinal.durationSec ?? cursorSec));

    const storage = getActiveStorageAdapter();
    const mp4Key = `videos/${videoId}/${Date.now()}_lesson.mp4`;
    const mp4Stored = await storage.putObject(mp4Key, mp4Buf, 'video/mp4');

    const mediaAsset = insertMediaAsset({
      title: `${target.title.en} (FFmpeg + TTS)`,
      assetType: 'video',
      mimeType: 'video/mp4',
      sizeBytes: mp4Stored.sizeBytes,
      storageProvider: mp4Stored.provider,
      storageKey: mp4Stored.storageKey,
      publicUrl: mp4Stored.publicUrl,
      linkedEntityType: 'video',
      linkedEntityId: videoId,
      status: 'ready',
      sha256: mp4Stored.sha256,
      durationSec: finalDurationSec,
    });

    // Save synchronized WebVTT subtitles
    const vttContent = generateVttFromCues(subtitleCues);
    const vttBuf = Buffer.from(vttContent, 'utf-8');
    const vttStored = await storage.putObject(`subtitles/${videoId}/${Date.now()}_lesson.vtt`, vttBuf, 'text/vtt');
    const subtitleAsset = insertMediaAsset({
      title: `Subtitles: ${target.title.en}`,
      assetType: 'subtitle',
      mimeType: 'text/vtt; charset=utf-8',
      sizeBytes: vttStored.sizeBytes,
      storageProvider: vttStored.provider,
      storageKey: vttStored.storageKey,
      publicUrl: vttStored.publicUrl,
      linkedEntityType: 'video',
      linkedEntityId: videoId,
      status: 'ready',
      sha256: vttStored.sha256,
    });

    // Extract poster JPEG from first slide
    let posterUrl: string | null = null;
    const posterTmp = path.join(tmpDir, 'poster.jpg');
    const posterOk = await extractVideoPoster(finalMp4Path, posterTmp, 0.5);
    if (posterOk && fs.existsSync(posterTmp)) {
      const posterBuf = fs.readFileSync(posterTmp);
      const posterStored = await storage.putObject(
        `posters/${videoId}_${Date.now()}.jpg`,
        posterBuf,
        'image/jpeg'
      );
      const posterAsset = insertMediaAsset({
        title: `Poster: ${target.title.en}`,
        assetType: 'poster',
        mimeType: 'image/jpeg',
        sizeBytes: posterStored.sizeBytes,
        storageProvider: posterStored.provider,
        storageKey: posterStored.storageKey,
        publicUrl: posterStored.publicUrl,
        linkedEntityType: 'video',
        linkedEntityId: videoId,
        status: 'ready',
        sha256: posterStored.sha256,
      });
      posterUrl = posterAsset.publicUrl || `/api/media/${posterAsset.id}/stream`;
    }

    const streamUrl = mediaAsset.publicUrl || `/api/media/${mediaAsset.id}/stream`;
    updateVideoMediaLink({
      videoId,
      status: 'ready',
      mediaAssetId: mediaAsset.id,
      subtitleAssetId: subtitleAsset.id,
      posterUrl,
      streamUrl,
      durationSec: finalDurationSec,
    });

    updateGenerationJob(jobId, 'completed', null, {
      mediaAssetId: mediaAsset.id,
      subtitleAssetId: subtitleAsset.id,
      durationSec: finalDurationSec,
      usedNeuralAudio,
      totalSlides: slides.length,
    });

    const updated = listEnrichedVideos().find((v) => v.id === videoId)!;
    return {
      video: updated,
      mediaAsset,
      subtitleAsset,
      durationSec: finalDurationSec,
      usedNeuralAudio,
      totalSlides: slides.length,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Free video render failed.';
    updateGenerationJob(jobId, 'failed', msg);
    logSystemEvent('error', 'free_video_builder', `Failed rendering ${videoId}: ${msg}`);
    throw err;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
