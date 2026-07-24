export interface DownloadJob {
  id: string;
  url: string;
  title?: string;
  status: string;
  progress: number;
  speed?: string;
  eta?: string;
  size_total?: string;
  size_downloaded?: string;
  output_path?: string;
  format_id?: string;
  quality?: string;
  audio_only: boolean;
  thumbnail_path?: string;
  subtitles_path?: string;
  error?: string;
  created_at: string;
  updated_at: string;
}

export interface HistoryEntry {
  id: string;
  url: string;
  title?: string;
  status: string;
  output_path?: string;
  size?: string;
  duration?: string;
  created_at: string;
}

export interface VideoMetadata {
  id: string;
  title: string;
  description?: string;
  duration?: number;
  thumbnail?: string;
  uploader?: string;
  formats: FormatInfo[];
  subtitles: SubtitleInfo[];
  chapters: ChapterInfo[];
  webpage_url: string;
}

export interface FormatInfo {
  format_id: string;
  ext: string;
  resolution?: string;
  fps?: number;
  filesize?: number;
  vcodec?: string;
  acodec?: string;
  tbr?: number;
  abr?: number;
  vbr?: number;
  is_audio_only: boolean;
  is_video_only: boolean;
}

export interface SubtitleInfo {
  lang: string;
  ext: string;
  url: string;
}

export interface ChapterInfo {
  start_time: number;
  end_time: number;
  title: string;
}

export interface PlaylistMetadata {
  id: string;
  title: string;
  entries: VideoMetadata[];
  uploader?: string;
}

export interface Preset {
  id: string;
  name: string;
  quality?: string;
  format?: string;
  audio_only: boolean;
  subtitle_langs?: string;
  embed_thumbnail: boolean;
  post_process_args?: string;
}

export interface AppSettings {
  output_dir?: string;
  default_quality?: string;
  default_format?: string;
  concurrent_downloads: number;
  speed_limit?: string;
  theme?: string;
  language?: string;
  proxy?: string;
  cookies_path?: string;
  embed_thumbnail: boolean;
  auto_convert_subtitles: boolean;
  auto_start: boolean;
  minimize_to_tray: boolean;
}
