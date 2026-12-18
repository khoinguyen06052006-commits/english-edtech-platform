export type LegoBrickSlot = 'prefix' | 'root' | 'suffix';

export interface EtymologyBrick {
  id: string;
  slot: LegoBrickSlot;
  label: string;
  meaningVi: string;
  origin: 'Latin' | 'Hy Lạp';
}

export interface EtymologyCombo {
  id: string;
  prefixId: string | null;
  rootId: string;
  suffixId: string | null;
  word: string;
  ipa: string;
  cefrLevel: 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  formulaVi: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
}

export interface UnseenWordQuizItem {
  id: string;
  word: string;
  ipa: string;
  morphemeHints: Array<{ part: string; meaningVi: string }>;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanationVi: string;
}

export interface WordHistoryStory {
  id: string;
  word: string;
  ipa: string;
  emoji: string;
  eraTag: string;
  originAnchorVi: string;
  storyVi: string;
  modernMeaningVi: string;
}

// =========================================================================
// 1. 38 MẢNH GHÉP LEGO (16 TIỀN TỐ + 16 GỐC TỪ + 6 HẬU TỐ)
// =========================================================================
export const ETYMOLOGY_BRICKS: EtymologyBrick[] = [
  // 16 Prefixes
  { id: 'pre-', slot: 'prefix', label: 'pre-', meaningVi: 'trước', origin: 'Latin' },
  { id: 're-', slot: 'prefix', label: 're-', meaningVi: 'lại / ngược lại', origin: 'Latin' },
  { id: 'sub-', slot: 'prefix', label: 'sub-', meaningVi: 'dưới / phụ', origin: 'Latin' },
  { id: 'trans-', slot: 'prefix', label: 'trans-', meaningVi: 'xuyên qua / chuyển đổi', origin: 'Latin' },
  { id: 'inter-', slot: 'prefix', label: 'inter-', meaningVi: 'giữa / lẫn nhau', origin: 'Latin' },
  { id: 'anti-', slot: 'prefix', label: 'anti-', meaningVi: 'chống lại', origin: 'Hy Lạp' },
  { id: 'auto-', slot: 'prefix', label: 'auto-', meaningVi: 'tự mình / tự động', origin: 'Hy Lạp' },
  { id: 'mono-', slot: 'prefix', label: 'mono-', meaningVi: 'một / đơn', origin: 'Hy Lạp' },
  { id: 'multi-', slot: 'prefix', label: 'multi-', meaningVi: 'nhiều / đa', origin: 'Latin' },
  { id: 'tele-', slot: 'prefix', label: 'tele-', meaningVi: 'từ xa', origin: 'Hy Lạp' },
  { id: 'bio-', slot: 'prefix', label: 'bio-', meaningVi: 'sự sống / sinh học', origin: 'Hy Lạp' },
  { id: 'geo-', slot: 'prefix', label: 'geo-', meaningVi: 'trái đất / địa lý', origin: 'Hy Lạp' },
  { id: 'micro-', slot: 'prefix', label: 'micro-', meaningVi: 'siêu nhỏ', origin: 'Hy Lạp' },
  { id: 'macro-', slot: 'prefix', label: 'macro-', meaningVi: 'rất lớn / vĩ mô', origin: 'Hy Lạp' },
  { id: 'bene-', slot: 'prefix', label: 'bene-', meaningVi: 'tốt lành', origin: 'Latin' },
  { id: 'mal-', slot: 'prefix', label: 'mal-', meaningVi: 'xấu / sai trái', origin: 'Latin' },

  // 16 Roots
  { id: 'dict', slot: 'root', label: 'dict', meaningVi: 'nói / tuyên bố', origin: 'Latin' },
  { id: 'scrib', slot: 'root', label: 'scrib / script', meaningVi: 'viết / khắc', origin: 'Latin' },
  { id: 'spect', slot: 'root', label: 'spect', meaningVi: 'nhìn / quan sát', origin: 'Latin' },
  { id: 'port', slot: 'root', label: 'port', meaningVi: 'mang / vận chuyển', origin: 'Latin' },
  { id: 'struct', slot: 'root', label: 'struct', meaningVi: 'xây dựng', origin: 'Latin' },
  { id: 'rupt', slot: 'root', label: 'rupt', meaningVi: 'phá vỡ / cắt ngang', origin: 'Latin' },
  { id: 'vid', slot: 'root', label: 'vid / vis', meaningVi: 'thấy / nhìn thấy', origin: 'Latin' },
  { id: 'aud', slot: 'root', label: 'aud', meaningVi: 'nghe', origin: 'Latin' },
  { id: 'phon', slot: 'root', label: 'phon', meaningVi: 'âm thanh / giọng nói', origin: 'Hy Lạp' },
  { id: 'scope', slot: 'root', label: 'scope', meaningVi: 'ống ngắm / quan sát', origin: 'Hy Lạp' },
  { id: 'graph', slot: 'root', label: 'graph', meaningVi: 'vẽ / viết / ghi chép', origin: 'Hy Lạp' },
  { id: 'chron', slot: 'root', label: 'chron', meaningVi: 'thời gian', origin: 'Hy Lạp' },
  { id: 'logy', slot: 'root', label: 'log / logy', meaningVi: 'lời nói / ngành học', origin: 'Hy Lạp' },
  { id: 'path', slot: 'root', label: 'path', meaningVi: 'cảm xúc / bệnh lý', origin: 'Hy Lạp' },
  { id: 'mit', slot: 'root', label: 'mit / miss', meaningVi: 'gửi đi / phát đi', origin: 'Latin' },
  { id: 'ject', slot: 'root', label: 'ject', meaningVi: 'ném / phóng ra', origin: 'Latin' },

  // 6 Suffixes
  { id: '-tion', slot: 'suffix', label: '-tion / -sion', meaningVi: 'danh từ (hành động/kết quả)', origin: 'Latin' },
  { id: '-able', slot: 'suffix', label: '-able / -ible', meaningVi: 'tính từ (có thể làm được)', origin: 'Latin' },
  { id: '-ist', slot: 'suffix', label: '-ist', meaningVi: 'người chuyên về / theo trường phái', origin: 'Hy Lạp' },
  { id: '-ology', slot: 'suffix', label: '-ology', meaningVi: 'ngành khoa học nghiên cứu', origin: 'Hy Lạp' },
  { id: '-ment', slot: 'suffix', label: '-ment', meaningVi: 'danh từ (trạng thái/sản phẩm)', origin: 'Latin' },
  { id: '-ify', slot: 'suffix', label: '-ify', meaningVi: 'động từ (làm cho trở thành)', origin: 'Latin' },
];

