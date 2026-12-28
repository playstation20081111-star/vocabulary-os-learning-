import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface MediaProbeResult {
  durationSec: number | null;
  width: number | null;
  height: number | null;
  videoCodec: string | null;
  audioCodec: string | null;
  formatName: string | null;
}

export interface MediaProcessorHealth {
  ffmpegAvailable: boolean;
  ffprobeAvailable: boolean;
  ffmpegVersion: string | null;
  error: string | null;
}

let cachedBinaryCheck: MediaProcessorHealth | null = null;

export async function checkMediaProcessor(force = false): Promise<MediaProcessorHealth> {
  if (cachedBinaryCheck && !force) return cachedBinaryCheck;
  try {
    const [ffv, fpv] = await Promise.all([
      execFileAsync('ffmpeg', ['-version'], { timeout: 5000 }),
      execFileAsync('ffprobe', ['-version'], { timeout: 5000 }),
    ]);
    const firstLine = (ffv.stdout || '').split('\n')[0]?.trim() || 'ffmpeg available';
    const hasProbe = Boolean((fpv.stdout || '').trim());
    cachedBinaryCheck = {
      ffmpegAvailable: true,
      ffprobeAvailable: hasProbe,
      ffmpegVersion: firstLine.slice(0, 80),
      error: null,
    };
  } catch (err) {
    cachedBinaryCheck = {
      ffmpegAvailable: false,
      ffprobeAvailable: false,
      ffmpegVersion: null,
      error: err instanceof Error ? err.message : 'ffmpeg/ffprobe not found',
    };
  }
  return cachedBinaryCheck;
}

export async function probeMediaFile(localFilePath: string): Promise<MediaProbeResult> {
  const health = await checkMediaProcessor();
  if (!health.ffprobeAvailable) {
    return {
      durationSec: null,
      width: null,
      height: null,
      videoCodec: null,
      audioCodec: null,
      formatName: null,
    };
  }
  try {
    const { stdout } = await execFileAsync(
      'ffprobe',
      [
        '-v',
        'error',
        '-print_format',
        'json',
        '-show_format',
        '-show_streams',
        localFilePath,
      ],
      { timeout: 10000 }
    );
    const parsed = JSON.parse(stdout) as {
      format?: { duration?: string; format_name?: string };
      streams?: Array<{
        codec_type?: string;
        codec_name?: string;
        width?: number;
        height?: number;
      }>;
    };
    const vStream = parsed.streams?.find((s) => s.codec_type === 'video');
    const aStream = parsed.streams?.find((s) => s.codec_type === 'audio');
    const dur = parsed.format?.duration ? Number(parsed.format.duration) : NaN;
    return {
      durationSec: Number.isFinite(dur) ? Math.round(dur * 100) / 100 : null,
      width: typeof vStream?.width === 'number' ? vStream.width : null,
      height: typeof vStream?.height === 'number' ? vStream.height : null,
      videoCodec: vStream?.codec_name ?? null,
      audioCodec: aStream?.codec_name ?? null,
      formatName: parsed.format?.format_name ?? null,
    };
  } catch {
    return {
      durationSec: null,
      width: null,
      height: null,
      videoCodec: null,
      audioCodec: null,
      formatName: null,
    };
  }
}

export async function extractVideoPoster(
  localVideoPath: string,
  outputJpegPath: string,
  atSec = 0.5
): Promise<boolean> {
  const health = await checkMediaProcessor();
  if (!health.ffmpegAvailable) return false;
  try {
    await execFileAsync(
      'ffmpeg',
      [
        '-y',
        '-ss',
        String(Math.max(0, atSec)),
        '-i',
        localVideoPath,
        '-frames:v',
        '1',
        '-q:v',
        '4',
        '-vf',
        'scale=640:-2',
        outputJpegPath,
      ],
      { timeout: 15000 }
    );
    return true;
  } catch {
    return false;
  }
}

export async function createSampleTestVideoMp4(outputPath: string, durationSec = 4): Promise<boolean> {
  const health = await checkMediaProcessor();
  if (!health.ffmpegAvailable) return false;
  try {
    await execFileAsync(
      'ffmpeg',
      [
        '-y',
        '-f',
        'lavfi',
        '-i',
        `color=c=0x1e3a5f:s=640x360:d=${durationSec}:r=24`,
        '-f',
        'lavfi',
        '-i',
        `sine=frequency=440:duration=${durationSec}`,
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-preset',
        'ultrafast',
        '-c:a',
        'aac',
        '-b:a',
        '64k',
        '-movflags',
        '+faststart',
        outputPath,
      ],
      { timeout: 20000 }
    );
    return true;
  } catch {
    return false;
  }
}
