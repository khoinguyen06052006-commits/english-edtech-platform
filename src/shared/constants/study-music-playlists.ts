export type StudyTrackCategory =
  | 'vpop-hot'
  | 'vpop-chill'
  | 'vpop-lofi'
  | 'lofi-global'
  | 'piano-ghibli';

export interface StudyTrack {
  id: string;
  title: string;
  artist: string;
  youtubeId: string;
  category: StudyTrackCategory;
  moodTag: string;
  isLiveRadio?: boolean;
  isLongMix?: boolean;
  isCustom?: boolean;
}

export interface StudyYoutubePlaylist {
  id: string;
  title: string;
  channel: string;
  playlistId: string;
  category: StudyTrackCategory;
  isCustom?: boolean;
}

export const HOMEPAGE_THEME_TRACK: StudyTrack = {
  id: 'home-theme-phat-mer',
  title: 'Phật (the Buddha of my life)',
  artist: 'mer ft. Khoai Lang Thang',
  youtubeId: '7MrxoDU5PrE',
  category: 'vpop-chill',
  moodTag: 'Nhạc nền trang chủ · Dịu nhẹ',
};

/**
 * A. 69 Verified Vietnamese Tracks (includes Homepage Theme Track at top of vpop-chill)
 */
export const STUDY_VPOP_TRACKS: ReadonlyArray<StudyTrack> = [
  HOMEPAGE_THEME_TRACK,
  { id: 'vp-01', youtubeId: 'CL13X-8o4h0', title: 'Bắc Bling (Bắc Ninh)', artist: 'Hòa Minzy ft. NS Xuân Hinh, Masew, Tuấn Cry', category: 'vpop-hot', moodTag: 'Sôi động' },
  { id: 'vp-02', youtubeId: 'js6JBdLzNn4', title: 'Dù Cho Tận Thế (Vẫn Yêu Em)', artist: 'ERIK', category: 'vpop-hot', moodTag: 'Ballad Hot' },
  { id: 'vp-03', youtubeId: 'ZvbwY5qUYnc', title: 'Chăm Em Một Đời', artist: 'Đức Phúc ft. Kai Đinh & Kewtiie', category: 'vpop-hot', moodTag: 'Ngọt ngào' },
  { id: 'vp-04', youtubeId: 'lRsaDQtYqAo', title: 'Mất Kết Nối', artist: 'Dương Domic', category: 'vpop-hot', moodTag: 'Bắt tai' },
  { id: 'vp-05', youtubeId: 'qRuSS93OEfw', title: 'Tràn Bộ Nhớ', artist: 'Dương Domic', category: 'vpop-hot', moodTag: 'Tươi trẻ' },
  { id: 'vp-06', youtubeId: 'OZmK0YuSmXU', title: 'Dancing In The Dark', artist: 'SOOBIN', category: 'vpop-hot', moodTag: 'R&B Cuốn' },
  { id: 'vp-07', youtubeId: 'SeWt7IpZ0CA', title: 'Giá Như', artist: 'SOOBIN', category: 'vpop-chill', moodTag: 'Sâu lắng' },
  { id: 'vp-08', youtubeId: 'YBNR6iXd0sg', title: 'Heyyy', artist: 'SOOBIN', category: 'vpop-hot', moodTag: 'Năng lượng' },
  { id: 'vp-09', youtubeId: '0nSJf7dwTtM', title: 'Tiến Hay Lùi', artist: 'SOOBIN x Bùi Công Nam', category: 'vpop-hot', moodTag: 'Cảm hứng' },
  { id: 'vp-10', youtubeId: 'abPmZCZZrFA', title: 'Đừng Làm Trái Tim Anh Đau', artist: 'Sơn Tùng M-TP', category: 'vpop-hot', moodTag: 'Tích cực' },
  { id: 'vp-11', youtubeId: 'zoEtcR5EW08', title: 'Chúng Ta Của Tương Lai', artist: 'Sơn Tùng M-TP', category: 'vpop-hot', moodTag: 'Pop Synth' },
  { id: 'vp-12', youtubeId: '6t-MjBazs3o', title: 'Có Chắc Yêu Là Đây', artist: 'Sơn Tùng M-TP', category: 'vpop-hot', moodTag: 'Vui tươi' },
  { id: 'vp-13', youtubeId: '7ig2lXjozdw', title: 'Thủy Triều', artist: 'Quang Hùng MasterD', category: 'vpop-hot', moodTag: 'Nhịp cuốn' },
  { id: 'vp-14', youtubeId: '2tyfki34jMM', title: 'Tình Đầu Quá Chén', artist: 'NEGAV x Quang Hùng MasterD x Erik x Pháp Kiều', category: 'vpop-hot', moodTag: 'Sôi động' },
  { id: 'vp-15', youtubeId: 'HX3UcwUYMjM', title: 'MADE IN VIETNAM', artist: 'DTAP x NSND Thanh Hoa x Trúc Nhân x Phương Mỹ Chi', category: 'vpop-hot', moodTag: 'Hào hùng' },
  { id: 'vp-16', youtubeId: '1Lpgh3bTJfw', title: 'Chopsticks (Live Sing!Asia)', artist: 'Phương Mỹ Chi x DTAP x INUS', category: 'vpop-hot', moodTag: 'Live Chất' },
  { id: 'vp-17', youtubeId: 'f9P7_qWrf38', title: 'Bình Yên', artist: 'Vũ. ft. Binz', category: 'vpop-chill', moodTag: 'Thư giãn' },
  { id: 'vp-18', youtubeId: 'h6RONxjPBf4', title: 'Những Lời Hứa Bỏ Quên', artist: 'Vũ. x Dear Jane', category: 'vpop-chill', moodTag: 'Indie Chill' },
  { id: 'vp-19', youtubeId: 'ixdSsW5n2rI', title: 'Bước Qua Nhau', artist: 'Vũ.', category: 'vpop-chill', moodTag: 'Nhẹ nhàng' },
  { id: 'vp-20', youtubeId: 'EqKUpelTb6A', title: 'Tái Sinh', artist: 'Tùng Dương', category: 'vpop-hot', moodTag: 'Nội lực' },
  { id: 'vp-21', youtubeId: '82EpsdwRAII', title: 'Tái Sinh (Version Tăng Duy Tân)', artist: 'Tăng Duy Tân', category: 'vpop-hot', moodTag: 'Pop Cuốn' },
  { id: 'vp-22', youtubeId: 'GpmOn4RyzZI', title: 'Cắt Đôi Nỗi Sầu', artist: 'Tăng Duy Tân ft. DRUM7', category: 'vpop-hot', moodTag: 'Nhịp nhanh' },
  { id: 'vp-23', youtubeId: 'LaxkmhiECfM', title: 'Bên Trên Tầng Lầu', artist: 'Tăng Duy Tân', category: 'vpop-hot', moodTag: 'Bắt nhịp' },
  { id: 'vp-24', youtubeId: 'n-k_aUsOaaQ', title: 'Hoa Bất Tử', artist: 'Thành Đạt x Phát Huy T4', category: 'vpop-hot', moodTag: 'Ballad' },
  { id: 'vp-25', youtubeId: 'YRQwTwhnUd4', title: 'Ngày Ta Có Nhau', artist: 'LyLy x Anh Tú', category: 'vpop-chill', moodTag: 'Êm dịu' },
  { id: 'vp-26', youtubeId: 'RU-6M5Qn1sQ', title: 'Vì Em', artist: 'Đình Dũng', category: 'vpop-chill', moodTag: 'Sâu lắng' },
  { id: 'vp-27', youtubeId: 'dVX5pGOiLTo', title: 'Việc Lớn', artist: 'Đen ft. Nhóm Dòng Thời Gian', category: 'vpop-chill', moodTag: 'Truyền cảm hứng' },
  { id: 'vp-28', youtubeId: 'QI_90Dnhokc', title: 'Mùa Hè 26', artist: 'Đen ft. Pink Frog', category: 'vpop-chill', moodTag: 'Thư thái' },
  { id: 'vp-29', youtubeId: 'DAPigyQ9NSg', title: 'Nhạc Của Rừng', artist: 'Đen ft. Hiền VK', category: 'vpop-chill', moodTag: 'Tự nhiên' },
  { id: 'vp-30', youtubeId: 'ukHK1GVyr0I', title: 'Nấu Ăn Cho Em', artist: 'Đen ft. PiaLinh', category: 'vpop-chill', moodTag: 'Ấm áp' },
  { id: 'vp-31', youtubeId: 'UVbv-PJXm14', title: 'Mang Tiền Về Cho Mẹ', artist: 'Đen ft. Nguyên Thảo', category: 'vpop-chill', moodTag: 'Động lực' },
  { id: 'vp-32', youtubeId: 'sJt_i0hOugA', title: 'Exit Sign', artist: 'HIEUTHUHAI ft. marzuz', category: 'vpop-chill', moodTag: 'Lofi Rap' },
  { id: 'vp-33', youtubeId: 'i0nd3NPJ4MI', title: 'Không Thể Say', artist: 'HIEUTHUHAI', category: 'vpop-hot', moodTag: 'Nhịp cuốn' },
  { id: 'vp-34', youtubeId: '1OJQdxT6WHE', title: 'Ngủ Một Mình (Tình Rất Tình)', artist: 'HIEUTHUHAI ft. Negav', category: 'vpop-chill', moodTag: 'Chill Đêm' },
  { id: 'vp-35', youtubeId: 'dm5-tn1Rug0', title: 'Chịu Cách Mình Nói Thua', artist: 'RHYDER ft. BAN x COOLKID', category: 'vpop-hot', moodTag: 'Pop Rap' },
  { id: 'vp-36', youtubeId: 'nHP2y3EeshQ', title: 'Anh Biết Rồi', artist: 'RHYDER', category: 'vpop-chill', moodTag: 'Nhẹ nhàng' },
  { id: 'vp-37', youtubeId: 'Bb5Qb7ziIig', title: 'Dạo Này', artist: 'Obito', category: 'vpop-chill', moodTag: 'Mộc mạc' },
  { id: 'vp-38', youtubeId: 'OerAX-zKyvg', title: 'Hà Nội', artist: 'Obito ft. VSTRA', category: 'vpop-chill', moodTag: 'Hoài niệm' },
  { id: 'vp-39', youtubeId: 'vPz8ftK_4bk', title: 'Đánh Đổi', artist: 'Obito ft. MCK', category: 'vpop-chill', moodTag: 'Suy tư' },
  { id: 'vp-40', youtubeId: 'lUrmyU1cnxU', title: 'Simple Love', artist: 'Obito x Seachains x Davis x Lena', category: 'vpop-chill', moodTag: 'Dễ thương' },
  { id: 'vp-41', youtubeId: 'ZqDBgYPpUTg', title: 'Your Smile (Live Session)', artist: 'Obito ft. VSTRA', category: 'vpop-chill', moodTag: 'Acoustic' },
  { id: 'vp-42', youtubeId: 'zepHPnUDROE', title: 'Từng Quen', artist: 'Wren Evans', category: 'vpop-hot', moodTag: 'R&B Mượt' },
  { id: 'vp-43', youtubeId: 'B9otsRRe0BE', title: 'Phóng Đổ Tim Em', artist: 'Wren Evans', category: 'vpop-hot', moodTag: 'Bắt tai' },
  { id: 'vp-44', youtubeId: 'fyMgBQioTLo', title: 'Nếu Lúc Đó', artist: 'tlinh ft. 2pillz', category: 'vpop-chill', moodTag: 'R&B Chill' },
  { id: 'vp-45', youtubeId: 'mzqvF_rIOx8', title: 'Sau Lời Từ Khước (OST MAI)', artist: 'Phan Mạnh Quỳnh', category: 'vpop-chill', moodTag: 'Sâu lắng' },
  { id: 'vp-46', youtubeId: 'EUEUZDV-in0', title: 'Có Chàng Trai Viết Lên Cây', artist: 'Phan Mạnh Quỳnh', category: 'vpop-chill', moodTag: 'Acoustic' },
  { id: 'vp-47', youtubeId: 'gIoeg-VDjNs', title: 'Tìm Được Nhau Khó Thế Nào', artist: 'Bùi Công Nam', category: 'vpop-chill', moodTag: 'Ấm áp' },
  { id: 'vp-48', youtubeId: 'fD_pVFCA6-0', title: 'Em', artist: 'MAYDAYs', category: 'vpop-chill', moodTag: 'Indie Mềm' },
  { id: 'vp-49', youtubeId: 'WCm2elbTEZQ', title: 'Chăm Hoa', artist: 'MONO', category: 'vpop-hot', moodTag: 'Tươi vui' },
  { id: 'vp-50', youtubeId: 'CHw1b_1LVBA', title: 'Waiting For You', artist: 'MONO', category: 'vpop-hot', moodTag: 'Synth Pop' },
  { id: 'vp-51', youtubeId: 'sU8G7Q4rUA4', title: 'Nâng Chén Tiêu Sầu', artist: 'Bích Phương', category: 'vpop-hot', moodTag: 'Hiện đại' },
  { id: 'vp-52', youtubeId: 'jEKTZQHuI1Y', title: 'Mộng Yu', artist: 'AMEE ft. MCK', category: 'vpop-chill', moodTag: 'Mơ màng' },
  { id: 'vp-53', youtubeId: '2iidlwQ-NfU', title: 'vaicaunoicokhiennguoithaydoi', artist: 'GREY D x tlinh', category: 'vpop-chill', moodTag: 'Nhẹ êm' },
  { id: 'vp-54', youtubeId: 'i7ZyZHIY2Jw', title: 'dự báo thời tiết hôm nay mưa', artist: 'GREY D', category: 'vpop-chill', moodTag: 'Ngày mưa' },
  { id: 'vp-55', youtubeId: 'i4qZmKSFYvI', title: 'Từng Là', artist: 'Vũ Cát Tường', category: 'vpop-chill', moodTag: 'Trữ tình' },
  { id: 'vp-56', youtubeId: 'ZXNrz72k1ew', title: 'Gặp Lại Năm Ta 60', artist: 'Orange', category: 'vpop-chill', moodTag: 'Sâu lắng' },
  { id: 'vp-57', youtubeId: '02ODKglDVQs', title: 'Vì Anh Đâu Có Biết', artist: 'Madihu ft. Vũ.', category: 'vpop-chill', moodTag: 'Indie Chill' },
  { id: 'vp-58', youtubeId: 'akgNYX8i9Xs', title: 'Chuyện Rằng', artist: 'Thịnh Suy', category: 'vpop-chill', moodTag: 'Mộc mạc' },
  { id: 'vp-59', youtubeId: 'o9PCFolqlnc', title: 'Có Nhau', artist: 'Thịnh Suy', category: 'vpop-chill', moodTag: 'Ấm cúng' },
  { id: 'vp-60', youtubeId: 'Zzn9-ATB9aU', title: 'Nàng Thơ', artist: 'Hoàng Dũng', category: 'vpop-chill', moodTag: 'Dịu êm' },
  { id: 'vp-61', youtubeId: 'T0sHaz4H9MQ', title: 'Vùng Ký Ức', artist: 'Chillies', category: 'vpop-chill', moodTag: 'Band Chill' },
  { id: 'vp-62', youtubeId: 'LZN4I3K8SC0', title: 'Cứ Chill Thôi', artist: 'Chillies ft. Suni Hạ Linh & Rhymastic', category: 'vpop-chill', moodTag: 'Thư giãn' },
  { id: 'vp-63', youtubeId: 'AE3eD-XV4vg', title: 'Có Em Đời Bỗng Vui', artist: 'Chillies', category: 'vpop-chill', moodTag: 'Tích cực' },
  { id: 'vp-64', youtubeId: 'GQ4F9k4USfA', title: 'Nước Mắt Em Lau Bằng Tình Yêu Mới', artist: 'Da LAB ft. Tóc Tiên', category: 'vpop-chill', moodTag: 'Ballad' },
  { id: 'vp-65', youtubeId: 'GgQFO8dL5XQ', title: 'Thanh Xuân', artist: 'Da LAB', category: 'vpop-chill', moodTag: 'Hoài niệm' },
  { id: 'vp-66', youtubeId: 'UCXao7aTDQM', title: 'Tháng Tư Là Lời Nói Dối Của Em', artist: 'Hà Anh Tuấn', category: 'vpop-chill', moodTag: 'Kinh điển' },
  { id: 'vp-67', youtubeId: 'ZF3b1nK-TjM', title: 'Đi Đu Đưa Đi', artist: 'Bích Phương', category: 'vpop-hot', moodTag: 'Sôi động' },
  { id: 'vp-68', youtubeId: 'sbfks7HdRoE', title: 'Gửi Anh Xa Nhớ', artist: 'Bích Phương', category: 'vpop-chill', moodTag: 'Dịu ngọt' },
];