// =========================================================================
// 2. 44 TỔ HỢP TỪ HỢP LỆ (>= 40)
// =========================================================================
export const ETYMOLOGY_COMBOS: EtymologyCombo[] = [
  { id: 'ec-01', prefixId: 'pre-', rootId: 'dict', suffixId: '-tion', word: 'prediction', ipa: '/prɪˈdɪk.ʃən/', cefrLevel: 'B1', formulaVi: 'pre- [trước] + dict [nói] + -ion [danh từ] = lời nói trước', meaningVi: 'sự dự đoán', exampleEn: 'Her economic prediction turned out to be spot-on.', exampleVi: 'Dự đoán kinh tế của cô ấy hóa ra cực kỳ chính xác.' },
  { id: 'ec-02', prefixId: 'pre-', rootId: 'dict', suffixId: '-able', word: 'predictable', ipa: '/prɪˈdɪk.tə.bəl/', cefrLevel: 'B2', formulaVi: 'pre- [trước] + dict [nói] + -able [có thể] = có thể đoán trước', meaningVi: 'có thể dự đoán được', exampleEn: 'The movie plot was a little too predictable.', exampleVi: 'Cốt truyện bộ phim hơi dễ đoán quá.' },
  { id: 'ec-03', prefixId: 'pre-', rootId: 'dict', suffixId: null, word: 'predict', ipa: '/prɪˈdɪkt/', cefrLevel: 'B1', formulaVi: 'pre- [trước] + dict [nói] = nói trước điều sắp tới', meaningVi: 'dự đoán', exampleEn: 'Meteorologists predict heavy rain tomorrow.', exampleVi: 'Các nhà khí tượng dự đoán ngày mai có mưa lớn.' },
  { id: 'ec-04', prefixId: 'bene-', rootId: 'dict', suffixId: '-tion', word: 'benediction', ipa: '/ˌben.əˈdɪk.ʃən/', cefrLevel: 'C2', formulaVi: 'bene- [tốt lành] + dict [nói] + -ion [danh từ] = lời nói chúc lành', meaningVi: 'lời chúc phúc', exampleEn: 'The ceremony concluded with a warm benediction.', exampleVi: 'Buổi lễ khép lại bằng lời chúc phúc ấm áp.' },
  { id: 'ec-05', prefixId: 'mal-', rootId: 'dict', suffixId: '-tion', word: 'malediction', ipa: '/ˌmæl.əˈdɪk.ʃən/', cefrLevel: 'C2', formulaVi: 'mal- [xấu] + dict [nói] + -ion [danh từ] = lời nói xấu/nguyền rủa', meaningVi: 'lời nguyền rủa', exampleEn: 'In the legend, the villain uttered a bitter malediction.', exampleVi: 'Trong truyền thuyết, kẻ phản diện thốt ra lời nguyền cay nghiệt.' },
  { id: 'ec-06', prefixId: 'pre-', rootId: 'scrib', suffixId: '-tion', word: 'prescription', ipa: '/prɪˈskrɪp.ʃən/', cefrLevel: 'B1', formulaVi: 'pre- [trước] + script [viết] + -ion [danh từ] = thứ bác sĩ viết ra trước khi mua thuốc', meaningVi: 'đơn thuốc', exampleEn: 'You need a doctor’s prescription for this medicine.', exampleVi: 'Bạn cần đơn thuốc của bác sĩ để mua loại thuốc này.' },
  { id: 'ec-07', prefixId: 'sub-', rootId: 'scrib', suffixId: '-tion', word: 'subscription', ipa: '/səbˈskrɪp.ʃən/', cefrLevel: 'B1', formulaVi: 'sub- [dưới] + script [viết] + -ion = ký tên ở dưới để đăng ký dài hạn', meaningVi: 'gói đăng ký định kỳ', exampleEn: 'I renewed my monthly magazine subscription.', exampleVi: 'Tôi vừa gia hạn gói đăng ký tạp chí hàng tháng.' },
  { id: 'ec-08', prefixId: 'trans-', rootId: 'scrib', suffixId: '-tion', word: 'transcription', ipa: '/trænˈskrɪp.ʃən/', cefrLevel: 'C1', formulaVi: 'trans- [chuyển đổi] + script [viết] + -ion = chuyển âm thanh sang văn bản viết', meaningVi: 'bản chép lời / phiên âm', exampleEn: 'Whisper generates an accurate transcription offline.', exampleVi: 'Whisper tạo ra bản chép lời chính xác ngay khi ngoại tuyến.' },
  { id: 'ec-09', prefixId: 're-', rootId: 'spect', suffixId: '-able', word: 'respectable', ipa: '/rɪˈspek.tə.bəl/', cefrLevel: 'B2', formulaVi: 're- [lại] + spect [nhìn] + -able [đáng] = đáng để ngoái nhìn kính trọng', meaningVi: 'đáng kính trọng, tử tế', exampleEn: 'They earned a very respectable score in the tournament.', exampleVi: 'Họ đạt được số điểm rất đáng nể trong giải đấu.' },
  { id: 'ec-10', prefixId: 're-', rootId: 'spect', suffixId: null, word: 'respect', ipa: '/rɪˈspekt/', cefrLevel: 'A2', formulaVi: 're- [lại] + spect [nhìn] = nhìn lại lần hai với sự tôn trọng', meaningVi: 'tôn trọng, kính trọng', exampleEn: 'We respect every learner’s unique pace.', exampleVi: 'Chúng tôi tôn trọng tốc độ riêng của mỗi người học.' },
  { id: 'ec-11', prefixId: 'trans-', rootId: 'port', suffixId: '-tion', word: 'transportation', ipa: '/ˌtræn.spɔːrˈteɪ.ʃən/', cefrLevel: 'A2', formulaVi: 'trans- [xuyên qua] + port [mang] + -tion = việc chuyên chở qua nơi khác', meaningVi: 'giao thông vận tải', exampleEn: 'Public transportation reduces urban air pollution.', exampleVi: 'Giao thông công cộng giúp giảm ô nhiễm không khí đô thị.' },
  { id: 'ec-12', prefixId: 'trans-', rootId: 'port', suffixId: null, word: 'transport', ipa: '/ˈtræn.spɔːrt/', cefrLevel: 'B1', formulaVi: 'trans- [qua] + port [mang] = mang đi xuyên qua vùng này sang vùng khác', meaningVi: 'vận chuyển', exampleEn: 'Electric trains transport thousands of commuters daily.', exampleVi: 'Tàu điện vận chuyển hàng nghìn người đi làm mỗi ngày.' },
  { id: 'ec-13', prefixId: null, rootId: 'port', suffixId: '-able', word: 'portable', ipa: '/ˈpɔːr.tə.bəl/', cefrLevel: 'B1', formulaVi: 'port [mang] + -able [có thể] = có thể xách/mang theo được', meaningVi: 'di động, dễ mang theo', exampleEn: 'A portable charger saved my phone during the flight.', exampleVi: 'Cục sạc dự phòng di động đã cứu điện thoại tôi suốt chuyến bay.' },
  { id: 'ec-14', prefixId: 'tele-', rootId: 'port', suffixId: '-tion', word: 'teleportation', ipa: '/ˌtel.ɪ.pɔːrˈteɪ.ʃən/', cefrLevel: 'C1', formulaVi: 'tele- [xa] + port [mang] + -tion = dịch chuyển từ xa tức thời', meaningVi: 'dịch chuyển tức thời', exampleEn: 'Teleportation remains a beloved dream in sci-fi films.', exampleVi: 'Dịch chuyển tức thời vẫn là giấc mơ yêu thích trong phim viễn tưởng.' },
  { id: 'ec-15', prefixId: 're-', rootId: 'struct', suffixId: '-tion', word: 'reconstruction', ipa: '/ˌriː.kənˈstrʌk.ʃən/', cefrLevel: 'B2', formulaVi: 're- [lại] + struct [xây] + -tion = xây dựng lại như mới', meaningVi: 'sự tái thiết, xây dựng lại', exampleEn: 'The historical museum completed a careful reconstruction.', exampleVi: 'Bảo tàng lịch sử đã hoàn tất đợt tái thiết tỉ mỉ.' },
  { id: 'ec-16', prefixId: 'sub-', rootId: 'struct', suffixId: null, word: 'substructure', ipa: '/ˈsʌb.strʌk.tʃər/', cefrLevel: 'C1', formulaVi: 'sub- [dưới] + struct [xây] = phần kết cấu xây bên dưới làm nền móng', meaningVi: 'cơ sở hạ tầng / kết cấu móng', exampleEn: 'Engineers inspected the bridge’s underwater substructure.', exampleVi: 'Các kỹ sư đã kiểm tra phần kết cấu móng dưới nước của cây cầu.' },
  { id: 'ec-17', prefixId: 'inter-', rootId: 'rupt', suffixId: '-tion', word: 'interruption', ipa: '/ˌɪn.təˈrʌp.ʃən/', cefrLevel: 'B1', formulaVi: 'inter- [giữa] + rupt [phá vỡ] + -tion = sự cắt ngang giữa chừng', meaningVi: 'sự gián đoạn, ngắt lời', exampleEn: 'We worked for two hours without a single interruption.', exampleVi: 'Chúng tôi làm việc 2 tiếng liền không một lần bị gián đoạn.' },
  { id: 'ec-18', prefixId: 'inter-', rootId: 'rupt', suffixId: null, word: 'interrupt', ipa: '/ˌɪn.təˈrʌpt/', cefrLevel: 'B1', formulaVi: 'inter- [giữa] + rupt [bẻ gãy] = xen vào bẻ ngang dòng nói', meaningVi: 'ngắt lời, làm gián đoạn', exampleEn: 'Sorry to interrupt, but there is an urgent call for you.', exampleVi: 'Xin lỗi đã ngắt lời, nhưng có cuộc gọi khẩn cho bạn.' },
  { id: 'ec-19', prefixId: 'tele-', rootId: 'vid', suffixId: '-tion', word: 'television', ipa: '/ˈtel.ɪ.vɪʒ.ən/', cefrLevel: 'A2', formulaVi: 'tele- [từ xa] + vis [nhìn thấy] + -ion = nhìn thấy hình ảnh truyền từ xa', meaningVi: 'truyền hình / tivi', exampleEn: 'Live television broadcast the moon landing worldwide.', exampleVi: 'Truyền hình trực tiếp đã phát sóng cuộc đổ bộ Mặt Trăng toàn cầu.' },
  { id: 'ec-20', prefixId: 're-', rootId: 'vid', suffixId: '-tion', word: 'revision', ipa: '/rɪˈvɪʒ.ən/', cefrLevel: 'B1', formulaVi: 're- [lại] + vis [nhìn] + -ion = nhìn lại để ôn tập hoặc sửa bản thảo', meaningVi: 'sự ôn tập / bản chỉnh sửa', exampleEn: 'Spaced revision makes vocabulary stick permanently.', exampleVi: 'Ôn tập ngắt quãng giúp từ vựng ghi sâu bền vững.' },
  { id: 'ec-21', prefixId: 'pre-', rootId: 'vid', suffixId: null, word: 'preview', ipa: '/ˈpriː.vjuː/', cefrLevel: 'A2', formulaVi: 'pre- [trước] + view/vid [nhìn] = xem trước', meaningVi: 'bản xem trước', exampleEn: 'Always check the preview before publishing your post.', exampleVi: 'Luôn kiểm tra bản xem trước trước khi đăng bài.' },
  { id: 'ec-22', prefixId: null, rootId: 'vid', suffixId: '-able', word: 'visible', ipa: '/ˈvɪz.ə.bəl/', cefrLevel: 'B1', formulaVi: 'vis [nhìn thấy] + -ible [có thể] = có thể nhìn thấy bằng mắt', meaningVi: 'có thể nhìn thấy rõ', exampleEn: 'The mountain peak is visible on clear mornings.', exampleVi: 'Đỉnh núi có thể nhìn thấy rõ vào những buổi sáng quang mây.' },
  { id: 'ec-23', prefixId: null, rootId: 'aud', suffixId: '-able', word: 'audible', ipa: '/ˈɔː.də.bəl/', cefrLevel: 'C1', formulaVi: 'aud [nghe] + -ible [có thể] = có thể nghe thấy được', meaningVi: 'nghe rõ được', exampleEn: 'Her whisper was barely audible across the noisy hall.', exampleVi: 'Tiếng thì thầm của cô ấy hầu như không nghe rõ qua hội trường ồn ào.' },
  { id: 'ec-24', prefixId: null, rootId: 'aud', suffixId: '-tion', word: 'audition', ipa: '/ɔːˈdɪʃ.ən/', cefrLevel: 'B2', formulaVi: 'aud [nghe] + -tion = buổi thử giọng để ban giám khảo lắng nghe', meaningVi: 'buổi thử giọng / thử vai', exampleEn: 'He practiced all month for his violin audition.', exampleVi: 'Cậu ấy luyện cả tháng cho buổi thử tài violin.' },
  { id: 'ec-25', prefixId: 'tele-', rootId: 'phon', suffixId: null, word: 'telephone', ipa: '/ˈtel.ə.foʊn/', cefrLevel: 'A2', formulaVi: 'tele- [xa] + phon [âm thanh] = truyền âm thanh từ xa', meaningVi: 'điện thoại', exampleEn: 'Alexander Graham Bell patented the first telephone in 1876.', exampleVi: 'Alexander Graham Bell được cấp bằng sáng chế điện thoại năm 1876.' },
  { id: 'ec-26', prefixId: 'micro-', rootId: 'phon', suffixId: null, word: 'microphone', ipa: '/ˈmaɪ.krə.foʊn/', cefrLevel: 'A2', formulaVi: 'micro- [siêu nhỏ] + phon [âm thanh] = thu khuếch đại âm thanh nhỏ', meaningVi: 'micro thu âm', exampleEn: 'Speak slightly closer to the microphone for FFT analysis.', exampleVi: 'Nói gần micro hơn một chút để phân tích phổ FFT.' },
  { id: 'ec-27', prefixId: 'mono-', rootId: 'phon', suffixId: null, word: 'monophone', ipa: '/ˈmɑː.nə.foʊn/', cefrLevel: 'C2', formulaVi: 'mono- [một] + phon [âm thanh] = một âm đơn / âm thanh đơn kênh', meaningVi: 'đơn âm / đơn kênh', exampleEn: 'Early radio broadcasts were transmitted in monophone sound.', exampleVi: 'Các buổi phát thanh đời đầu được truyền bằng âm thanh đơn kênh.' },
  { id: 'ec-28', prefixId: 'micro-', rootId: 'scope', suffixId: null, word: 'microscope', ipa: '/ˈmaɪ.krə.skoʊp/', cefrLevel: 'B1', formulaVi: 'micro- [siêu nhỏ] + scope [ống ngắm] = ống ngắm vật siêu nhỏ', meaningVi: 'kính hiển vi', exampleEn: 'Students examined plant cells under a microscope.', exampleVi: 'Học sinh quan sát tế bào thực vật dưới kính hiển vi.' },
  { id: 'ec-29', prefixId: 'tele-', rootId: 'scope', suffixId: null, word: 'telescope', ipa: '/ˈtel.ə.skoʊp/', cefrLevel: 'B1', formulaVi: 'tele- [xa] + scope [ống ngắm] = ống ngắm vật ở rất xa', meaningVi: 'kính thiên văn', exampleEn: 'Through the telescope, Saturn’s rings looked breathtaking.', exampleVi: 'Qua kính thiên văn, vành đai sao Thổ đẹp nghẹt thở.' },
  { id: 'ec-30', prefixId: 'auto-', rootId: 'graph', suffixId: null, word: 'autograph', ipa: '/ˈɔː.tə.ɡræf/', cefrLevel: 'B1', formulaVi: 'auto- [tự mình] + graph [viết] = chữ ký do chính tay mình viết', meaningVi: 'chữ ký lưu niệm', exampleEn: 'Fans lined up to get the author’s autograph.', exampleVi: 'Người hâm mộ xếp hàng xin chữ ký lưu niệm của tác giả.' },
  { id: 'ec-31', prefixId: 'bio-', rootId: 'graph', suffixId: null, word: 'biography', ipa: '/baɪˈɑː.ɡrə.fi/', cefrLevel: 'B1', formulaVi: 'bio- [cuộc đời/sự sống] + graph [viết] = viết về cuộc đời một ai đó', meaningVi: 'tiểu sử', exampleEn: 'I am reading a fascinating biography of Marie Curie.', exampleVi: 'Tôi đang đọc cuốn tiểu sử cuốn hút về Marie Curie.' },
  { id: 'ec-32', prefixId: 'geo-', rootId: 'graph', suffixId: null, word: 'geography', ipa: '/dʒiˈɑː.ɡrə.fi/', cefrLevel: 'A2', formulaVi: 'geo- [trái đất] + graph [vẽ/mô tả] = môn mô tả Trái Đất', meaningVi: 'địa lý học', exampleEn: 'Vietnam’s geography spans mountains, deltas, and coastlines.', exampleVi: 'Địa lý Việt Nam trải dài từ núi non, đồng bằng đến bờ biển.' },
  { id: 'ec-33', prefixId: 'bio-', rootId: 'logy', suffixId: '-ist', word: 'biologist', ipa: '/baɪˈɑː.lə.dʒɪst/', cefrLevel: 'B1', formulaVi: 'bio- [sự sống] + logy [khoa học] + -ist [người] = nhà sinh vật học', meaningVi: 'nhà sinh học', exampleEn: 'Marine biologists study coral reefs across the Pacific.', exampleVi: 'Các nhà sinh học biển nghiên cứu rạn san hô khắp Thái Bình Dương.' },
  { id: 'ec-34', prefixId: 'geo-', rootId: 'logy', suffixId: '-ist', word: 'geologist', ipa: '/dʒiˈɑː.lə.dʒɪst/', cefrLevel: 'B2', formulaVi: 'geo- [trái đất] + logy [khoa học] + -ist [người] = nhà địa chất học', meaningVi: 'nhà địa chất học', exampleEn: 'The geologist dated the volcanic rock layers.', exampleVi: 'Nhà địa chất học xác định niên đại các lớp đá núi lửa.' },
  { id: 'ec-35', prefixId: 'bio-', rootId: 'logy', suffixId: '-ology', word: 'biology', ipa: '/baɪˈɑː.lə.dʒi/', cefrLevel: 'A2', formulaVi: 'bio- [sự sống] + -ology [ngành học] = khoa học nghiên cứu sự sống', meaningVi: 'sinh học', exampleEn: 'Biology explains how ecosystems sustain themselves.', exampleVi: 'Sinh học giải thích cách các hệ sinh thái tự duy trì.' },
  { id: 'ec-36', prefixId: 'geo-', rootId: 'logy', suffixId: '-ology', word: 'geology', ipa: '/dʒiˈɑː.lə.dʒi/', cefrLevel: 'B2', formulaVi: 'geo- [trái đất] + -ology [ngành học] = khoa học nghiên cứu cấu tạo Trái Đất', meaningVi: 'địa chất học', exampleEn: 'She majored in geology to explore tectonic plates.', exampleVi: 'Cô ấy theo chuyên ngành địa chất học để nghiên cứu mảng kiến tạo.' },
  { id: 'ec-37', prefixId: null, rootId: 'chron', suffixId: '-ology', word: 'chronology', ipa: '/krəˈnɑː.lə.dʒi/', cefrLevel: 'C1', formulaVi: 'chron [thời gian] + -ology [ngành sắp xếp/học] = trình tự niên đại thời gian', meaningVi: 'niên biểu / trình tự thời gian', exampleEn: 'The detective mapped out the exact chronology of events.', exampleVi: 'Thám tử vạch ra trình tự thời gian chính xác của các sự kiện.' },
  { id: 'ec-38', prefixId: 'tele-', rootId: 'path', suffixId: null, word: 'telepathy', ipa: '/təˈlep.ə.θi/', cefrLevel: 'C1', formulaVi: 'tele- [xa] + path [cảm nhận] = cảm nhận suy nghĩ từ xa', meaningVi: 'thần giao cách cảm', exampleEn: 'Twins sometimes joke that they communicate via telepathy.', exampleVi: 'Các cặp song sinh đôi khi đùa rằng họ giao tiếp bằng thần giao cách cảm.' },
  { id: 'ec-39', prefixId: 'anti-', rootId: 'path', suffixId: null, word: 'antipathy', ipa: '/ænˈtɪp.ə.θi/', cefrLevel: 'C2', formulaVi: 'anti- [chống lại] + path [cảm xúc] = cảm xúc phản kháng sâu sắc', meaningVi: 'ác cảm sâu sắc', exampleEn: 'There was longstanding antipathy between the rival factions.', exampleVi: 'Tồn tại ác cảm kéo dài giữa hai phe đối địch.' },
  { id: 'ec-40', prefixId: 'trans-', rootId: 'mit', suffixId: '-tion', word: 'transmission', ipa: '/trænzˈmɪʃ.ən/', cefrLevel: 'B2', formulaVi: 'trans- [xuyên qua] + miss [gửi] + -ion = sự truyền tải tín hiệu', meaningVi: 'sự truyền phát / hộp số', exampleEn: 'WebRTC enables direct peer-to-peer data transmission.', exampleVi: 'WebRTC cho phép truyền dữ liệu trực tiếp ngang hàng.' },
  { id: 'ec-41', prefixId: 'sub-', rootId: 'mit', suffixId: '-tion', word: 'submission', ipa: '/səbˈmɪʃ.ən/', cefrLevel: 'B2', formulaVi: 'sub- [dưới] + miss [gửi] + -ion = gửi lên để cấp trên xét duyệt', meaningVi: 'bài nộp / sự đệ trình', exampleEn: 'Final essay submission closes at midnight on Sunday.', exampleVi: 'Hạn nộp bài luận cuối cùng đóng vào nửa đêm Chủ nhật.' },
  { id: 'ec-42', prefixId: 're-', rootId: 'ject', suffixId: '-tion', word: 'rejection', ipa: '/rɪˈdʒek.ʃən/', cefrLevel: 'B2', formulaVi: 're- [ngược lại] + ject [ném] + -ion = ném trả lại / khước từ', meaningVi: 'sự từ chối, bác bỏ', exampleEn: 'Every successful writer has faced early rejection.', exampleVi: 'Mọi nhà văn thành công đều từng đối mặt với sự từ chối ban đầu.' },
  { id: 'ec-43', prefixId: 'inter-', rootId: 'ject', suffixId: '-tion', word: 'interjection', ipa: '/ˌɪn.tərˈdʒek.ʃən/', cefrLevel: 'B2', formulaVi: 'inter- [xen vào giữa] + ject [ném] + -ion = từ cảm thán ném xen vào câu', meaningVi: 'thán từ (Oops!, Wow!, Phew!)', exampleEn: '"Phew!" is a classic interjection expressing relief.', exampleVi: '"Phew!" là một thán từ kinh điển biểu lộ sự nhẹ nhõm.' },
  { id: 'ec-44', prefixId: 'mono-', rootId: 'logy', suffixId: null, word: 'monologue', ipa: '/ˈmɑː.nə.lɔːɡ/', cefrLevel: 'C1', formulaVi: 'mono- [một] + log [lời nói] = bài nói một mình trên sân khấu', meaningVi: 'độc thoại', exampleEn: 'The actor delivered a powerful three-minute monologue.', exampleVi: 'Diễn viên đã thể hiện một đoạn độc thoại 3 phút đầy nội lực.' },
  { id: 'ec-45', prefixId: 'multi-', rootId: 'graph', suffixId: null, word: 'multigraph', ipa: '/ˈmʌl.tɪ.ɡræf/', cefrLevel: 'C2', formulaVi: 'multi- [nhiều] + graph [đồ thị] = đa đồ thị nhiều cạnh nối', meaningVi: 'đa đồ thị (toán/tin học)', exampleEn: 'A multigraph allows parallel edges between two nodes.', exampleVi: 'Đa đồ thị cho phép nhiều cạnh song song giữa hai nút.' },
  { id: 'ec-46', prefixId: 'macro-', rootId: 'scope', suffixId: null, word: 'macroscopic', ipa: '/ˌmæk.rəˈskɑː.pɪk/', cefrLevel: 'C1', formulaVi: 'macro- [lớn] + scope [nhìn thấy] = đủ lớn để thấy bằng mắt thường', meaningVi: 'thuộc tầm vĩ mô / thấy bằng mắt thường', exampleEn: 'We analyzed the alloy at both microscopic and macroscopic scales.', exampleVi: 'Chúng tôi phân tích hợp kim ở cả cấp độ vi mô lẫn vĩ mô.' },
];

