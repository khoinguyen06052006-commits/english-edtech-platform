import { describe, expect, it } from 'vitest';
import {
  ALL_BUILTIN_STUDY_TRACKS,
  HOMEPAGE_THEME_TRACK,
  parseYoutubeInput,
  STUDY_LOFI_TRACKS,
  STUDY_LONG_MIX_TRACKS,
  STUDY_VPOP_TRACKS,
  STUDY_YOUTUBE_PLAYLISTS,
} from '@/shared/constants/study-music-playlists';

const YOUTUBE_VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const YOUTUBE_PLAYLIST_ID_RE = /^[a-zA-Z0-9_-]{12,64}$/;

describe('Study Music Playlists & YouTube URL Parser', () => {
  it('ensures every builtin track has a valid non-empty 11-char youtubeId and unique IDs', () => {
    expect(HOMEPAGE_THEME_TRACK).toEqual({
      id: 'home-theme-phat-mer',
      title: 'Phật (the Buddha of my life)',
      artist: 'mer ft. Khoai Lang Thang',
      youtubeId: '7MrxoDU5PrE',
      category: 'vpop-chill',
      moodTag: 'Nhạc nền trang chủ · Dịu nhẹ',
    });
    expect(STUDY_VPOP_TRACKS[0]).toEqual(HOMEPAGE_THEME_TRACK);
    expect(STUDY_VPOP_TRACKS.length).toBe(69);
    expect(STUDY_LOFI_TRACKS.length).toBe(27);
    expect(STUDY_LONG_MIX_TRACKS.length).toBe(3);
    expect(ALL_BUILTIN_STUDY_TRACKS.length).toBe(99);

    const seenTrackIds = new Set<string>();
    const seenYoutubeIds = new Set<string>();

    for (const track of ALL_BUILTIN_STUDY_TRACKS) {
      expect(track.id.trim().length).toBeGreaterThan(0);
      expect(track.title.trim().length).toBeGreaterThan(0);
      expect(track.artist.trim().length).toBeGreaterThan(0);
      expect(YOUTUBE_VIDEO_ID_RE.test(track.youtubeId)).toBe(true);

      expect(seenTrackIds.has(track.id)).toBe(false);
      expect(seenYoutubeIds.has(track.youtubeId)).toBe(false);

      seenTrackIds.add(track.id);
      seenYoutubeIds.add(track.youtubeId);
    }
  });

  it('ensures all curated YouTube playlists have unique IDs and valid playlistIds', () => {
    expect(STUDY_YOUTUBE_PLAYLISTS.length).toBeGreaterThanOrEqual(6);
    const seenIds = new Set<string>();
    const seenPlaylistIds = new Set<string>();

    for (const pl of STUDY_YOUTUBE_PLAYLISTS) {
      expect(seenIds.has(pl.id)).toBe(false);
      expect(seenPlaylistIds.has(pl.playlistId)).toBe(false);
      expect(YOUTUBE_PLAYLIST_ID_RE.test(pl.playlistId)).toBe(true);
      seenIds.add(pl.id);
      seenPlaylistIds.add(pl.playlistId);
    }
  });

  it('parses watch?v=, youtu.be/, music.youtube.com, shorts, live, playlist?list= and raw IDs accurately', () => {
    expect(
      parseYoutubeInput('https://www.youtube.com/watch?v=rFZHOHl-L8A&t=30s')
    ).toEqual({ kind: 'video', youtubeId: 'rFZHOHl-L8A' });

    expect(parseYoutubeInput('https://youtu.be/CL13X-8o4h0?si=abc123')).toEqual(
      { kind: 'video', youtubeId: 'CL13X-8o4h0' }
    );

    expect(
      parseYoutubeInput('https://music.youtube.com/watch?v=f9P7_qWrf38')
    ).toEqual({ kind: 'video', youtubeId: 'f9P7_qWrf38' });

    expect(
      parseYoutubeInput('https://www.youtube.com/shorts/ZvbwY5qUYnc')
    ).toEqual({ kind: 'video', youtubeId: 'ZvbwY5qUYnc' });

    expect(
      parseYoutubeInput('https://www.youtube.com/live/1Tl2FtV06qo')
    ).toEqual({ kind: 'video', youtubeId: '1Tl2FtV06qo' });

    expect(
      parseYoutubeInput(
        'https://www.youtube.com/playlist?list=PLXIclLvfETS3AgCnZg4N6QqHu_T27XKIq'
      )
    ).toEqual({
      kind: 'playlist',
      playlistId: 'PLXIclLvfETS3AgCnZg4N6QqHu_T27XKIq',
    });

    expect(parseYoutubeInput('rFZHOHl-L8A')).toEqual({
      kind: 'video',
      youtubeId: 'rFZHOHl-L8A',
    });

    expect(parseYoutubeInput('')).toBeNull();
    expect(parseYoutubeInput('https://example.com/not-youtube')).toBeNull();
    expect(parseYoutubeInput('too-short')).toBeNull();
  });
});