/**
 * B. 27 Verified Lofi, Piano Ghibli & V-Lofi Study Mixes / Radios
 */
export const STUDY_LOFI_TRACKS: ReadonlyArray<StudyTrack> = [
  { id: 'lf-01', youtubeId: 'rFZHOHl-L8A', title: 'lofi hip hop radio — beats to relax/study to', artist: 'Lofi Girl', category: 'lofi-global', moodTag: 'Radio 24/7', isLiveRadio: true },
  { id: 'lf-02', youtubeId: 'inmtIsvuLQ0', title: 'Cozy Winter Music — Lofi Beats 2026', artist: 'Lofi Girl', category: 'lofi-global', moodTag: 'Mùa đông ấm' },
  { id: 'lf-03', youtubeId: 'fsPRybb-xXg', title: 'Cozy Spring Lofi — Chill Study Beats 2026', artist: 'Lofi Girl', category: 'lofi-global', moodTag: 'Mùa xuân dịu' },
  { id: 'lf-04', youtubeId: '1Tl2FtV06qo', title: 'Asian Lofi Radio — Beats to Study', artist: 'Lofi Girl', category: 'lofi-global', moodTag: 'Á Đông 24/7', isLiveRadio: true },
  { id: 'lf-05', youtubeId: 'E2vONfzoyRI', title: 'Jazz Lofi Radio — Beats to Chill/Study', artist: 'Lofi Girl', category: 'lofi-global', moodTag: 'Jazz 24/7', isLiveRadio: true },
  { id: 'lf-06', youtubeId: 'CwPCy1GLS38', title: 'Sad Lofi Radio — Beats for Rainy Days', artist: 'Lofi Girl', category: 'lofi-global', moodTag: 'Ngày mưa 24/7', isLiveRadio: true },
  { id: 'lf-07', youtubeId: 'N0snMcR6aaA', title: 'Relaxing Piano Radio — Calm Focus', artist: 'Lofi Girl', category: 'piano-ghibli', moodTag: 'Piano 24/7', isLiveRadio: true },
  { id: 'lf-08', youtubeId: 'BYTxPFj44uo', title: 'Why The Rush? — Cat Jazz Lo-Fi Beats (3h31m)', artist: 'chill chill journal', category: 'lofi-global', moodTag: 'Jazz 3.5h' },
  { id: 'lf-09', youtubeId: 'Yqk13qPcXis', title: 'Ocean Lofi Vibes — Japanese Shoreline', artist: 'Music Chill Beats', category: 'lofi-global', moodTag: 'Biển êm' },
  { id: 'lf-10', youtubeId: 'Xf3-4A-uEc8', title: 'Deep Focus Lofi Mix (11h54m)', artist: 'CHILL VILLAGE', category: 'lofi-global', moodTag: 'Tập trung sâu' },
  { id: 'lf-11', youtubeId: 'OO0CxVfqceQ', title: 'Studio Ghibli Piano & Gentle Rain (7h18m)', artist: 'kno Music', category: 'piano-ghibli', moodTag: 'Ghibli & Mưa' },
  { id: 'lf-12', youtubeId: 'WGr1v707pYM', title: 'Studio Ghibli Piano with Rain Splash (2h)', artist: 'DeeKarma', category: 'piano-ghibli', moodTag: 'Ghibli 2h' },
  { id: 'lf-13', youtubeId: 'BQGKnEga31I', title: 'Studio Ghibli Relaxing Piano With Rain (2h)', artist: 'Camilo', category: 'piano-ghibli', moodTag: 'Piano Dịu' },
  { id: 'lf-14', youtubeId: 'UViY_llGrYI', title: 'Rainy Night Study — Ghibli Lofi Hip Hop', artist: 'Late Night Cocoa', category: 'piano-ghibli', moodTag: 'Đêm mưa' },
  { id: 'lf-15', youtubeId: 'NdgSRwECVJc', title: 'Late Night Rain LoFi — Ghibli Room', artist: 'Ghibli Daily Vlog', category: 'piano-ghibli', moodTag: 'Ghibli Lofi' },
  { id: 'lf-16', youtubeId: 'I68FB0UI1tA', title: 'Ký Ức Thanh Xuân — 3h V-Pop Piano Không Lời', artist: 'Alice Piano', category: 'piano-ghibli', moodTag: 'Piano Việt 3h' },
  { id: 'lf-17', youtubeId: 'i9rBIgU0Lps', title: 'Nhạc Chill Không Lời — Lofi Nhẹ Nhàng', artist: 'Gió Thu Chill', category: 'vpop-lofi', moodTag: 'Không lời' },
  { id: 'lf-18', youtubeId: 'vhLlrql2R7Y', title: 'Nhạc Baroque & Lofi Không Lời Tập Trung', artist: 'Phuongg', category: 'piano-ghibli', moodTag: 'Baroque Focus' },
  { id: 'lf-19', youtubeId: 'nZtFlrwCbs4', title: 'Study With Me 3 Tiếng — Pomodoro 50/10', artist: 'jawonee', category: 'vpop-lofi', moodTag: 'Study 3h' },
  { id: 'lf-20', youtubeId: 'Kk5QycjB5l0', title: 'Nhạc Chill Nhẹ Nhàng — V-Pop Chill & Ballad', artist: 'Chà Là Chill', category: 'vpop-lofi', moodTag: 'V-Pop Chill' },
  { id: 'lf-21', youtubeId: 'JBCFKYt14P4', title: 'Nhạc Lofi Chill Nhẹ Nhàng (17 bài)', artist: 'to thich cau', category: 'vpop-lofi', moodTag: 'V-Lofi 17 bài' },
  { id: 'lf-22', youtubeId: '9faXWAtzJqQ', title: 'Nhạc Chill 6 Giờ Chiều — Lofi Nhẹ Nhàng', artist: 'to thich cau', category: 'vpop-lofi', moodTag: 'Chiều dịu' },
  { id: 'lf-23', youtubeId: 'ISqu9deRH4M', title: 'Nhạc Lofi Chill Yêu Đời Tươi Vui (30 bài)', artist: 'Iu Là Đây', category: 'vpop-lofi', moodTag: 'Tươi vui' },
  { id: 'lf-24', youtubeId: 'oGUQCMnuw78', title: 'Những Bản Nhạc Lofi Chill Nhẹ Nhàng', artist: 'Will M', category: 'vpop-lofi', moodTag: 'V-Lofi Mix' },
  { id: 'lf-25', youtubeId: 'Z7862VSRzAs', title: 'Bình Yên & Ballad Việt Nhẹ Nhàng', artist: 'Gác Xép', category: 'vpop-lofi', moodTag: 'Gác xép Chill' },
  { id: 'lf-26', youtubeId: 'tVLPPKEKU3Y', title: 'Nước Mắt Em Lau Bằng Tình Yêu Mới (Lofi Ver.)', artist: 'Da LAB ft. Tóc Tiên x CM1X', category: 'vpop-lofi', moodTag: 'Lofi Cover' },
  { id: 'lf-27', youtubeId: '1VPVFJeEpSU', title: 'Gặp Lại Năm Ta 60 (Lofi Ver.)', artist: 'Orange x Orinn', category: 'vpop-lofi', moodTag: 'Lofi Cover' },
];