// =========================================================================
// 3. MINI-GAME "ĐOÁN NGHĨA TỪ CHƯA TỪNG THẤY" (12 câu C1–C2)
// =========================================================================
export const UNSEEN_WORD_QUIZ: UnseenWordQuizItem[] = [
  {
    id: 'uw-01',
    word: 'benevolent',
    ipa: '/bəˈnev.ə.lənt/',
    morphemeHints: [{ part: 'bene-', meaningVi: 'tốt lành' }, { part: 'vol', meaningVi: 'ý muốn' }],
    options: ['Nhân hậu, hay làm việc thiện', 'Ích kỷ, chỉ nghĩ cho mình', 'Sợ độ cao', 'Chạy nhanh như gió'],
    correctIndex: 0,
    explanationVi: 'bene- (tốt lành) + vol (ý muốn) → người có lòng tốt, nhân từ.',
  },
  {
    id: 'uw-02',
    word: 'chronology',
    ipa: '/krəˈnɑː.lə.dʒi/',
    morphemeHints: [{ part: 'chron', meaningVi: 'thời gian' }, { part: '-ology', meaningVi: 'hệ thống / môn học' }],
    options: ['Khoa học về màu sắc', 'Trình tự niên đại theo dòng thời gian', 'Thuật thôi miên', 'Bản đồ địa hình'],
    correctIndex: 1,
    explanationVi: 'chron (thời gian) + -ology → trình tự sự kiện theo thời gian.',
  },
  {
    id: 'uw-03',
    word: 'subterranean',
    ipa: '/ˌsʌb.təˈreɪ.ni.ən/',
    morphemeHints: [{ part: 'sub-', meaningVi: 'bên dưới' }, { part: 'terra', meaningVi: 'mặt đất' }],
    options: ['Bay lơ lửng trên tầng bình lưu', 'Nằm ở sâu dưới lòng đất', 'Sống ngoài đại dương', 'Rất dễ vỡ'],
    correctIndex: 1,
    explanationVi: 'sub- (dưới) + terra (đất) → dưới lòng đất (vd: hang động, sông ngầm).',
  },
  {
    id: 'uw-04',
    word: 'malpractice',
    ipa: '/ˌmælˈpræk.tɪs/',
    morphemeHints: [{ part: 'mal-', meaningVi: 'xấu / sai trái' }, { part: 'practice', meaningVi: 'hành nghề' }],
    options: ['Kỹ năng chuyên môn xuất sắc', 'Hành nghề cẩu thả, sai phạm chuyên môn', 'Luyện tập thể thao mỗi sáng', 'Thói quen đọc sách'],
    correctIndex: 1,
    explanationVi: 'mal- (sai trái) + practice (hành nghề) → sai phạm tắc trách trong nghề nghiệp (nhất là y tế/luật).',
  },
  {
    id: 'uw-05',
    word: 'circumspect',
    ipa: '/ˈsɜːr.kəm.spekt/',
    morphemeHints: [{ part: 'circum-', meaningVi: 'xung quanh' }, { part: 'spect', meaningVi: 'nhìn quan sát' }],
    options: ['Bốc đồng không suy nghĩ', 'Thận trọng, nhìn ngó kỹ xung quanh trước khi hành động', 'Nói chuyện rất ồn ào', 'Yêu thích rạp xiếc'],
    correctIndex: 1,
    explanationVi: 'circum- (vòng quanh) + spect (nhìn) → quan sát kỹ mọi phía, rất thận trọng.',
  },
  {
    id: 'uw-06',
    word: 'telepathy',
    ipa: '/təˈlep.ə.θi/',
    morphemeHints: [{ part: 'tele-', meaningVi: 'từ xa' }, { part: 'path', meaningVi: 'cảm nhận' }],
    options: ['Thần giao cách cảm (đọc suy nghĩ từ xa)', 'Đường dây điện cao thế', 'Chứng sợ đi máy bay', 'Bản tin truyền hình'],
    correctIndex: 0,
    explanationVi: 'tele- (xa) + path (cảm nhận) → truyền cảm nhận/suy nghĩ từ xa.',
  },
  {
    id: 'uw-07',
    word: 'audible',
    ipa: '/ˈɔː.də.bəl/',
    morphemeHints: [{ part: 'aud', meaningVi: 'nghe' }, { part: '-ible', meaningVi: 'có thể' }],
    options: ['Có thể nhìn xuyên tường', 'Có thể nghe thấy được bằng tai', 'Rất dễ ăn', 'Không thể sửa chữa'],
    correctIndex: 1,
    explanationVi: 'aud (nghe) + -ible (có thể) → âm thanh đủ lớn để nghe thấy.',
  },
  {
    id: 'uw-08',
    word: 'rupture',
    ipa: '/ˈrʌp.tʃər/',
    morphemeHints: [{ part: 'rupt', meaningVi: 'phá vỡ / đứt gãy' }],
    options: ['Sự gắn kết bền chặt', 'Sự vỡ tung, rạn nứt hoặc đổ vỡ mối quan hệ', 'Sự hồi phục nhanh chóng', 'Chiếc áo khoác mùa đông'],
    correctIndex: 1,
    explanationVi: 'Gốc Latin "rupt" (bẻ gãy, giống interrupt, bankrupt) → sự nứt vỡ đột ngột.',
  },
  {
    id: 'uw-09',
    word: 'contradict',
    ipa: '/ˌkɑːn.trəˈdɪkt/',
    morphemeHints: [{ part: 'contra-', meaningVi: 'ngược lại' }, { part: 'dict', meaningVi: 'nói' }],
    options: ['Đồng tình hoàn toàn', 'Nói trái ngược lại, mâu thuẫn với điều trước đó', 'Viết lại cho dài hơn', 'Dịch sang ngôn ngữ khác'],
    correctIndex: 1,
    explanationVi: 'contra- (trái ngược) + dict (nói) → nói ngược lại, phản bác / mâu thuẫn.',
  },
  {
    id: 'uw-10',
    word: 'inscribed',
    ipa: '/ɪnˈskraɪbd/',
    morphemeHints: [{ part: 'in-', meaningVi: 'vào trong' }, { part: 'scrib', meaningVi: 'viết / khắc' }],
    options: ['Bị xóa sạch không dấu vết', 'Được khắc chữ sâu lên đá, kim loại hoặc trang sách', 'Được sơn phủ nhiều màu', 'Bị rơi vỡ'],
    correctIndex: 1,
    explanationVi: 'in- (vào bên trong) + scrib (viết) → khắc ghi lên bề mặt cứng.',
  },
  {
    id: 'uw-11',
    word: 'spectacle',
    ipa: '/ˈspek.tə.kəl/',
    morphemeHints: [{ part: 'spect', meaningVi: 'nhìn / ngắm' }],
    options: ['Một màn trình diễn / cảnh tượng ngoạn mục thu hút ánh nhìn', 'Một bài hát không lời', 'Cơn bão cát sa mạc', 'Món tráng miệng lạnh'],
    correctIndex: 0,
    explanationVi: 'Gốc "spect" (nhìn) → cảnh tượng tráng lệ khiến mọi người phải dõi mắt ngắm nhìn.',
  },
  {
    id: 'uw-12',
    word: 'antipathy',
    ipa: '/ænˈtɪp.ə.θi/',
    morphemeHints: [{ part: 'anti-', meaningVi: 'chống lại' }, { part: 'path', meaningVi: 'cảm xúc' }],
    options: ['Tình cảm gắn bó thân thiết', 'Ác cảm sâu sắc, sự ghét bỏ bản năng', 'Lòng biết ơn vô hạn', 'Sự ngạc nhiên thích thú'],
    correctIndex: 1,
    explanationVi: 'anti- (đối nghịch) + path (cảm xúc) → cảm giác phản cảm, ác cảm mạnh.',
  },
];

// =========================================================================
// 4. 12 CÂU CHUYỆN LỊCH SỬ TỪ THÚ VỊ
// =========================================================================
export const WORD_HISTORY_STORIES: WordHistoryStory[] = [
  {
    id: 'wh-salary',
    word: 'Salary',
    ipa: '/ˈsæl.ər.i/',
    emoji: '🧂',
    eraTag: 'La Mã Cổ Đại',
    originAnchorVi: 'salarium = tiền mua muối',
    storyVi: 'Thời La Mã, muối quý như vàng vì giúp bảo quản thực phẩm. Binh lính La Mã nhận khoản phụ cấp "salarium" để mua muối — từ đó sinh ra chữ "salary" và cả thành ngữ "worth one’s salt" (xứng đáng đồng tiền bát gạo)!',
    modernMeaningVi: 'Tiền lương hàng tháng',
  },
  {
    id: 'wh-muscle',
    word: 'Muscle',
    ipa: '/ˈmʌs.əl/',
    emoji: '🐭',
    eraTag: 'Latin Cổ',
    originAnchorVi: 'musculus = chú chuột nhỏ',
    storyVi: 'Người La Mã nhìn bắp tay cuộn lên di chuyển dưới làn da khi gồng tay trông y hệt một chú chuột nhỏ ("mus" = chuột, "-culus" = nhỏ bé) đang chạy dưới tấm thảm!',
    modernMeaningVi: 'Cơ bắp',
  },
  {
    id: 'wh-alphabet',
    word: 'Alphabet',
    ipa: '/ˈæl.fə.bet/',
    emoji: '🔤',
    eraTag: 'Hy Lạp Cổ Đại',
    originAnchorVi: 'Alpha (α) + Beta (β)',
    storyVi: 'Chỉ đơn giản ghép đúng tên 2 chữ cái đầu tiên của bảng chữ cái Hy Lạp (Alpha & Beta), y như cách tiếng Việt đôi khi nói "học chữ A-B-C" vậy!',
    modernMeaningVi: 'Bảng chữ cái',
  },
  {
    id: 'wh-companion',
    word: 'Companion',
    ipa: '/kəmˈpæn.jən/',
    emoji: '🥖',
    eraTag: 'Latin Trung Cổ',
    originAnchorVi: 'com- (cùng) + panis (bánh mì)',
    storyVi: 'Nghĩa gốc cực kỳ ấm áp: "người cùng bẻ chung ổ bánh mì với bạn". Chữ "company" (công ty / bầu bạn) cũng sinh ra từ cùng một gốc chia sẻ bánh mì này!',
    modernMeaningVi: 'Bạn đồng hành',
  },
  {
    id: 'wh-disaster',
    word: 'Disaster',
    ipa: '/dɪˈzæs.tər/',
    emoji: '☄️',
    eraTag: 'Ý Phục Hưng',
    originAnchorVi: 'dis- (xấu/trái) + astro (ngôi sao)',
    storyVi: 'Người xưa tin vận mệnh do các vì sao định đoạt. Một chuyện kinh khủng xảy ra được gọi là "dis-astro" — bị "sao xấu" chiếu mạng!',
    modernMeaningVi: 'Thảm họa',
  },
  {
    id: 'wh-quarantine',
    word: 'Quarantine',
    ipa: '/ˈkwɔːr.ən.tiːn/',
    emoji: '⛵',
    eraTag: 'Venice Thế Kỷ 14',
    originAnchorVi: 'quaranta giorni = 40 ngày',
    storyVi: 'Thời đại dịch Cái Chết Đen ở Venice (Ý), mọi con tàu cập cảng buộc phải thả neo ngoài khơi đúng 40 ngày ("quaranta") để chắc chắn không mang mầm bệnh vào thành phố.',
    modernMeaningVi: 'Cách ly kiểm dịch',
  },
  {
    id: 'wh-clue',
    word: 'Clue',
    ipa: '/kluː/',
    emoji: '🧶',
    eraTag: 'Thần Thoại Hy Lạp',
    originAnchorVi: 'clew = cuộn sợi chỉ',
    storyVi: 'Chữ cổ "clew" là cuộn len! Trong thần thoại, công chúa Ariadne tặng Theseus một cuộn chỉ để rải đường thoát khỏi mê cung Minotaur — từ đó "clue" trở thành "manh mối lần ra lối thoát"!',
    modernMeaningVi: 'Manh mối, đầu mối',
  },
  {
    id: 'wh-sandwich',
    word: 'Sandwich',
    ipa: '/ˈsænd.wɪtʃ/',
    emoji: '🥪',
    eraTag: 'Anh Thế Kỷ 18',
    originAnchorVi: 'Bá tước thứ 4 xứ Sandwich',
    storyVi: 'Bá tước John Montagu (xứ Sandwich) mê chơi bài đến mức không muốn rời bàn đi ăn; ông bảo đầu bếp kẹp thịt vào giữa 2 lát bánh mì để ăn 1 tay mà không bẩn lá bài!',
    modernMeaningVi: 'Bánh mì kẹp',
  },
  {
    id: 'wh-robot',
    word: 'Robot',
    ipa: '/ˈroʊ.bɑːt/',
    emoji: '🤖',
    eraTag: 'Séc Năm 1920',
    originAnchorVi: 'robota = lao động cưỡng bức',
    storyVi: 'Không phải kỹ sư mà chính nhà văn Séc Karel Čapek (và anh trai Josef) đã sáng tạo ra từ "robot" cho vở kịch R.U.R. năm 1920 từ chữ Slav "robota" (lao dịch).',
    modernMeaningVi: 'Người máy',
  },
  {
    id: 'wh-deadline',
    word: 'Deadline',
    ipa: '/ˈded.laɪn/',
    emoji: '⏰',
    eraTag: 'Mỹ Thế Kỷ 19',
    originAnchorVi: 'lằn ranh tử thần',
    storyVi: 'Ban đầu là đường ranh quanh trại giam thời Nội chiến Mỹ (vượt qua lằn ranh là mất mạng). Sau đó nghề báo in mượn lại để chỉ giờ chốt bài tuyệt đối trước khi máy in chạy!',
    modernMeaningVi: 'Hạn chót',
  },
  {
    id: 'wh-sincere',
    word: 'Sincere',
    ipa: '/sɪnˈsɪr/',
    emoji: '🏺',
    eraTag: 'Latin Cổ',
    originAnchorVi: 'sincerus = thuần khiết / không pha sáp',
    storyVi: 'Theo giai thoại nổi tiếng thời La Mã, thợ tạc tượng gian dối hay lấy sáp ong ("cera") trét che vết nứt đá cẩm thạch; tượng thật hoàn hảo được ghi "sine cera" (không có sáp) — chân thật 100%!',
    modernMeaningVi: 'Chân thành',
  },
  {
    id: 'wh-avocado',
    word: 'Avocado',
    ipa: '/ˌæv.əˈkɑː.doʊ/',
    emoji: '🥑',
    eraTag: 'Aztec & Tây Ban Nha',
    originAnchorVi: 'ahuacatl (tiếng Nahuatl)',
    storyVi: 'Người Tây Ban Nha nghe chữ Aztec "ahuacatl" hơi giống chữ "abogado" (luật sư) trong tiếng mình, đọc trại thành "aguacate", rồi qua tiếng Anh biến hóa thành "avocado"!',
    modernMeaningVi: 'Quả bơ',
  },
];