/**
 * C1. 3 Verified Long-Form Vietnamese Mixes
 */
export const STUDY_LONG_MIX_TRACKS: ReadonlyArray<StudyTrack> = [
  { id: 'mix-01', youtubeId: '2h3MEoRD60I', title: 'Top Nhạc Việt 2026 (2h27m)', artist: 'Tuyển Tập Tổng Hợp', category: 'vpop-lofi', moodTag: 'Mix 2h27m', isLongMix: true },
  { id: 'mix-02', youtubeId: 'cfqWQxfiS-o', title: 'Ballad Hot Trend 2026 (1h21m)', artist: 'Tuyển Tập Ballad', category: 'vpop-lofi', moodTag: 'Mix 1h21m', isLongMix: true },
  { id: 'mix-03', youtubeId: 'SCa-JxCDpnM', title: 'Top Nhạc Trẻ 2026 (1h24m)', artist: 'Tuyển Tập Nhạc Trẻ', category: 'vpop-lofi', moodTag: 'Mix 1h24m', isLongMix: true },
];

/**
 * C2. 7 Verified YouTube Playlists (listType: 'playlist')
 */
export const STUDY_YOUTUBE_PLAYLISTS: ReadonlyArray<StudyYoutubePlaylist> = [
  { id: 'pl-01', playlistId: 'PLXIclLvfETS3AgCnZg4N6QqHu_T27XKIq', title: 'Lofi Hip Hop Study', channel: 'Mimi Lofi Chill', category: 'lofi-global' },
  { id: 'pl-02', playlistId: 'PLt7bG0K25iXj2h1eql20RZIPB_2CtK659', title: 'Chillhop Radio', channel: 'Chillhop Music', category: 'lofi-global' },
  { id: 'pl-03', playlistId: 'PL6fhs6TSspZv0F0YgsG-p7Mn189CU2XKS', title: 'Lofi Fruits Music', channel: 'Lofi Fruits', category: 'lofi-global' },
  { id: 'pl-04', playlistId: 'PLXIclLvfETS0GFbNbRpwCgh1CGwO6hLrv', title: 'Chill Drive 24/7 Lofi', channel: 'Mimi Lofi Chill', category: 'lofi-global' },
  { id: 'pl-05', playlistId: 'PLi8ZVZZLpNVYFO4ENMP-qIjF5OtPBYVA6', title: 'Chill Lofi Mix', channel: 'Bluey Chillhop', category: 'lofi-global' },
  { id: 'pl-06', playlistId: 'PLhdGkY-ySxJLOW8SRswzerTOq89wlHaEU', title: 'BXH Nhạc Trẻ Mới Nhất', channel: 'ACV', category: 'vpop-lofi' },
  { id: 'pl-07', playlistId: 'PLMk-tyR9x-qD8C88ETB9AfybhBTPi-HvF', title: 'Nhạc Trẻ Ballad Hot Trend 2026', channel: 'V-Pop Ballad', category: 'vpop-lofi' },
];

export const ALL_BUILTIN_STUDY_TRACKS: ReadonlyArray<StudyTrack> = [
  ...STUDY_VPOP_TRACKS,
  ...STUDY_LOFI_TRACKS,
  ...STUDY_LONG_MIX_TRACKS,
];

export type ParsedYoutubeInput =
  | { kind: 'video'; youtubeId: string }
  | { kind: 'playlist'; playlistId: string };

const YOUTUBE_VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const YOUTUBE_PLAYLIST_ID_RE = /^[a-zA-Z0-9_-]{12,64}$/;

/**
 * Parses a YouTube video or playlist URL (or raw ID) cleanly without any API key.
 * Supports youtube.com/watch?v=..., youtu.be/..., music.youtube.com/..., /live/..., /shorts/..., /playlist?list=...
 */
export function parseYoutubeInput(raw: string): ParsedYoutubeInput | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (YOUTUBE_VIDEO_ID_RE.test(trimmed)) {
    return { kind: 'video', youtubeId: trimmed };
  }

  try {
    const normalizedUrl = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const url = new URL(normalizedUrl);
    const host = url.hostname.toLowerCase();

    if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
      const seg = url.pathname.split('/').filter(Boolean)[0];
      if (seg && YOUTUBE_VIDEO_ID_RE.test(seg)) {
        return { kind: 'video', youtubeId: seg };
      }
    }

    if (host.includes('youtube.com')) {
      const vParam = url.searchParams.get('v');
      const listParam = url.searchParams.get('list');

      // Explicit /playlist?list=... takes playlist priority
      if (
        url.pathname.startsWith('/playlist') &&
        listParam &&
        YOUTUBE_PLAYLIST_ID_RE.test(listParam)
      ) {
        return { kind: 'playlist', playlistId: listParam };
      }

      if (vParam && YOUTUBE_VIDEO_ID_RE.test(vParam)) {
        return { kind: 'video', youtubeId: vParam };
      }

      const pathParts = url.pathname.split('/').filter(Boolean);
      if (
        (pathParts[0] === 'live' ||
          pathParts[0] === 'shorts' ||
          pathParts[0] === 'embed') &&
        pathParts[1] &&
        YOUTUBE_VIDEO_ID_RE.test(pathParts[1])
      ) {
        return { kind: 'video', youtubeId: pathParts[1] };
      }

      if (listParam && YOUTUBE_PLAYLIST_ID_RE.test(listParam)) {
        return { kind: 'playlist', playlistId: listParam };
      }
    }
  } catch {
    return null;
  }

  return null;
}
