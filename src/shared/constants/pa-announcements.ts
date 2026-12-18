export type PaVenueType = 'airport' | 'train';
export type PaDialect = 'en-GB' | 'en-US';
export type PaStatusCode =
  | 'ON TIME'
  | 'BOARDING'
  | 'FINAL CALL'
  | 'GATE CHANGE'
  | 'PLATFORM CHANGE'
  | 'DELAYED'
  | 'CANCELLED'
  | 'BUS REPLACEMENT'
  | 'SECURITY ALERT';

export interface DepartureBoardRow {
  code: string;
  destination: string;
  scheduledTime: string;
  gateOrPlatform: string;
  status: PaStatusCode;
}

export interface PaAnnouncementScenario {
  id: string;
  venue: PaVenueType;
  dialect: PaDialect;
  terminalName: string;
  topicLabelVi: string;
  difficulty: 'calm' | 'busy' | 'rush';
  boardRows: DepartureBoardRow[];
  announcementText: string;
  keywords: string[];
  translationVi: string;
  target: {
    affectedCode: string;
    newStatus: PaStatusCode;
    newDetail: string;
  };
  statusChoices: PaStatusCode[];
  detailChoices: string[];
}

export const PA_ANNOUNCEMENTS: PaAnnouncementScenario[] = [
  // === 11 BRITISH ENGLISH (en-GB) ===
  {
    id: 'pa-01',
    venue: 'airport',
    dialect: 'en-GB',
    terminalName: 'London Heathrow · Terminal 5',
    topicLabelVi: 'Đổi cổng bay (Gate Change)',
    difficulty: 'calm',
    boardRows: [
      { code: 'BA 284', destination: 'EDINBURGH', scheduledTime: '14:20', gateOrPlatform: 'A12', status: 'ON TIME' },
      { code: 'BA 418', destination: 'DUBLIN', scheduledTime: '14:35', gateOrPlatform: 'B04', status: 'BOARDING' },
      { code: 'VS 109', destination: 'MANCHESTER', scheduledTime: '14:50', gateOrPlatform: 'A07', status: 'ON TIME' },
    ],
    announcementText:
      'May I have your attention please. Passengers travelling on British Airways flight BA 284 to Edinburgh, please note a gate change. Your flight will now depart from Gate C24 instead of Gate A12. Thank you.',
    keywords: ['BA 284', 'Edinburgh', 'gate change', 'Gate C24'],
    translationVi:
      'Xin quý hành khách chú ý. Hành khách trên chuyến bay BA 284 đi Edinburgh xin lưu ý đổi cổng: chuyến bay sẽ khởi hành tại Cổng C24 thay vì A12.',
    target: { affectedCode: 'BA 284', newStatus: 'GATE CHANGE', newDetail: 'Gate C24' },
    statusChoices: ['GATE CHANGE', 'DELAYED', 'CANCELLED', 'FINAL CALL'],
    detailChoices: ['Gate C24', 'Gate B14', 'Gate A24', 'Gate C12'],
  },
  {
    id: 'pa-02',
    venue: 'train',
    dialect: 'en-GB',
    terminalName: 'London King’s Cross Station',
    topicLabelVi: 'Đổi sân ga (Platform Change)',
    difficulty: 'calm',
    boardRows: [
      { code: 'LNER 14', destination: 'YORK', scheduledTime: '09:30', gateOrPlatform: 'Plat 4', status: 'ON TIME' },
      { code: 'GNR 08', destination: 'CAMBRIDGE', scheduledTime: '09:42', gateOrPlatform: 'Plat 9', status: 'ON TIME' },
      { code: 'LNER 22', destination: 'NEWCASTLE', scheduledTime: '10:00', gateOrPlatform: 'Plat 2', status: 'ON TIME' },
    ],
    announcementText:
      'Platform alteration. The 09:30 LNER service, train LNER 14 to York, will now depart from Platform 7 instead of Platform 4. Please proceed via the footbridge to Platform 7.',
    keywords: ['Platform alteration', 'LNER 14', 'York', 'Platform 7'],
    translationVi:
      'Thông báo đổi sân ga. Chuyến tàu 09:30 LNER 14 đi York sẽ khởi hành tại Sân ga số 7 thay vì số 4.',
    target: { affectedCode: 'LNER 14', newStatus: 'PLATFORM CHANGE', newDetail: 'Plat 7' },
    statusChoices: ['PLATFORM CHANGE', 'DELAYED', 'CANCELLED', 'BUS REPLACEMENT'],
    detailChoices: ['Plat 7', 'Plat 11', 'Plat 5', 'Plat 3'],
  },
  {
    id: 'pa-03',
    venue: 'airport',
    dialect: 'en-GB',
    terminalName: 'London Gatwick · North Terminal',
    topicLabelVi: 'Gọi lên máy bay cuối (Final Call)',
    difficulty: 'busy',
    boardRows: [
      { code: 'EZ 842', destination: 'AMSTERDAM', scheduledTime: '16:10', gateOrPlatform: 'G18', status: 'BOARDING' },
      { code: 'BA 705', destination: 'GENEVA', scheduledTime: '16:25', gateOrPlatform: 'G09', status: 'ON TIME' },
      { code: 'EZ 311', destination: 'NICE', scheduledTime: '16:40', gateOrPlatform: 'G22', status: 'ON TIME' },
    ],
    announcementText:
      'This is the final boarding call for EasyJet flight EZ 842 to Amsterdam. All remaining passengers must proceed immediately to Gate G18, as the boarding doors are closing in five minutes.',
    keywords: ['final boarding call', 'EZ 842', 'Amsterdam', 'Gate G18', 'closing'],
    translationVi:
      'Thông báo gọi lên máy bay lần cuối cho chuyến EZ 842 đi Amsterdam tại Cổng G18; cửa khởi hành sẽ đóng sau 5 phút nữa.',
    target: { affectedCode: 'EZ 842', newStatus: 'FINAL CALL', newDetail: 'Gate G18' },
    statusChoices: ['FINAL CALL', 'GATE CHANGE', 'DELAYED', 'CANCELLED'],
    detailChoices: ['Gate G18', 'Gate G09', 'Gate G28', 'Gate G15'],
  },
  {
    id: 'pa-04',
    venue: 'train',
    dialect: 'en-GB',
    terminalName: 'London Paddington Station',
    topicLabelVi: 'Tàu trễ do lỗi tín hiệu (Delayed)',
    difficulty: 'busy',
    boardRows: [
      { code: 'GWR 51', destination: 'OXFORD', scheduledTime: '11:15', gateOrPlatform: 'Plat 6', status: 'ON TIME' },
      { code: 'GWR 63', destination: 'BRISTOL', scheduledTime: '11:30', gateOrPlatform: 'Plat 3', status: 'ON TIME' },
      { code: 'HEX 09', destination: 'HEATHROW', scheduledTime: '11:40', gateOrPlatform: 'Plat 7', status: 'ON TIME' },
    ],
    announcementText:
      'We are sorry to announce that the 11:30 Great Western Railway service, GWR 63 to Bristol, is delayed by approximately twenty-five minutes due to a signalling fault. New estimated departure is 11:55.',
    keywords: ['GWR 63', 'Bristol', 'delayed', 'twenty-five minutes', '11:55'],
    translationVi:
      'Rất tiếc thông báo chuyến tàu GWR 63 đi Bristol bị trễ khoảng 25 phút do lỗi tín hiệu; giờ khởi hành dự kiến mới là 11:55.',
    target: { affectedCode: 'GWR 63', newStatus: 'DELAYED', newDetail: '11:55 (+25m)' },
    statusChoices: ['DELAYED', 'CANCELLED', 'PLATFORM CHANGE', 'BUS REPLACEMENT'],
    detailChoices: ['11:55 (+25m)', '11:45 (+15m)', '12:05 (+35m)', 'Plat 9'],
  },
  {
    id: 'pa-05',
    venue: 'train',
    dialect: 'en-GB',
    terminalName: 'Manchester Piccadilly',
    topicLabelVi: 'Bảo trì đường ray · Xe buýt thay thế',
    difficulty: 'rush',
    boardRows: [
      { code: 'NT 204', destination: 'LEEDS', scheduledTime: '13:05', gateOrPlatform: 'Plat 13', status: 'ON TIME' },
      { code: 'AV 118', destination: 'LONDON', scheduledTime: '13:20', gateOrPlatform: 'Plat 5', status: 'ON TIME' },
      { code: 'TP 309', destination: 'LIVERPOOL', scheduledTime: '13:35', gateOrPlatform: 'Plat 14', status: 'ON TIME' },
    ],
    announcementText:
      'Attention passengers for Liverpool. Due to urgent track maintenance, train TP 309 to Liverpool will be replaced by a rail replacement bus departing from Bay B outside the main entrance.',
    keywords: ['track maintenance', 'TP 309', 'rail replacement bus', 'Bay B'],
    translationVi:
      'Do bảo trì đường ray khẩn cấp, chuyến tàu TP 309 đi Liverpool sẽ được thay thế bằng xe buýt trung chuyển khởi hành tại Bến B ngoài cổng chính.',
    target: { affectedCode: 'TP 309', newStatus: 'BUS REPLACEMENT', newDetail: 'Bus Bay B' },
    statusChoices: ['BUS REPLACEMENT', 'DELAYED', 'PLATFORM CHANGE', 'FINAL CALL'],
    detailChoices: ['Bus Bay B', 'Bus Bay D', 'Plat 14', 'Bus Bay A'],
  },
  {
    id: 'pa-06',
    venue: 'airport',
    dialect: 'en-GB',
    terminalName: 'Edinburgh Airport',
    topicLabelVi: 'Hủy chuyến do sương mù (Cancelled)',
    difficulty: 'busy',
    boardRows: [
      { code: 'KL 128', destination: 'PARIS', scheduledTime: '07:45', gateOrPlatform: 'G04', status: 'ON TIME' },
      { code: 'BA 143', destination: 'LONDON', scheduledTime: '08:00', gateOrPlatform: 'G11', status: 'ON TIME' },
      { code: 'EI 352', destination: 'BELFAST', scheduledTime: '08:15', gateOrPlatform: 'G02', status: 'ON TIME' },
    ],
    announcementText:
      'We regret to inform passengers that flight EI 352 to Belfast has been cancelled due to severe fog. Please visit Desk 12 in the check-in hall for free rebooking.',
    keywords: ['EI 352', 'Belfast', 'cancelled', 'severe fog', 'Desk 12'],
    translationVi:
      'Chúng tôi rất tiếc thông báo chuyến bay EI 352 đi Belfast đã bị hủy do sương mù dày đặc. Vui lòng tới Quầy 12 để đổi vé miễn phí.',
    target: { affectedCode: 'EI 352', newStatus: 'CANCELLED', newDetail: 'Rebook Desk 12' },
    statusChoices: ['CANCELLED', 'DELAYED', 'GATE CHANGE', 'FINAL CALL'],
    detailChoices: ['Rebook Desk 12', 'Rebook Desk 4', 'Gate G02', '09:15 (+60m)'],
  },
  {
    id: 'pa-07',
    venue: 'airport',
    dialect: 'en-GB',
    terminalName: 'London Heathrow · Terminal 3',
    topicLabelVi: 'Nhắc an ninh hành lý vô chủ',
    difficulty: 'calm',
    boardRows: [
      { code: 'QF 002', destination: 'SYDNEY', scheduledTime: '21:15', gateOrPlatform: 'G32', status: 'BOARDING' },
      { code: 'SQ 319', destination: 'SINGAPORE', scheduledTime: '21:40', gateOrPlatform: 'G19', status: 'ON TIME' },
      { code: 'SEC-01', destination: 'CONCOURSE ALL', scheduledTime: 'LIVE', gateOrPlatform: 'ZONE B', status: 'ON TIME' },
    ],
    announcementText:
      'Security announcement for Concourse All, code SEC-01. Please keep your luggage with you at all times. Any unattended bags found near Zone B security check may be removed and destroyed.',
    keywords: ['Security announcement', 'SEC-01', 'unattended bags', 'Zone B'],
    translationVi:
      'Thông báo an ninh khu sảnh SEC-01: Vui lòng luôn giữ hành lý bên mình; hành lý không người trông coi tại Khu B có thể bị thu giữ và tiêu hủy.',
    target: { affectedCode: 'SEC-01', newStatus: 'SECURITY ALERT', newDetail: 'Unattended Bag · Zone B' },
    statusChoices: ['SECURITY ALERT', 'DELAYED', 'GATE CHANGE', 'CANCELLED'],
    detailChoices: ['Unattended Bag · Zone B', 'Gate G32', 'Carousel 4', 'Bus Bay B'],
  },
  {
    id: 'pa-08',
    venue: 'airport',
    dialect: 'en-GB',
    terminalName: 'London Stansted · Baggage Hall',
    topicLabelVi: 'Đổi băng chuyền nhận hành lý',
    difficulty: 'busy',
    boardRows: [
      { code: 'FR 402', destination: 'FROM ROME', scheduledTime: '18:05', gateOrPlatform: 'Belt 2', status: 'ON TIME' },
      { code: 'FR 519', destination: 'FROM MADRID', scheduledTime: '18:15', gateOrPlatform: 'Belt 5', status: 'ON TIME' },
      { code: 'FR 771', destination: 'FROM MILAN', scheduledTime: '18:25', gateOrPlatform: 'Belt 1', status: 'ON TIME' },
    ],
    announcementText:
      'Welcome to London Stansted. Baggage for Ryanair flight FR 519 arriving from Madrid will now be delivered on Carousel 8 instead of Belt 5. Thank you for your patience.',
    keywords: ['Baggage', 'FR 519', 'Madrid', 'Carousel 8'],
    translationVi:
      'Hành lý của chuyến bay FR 519 từ Madrid sẽ được trả tại Băng chuyền số 8 thay vì số 5.',
    target: { affectedCode: 'FR 519', newStatus: 'GATE CHANGE', newDetail: 'Carousel 8' },
    statusChoices: ['GATE CHANGE', 'DELAYED', 'CANCELLED', 'SECURITY ALERT'],
    detailChoices: ['Carousel 8', 'Carousel 3', 'Belt 5', 'Desk 12'],
  },
  {
    id: 'pa-09',
    venue: 'train',
    dialect: 'en-GB',
    terminalName: 'London Waterloo Station',
    topicLabelVi: 'Đổi sân ga phút chót giờ cao điểm',
    difficulty: 'rush',
    boardRows: [
      { code: 'SWR 19', destination: 'WINDSOR', scheduledTime: '17:45', gateOrPlatform: 'Plat 16', status: 'ON TIME' },
      { code: 'SWR 42', destination: 'PORTSMOUTH', scheduledTime: '17:52', gateOrPlatform: 'Plat 8', status: 'ON TIME' },
      { code: 'SWR 77', destination: 'EXETER', scheduledTime: '18:00', gateOrPlatform: 'Plat 11', status: 'ON TIME' },
    ],
    announcementText:
      'Last-minute platform change. Passengers for the 17:52 service SWR 42 to Portsmouth, please note your train will now leave from Platform 12 instead of Platform 8. Doors lock forty seconds prior to departure.',
    keywords: ['SWR 42', 'Portsmouth', 'Platform 12', 'forty seconds'],
    translationVi:
      'Đổi sân ga phút chót: Chuyến tàu SWR 42 đi Portsmouth lúc 17:52 sẽ rời từ Sân ga số 12 thay vì số 8; cửa khóa trước khi chạy 40 giây.',
    target: { affectedCode: 'SWR 42', newStatus: 'PLATFORM CHANGE', newDetail: 'Plat 12' },
    statusChoices: ['PLATFORM CHANGE', 'CANCELLED', 'DELAYED', 'FINAL CALL'],
    detailChoices: ['Plat 12', 'Plat 16', 'Plat 8', 'Plat 2'],
  },
  {
    id: 'pa-10',
    venue: 'airport',
    dialect: 'en-GB',
    terminalName: 'Birmingham Airport',
    topicLabelVi: 'Trễ chuyến do đổi tổ bay (Delayed)',
    difficulty: 'calm',
    boardRows: [
      { code: 'LH 955', destination: 'FRANKFURT', scheduledTime: '12:10', gateOrPlatform: 'G44', status: 'ON TIME' },
      { code: 'AF 106', destination: 'LYON', scheduledTime: '12:30', gateOrPlatform: 'G48', status: 'ON TIME' },
      { code: 'EK 040', destination: 'DUBAI', scheduledTime: '13:15', gateOrPlatform: 'G54', status: 'ON TIME' },
    ],
    announcementText:
      'Attention passengers waiting for Lufthansa flight LH 955 to Frankfurt. Due to a crew rotation, your flight is delayed by forty minutes and is now expected to depart at 12:50.',
    keywords: ['LH 955', 'Frankfurt', 'delayed', 'forty minutes', '12:50'],
    translationVi:
      'Chuyến bay LH 955 đi Frankfurt bị trễ 40 phút do điều phối tổ bay, dự kiến khởi hành lúc 12:50.',
    target: { affectedCode: 'LH 955', newStatus: 'DELAYED', newDetail: '12:50 (+40m)' },
    statusChoices: ['DELAYED', 'GATE CHANGE', 'CANCELLED', 'FINAL CALL'],
    detailChoices: ['12:50 (+40m)', '12:30 (+20m)', '13:10 (+60m)', 'Gate G48'],
  },
  {
    id: 'pa-11',
    venue: 'train',
    dialect: 'en-GB',
    terminalName: 'London St Pancras International',
    topicLabelVi: 'Gọi kiểm soát hộ chiếu Eurostar cuối',
    difficulty: 'rush',
    boardRows: [
      { code: 'ES 902', destination: 'PARIS NORD', scheduledTime: '15:31', gateOrPlatform: 'Gate 3', status: 'BOARDING' },
      { code: 'ES 914', destination: 'BRUSSELS', scheduledTime: '16:04', gateOrPlatform: 'Gate 1', status: 'ON TIME' },
      { code: 'ES 916', destination: 'AMSTERDAM', scheduledTime: '17:16', gateOrPlatform: 'Gate 2', status: 'ON TIME' },
    ],
    announcementText:
      'Final call for Eurostar train ES 902 to Paris Gare du Nord. Ticket gates and passport control close in three minutes. Proceed immediately to Eurostar Gate 3.',
    keywords: ['Final call', 'ES 902', 'Paris', 'Gate 3', 'three minutes'],
    translationVi:
      'Gọi lần cuối cho tàu Eurostar ES 902 đi Paris: cửa soát vé và hộ chiếu đóng sau 3 phút, vui lòng tới ngay Cổng 3.',
    target: { affectedCode: 'ES 902', newStatus: 'FINAL CALL', newDetail: 'Gate 3 (3m left)' },
    statusChoices: ['FINAL CALL', 'CANCELLED', 'DELAYED', 'PLATFORM CHANGE'],
    detailChoices: ['Gate 3 (3m left)', 'Gate 1', 'Gate 5', 'Bus Bay B'],
  },

  // === 11 AMERICAN ENGLISH (en-US) ===
  {
    id: 'pa-12',
    venue: 'airport',
    dialect: 'en-US',
    terminalName: 'New York JFK · Terminal 4',
    topicLabelVi: 'Đổi cổng bay (Gate Change)',
    difficulty: 'calm',
    boardRows: [
      { code: 'DL 402', destination: 'SEATTLE', scheduledTime: '10:15', gateOrPlatform: 'B22', status: 'ON TIME' },
      { code: 'DL 815', destination: 'LOS ANGELES', scheduledTime: '10:30', gateOrPlatform: 'B30', status: 'BOARDING' },
      { code: 'JB 611', destination: 'MIAMI', scheduledTime: '10:45', gateOrPlatform: 'A05', status: 'ON TIME' },
    ],
    announcementText:
      'Attention Delta passengers on flight DL 402 to Seattle. Your departure gate has been changed from Gate B22 to Gate B37. Again, DL 402 to Seattle will now board at Gate B37.',
    keywords: ['DL 402', 'Seattle', 'changed', 'Gate B37'],
    translationVi:
      'Thông báo hành khách chuyến Delta DL 402 đi Seattle: cổng khởi hành đã đổi từ B22 sang Cổng B37.',
    target: { affectedCode: 'DL 402', newStatus: 'GATE CHANGE', newDetail: 'Gate B37' },
    statusChoices: ['GATE CHANGE', 'DELAYED', 'CANCELLED', 'FINAL CALL'],
    detailChoices: ['Gate B37', 'Gate B27', 'Gate A37', 'Gate B17'],
  },
  {
    id: 'pa-13',
    venue: 'train',
    dialect: 'en-US',
    terminalName: 'New York Grand Central Terminal',
    topicLabelVi: 'Đổi đường ray Track Change (US)',
    difficulty: 'calm',
    boardRows: [
      { code: 'MN 712', destination: 'WHITE PLAINS', scheduledTime: '08:20', gateOrPlatform: 'Track 24', status: 'ON TIME' },
      { code: 'MN 804', destination: 'NEW HAVEN', scheduledTime: '08:32', gateOrPlatform: 'Track 19', status: 'ON TIME' },
      { code: 'MN 901', destination: 'STAMFORD', scheduledTime: '08:45', gateOrPlatform: 'Track 31', status: 'ON TIME' },
    ],
    announcementText:
      'Track change announcement. The 08:32 Metro-North express train MN 804 to New Haven is now boarding on Track 28 instead of Track 19. Please head to Track 28.',
    keywords: ['Track change', 'MN 804', 'New Haven', 'Track 28'],
    translationVi:
      'Đổi đường ray: Chuyến tàu nhanh MN 804 đi New Haven lúc 08:32 sẽ đón khách ở Đường ray 28 thay vì 19.',
    target: { affectedCode: 'MN 804', newStatus: 'PLATFORM CHANGE', newDetail: 'Track 28' },
    statusChoices: ['PLATFORM CHANGE', 'DELAYED', 'CANCELLED', 'BUS REPLACEMENT'],
    detailChoices: ['Track 28', 'Track 18', 'Track 38', 'Track 24'],
  },
  {
    id: 'pa-14',
    venue: 'airport',
    dialect: 'en-US',
    terminalName: 'Chicago O’Hare · Terminal 1',
    topicLabelVi: 'Trễ chuyến do giông bão (Weather Delay)',
    difficulty: 'busy',
    boardRows: [
      { code: 'UA 219', destination: 'DENVER', scheduledTime: '15:00', gateOrPlatform: 'C14', status: 'ON TIME' },
      { code: 'UA 608', destination: 'BOSTON', scheduledTime: '15:20', gateOrPlatform: 'C08', status: 'ON TIME' },
      { code: 'AA 334', destination: 'DALLAS', scheduledTime: '15:40', gateOrPlatform: 'K11', status: 'ON TIME' },
    ],
    announcementText:
      'Ladies and gentlemen, United flight UA 608 to Boston is experiencing a thirty-five minute weather delay due to thunderstorms on the East Coast. Our revised departure time is 15:55.',
    keywords: ['UA 608', 'Boston', 'thirty-five minute', 'weather delay', '15:55'],
    translationVi:
      'Chuyến bay United UA 608 đi Boston bị trễ 35 phút do bão giông vùng Bờ Đông; giờ khởi hành mới là 15:55.',
    target: { affectedCode: 'UA 608', newStatus: 'DELAYED', newDetail: '15:55 (+35m)' },
    statusChoices: ['DELAYED', 'CANCELLED', 'GATE CHANGE', 'FINAL CALL'],
    detailChoices: ['15:55 (+35m)', '15:45 (+25m)', '16:05 (+45m)', 'Gate C18'],
  },
  {
    id: 'pa-15',
    venue: 'airport',
    dialect: 'en-US',
    terminalName: 'San Francisco International (SFO)',
    topicLabelVi: 'Gọi hành khách cuối lên máy bay',
    difficulty: 'rush',
    boardRows: [
      { code: 'AS 504', destination: 'PORTLAND', scheduledTime: '19:10', gateOrPlatform: 'D06', status: 'BOARDING' },
      { code: 'UA 875', destination: 'TOKYO', scheduledTime: '19:35', gateOrPlatform: 'G03', status: 'ON TIME' },
      { code: 'DL 112', destination: 'ATLANTA', scheduledTime: '19:50', gateOrPlatform: 'C09', status: 'ON TIME' },
    ],
    announcementText:
      'Final boarding call for Alaska Airlines flight AS 504 to Portland at Gate D06. We are paging passengers Nguyen and Carter — please come to Gate D06 immediately or your seats will be released.',
    keywords: ['Final boarding call', 'AS 504', 'Portland', 'Gate D06'],
    translationVi:
      'Gọi lên máy bay lần cuối chuyến Alaska Airlines AS 504 đi Portland tại Cổng D06 — hành khách vui lòng tới ngay kẻo bị hủy chỗ.',
    target: { affectedCode: 'AS 504', newStatus: 'FINAL CALL', newDetail: 'Gate D06' },
    statusChoices: ['FINAL CALL', 'GATE CHANGE', 'DELAYED', 'CANCELLED'],
    detailChoices: ['Gate D06', 'Gate G03', 'Gate D16', 'Gate C09'],
  },
  {
    id: 'pa-16',
    venue: 'airport',
    dialect: 'en-US',
    terminalName: 'Atlanta Hartsfield-Jackson (ATL)',
    topicLabelVi: 'Hủy chuyến · Chuyển sang chuyến sáng mai',
    difficulty: 'busy',
    boardRows: [
      { code: 'DL 904', destination: 'ORLANDO', scheduledTime: '20:05', gateOrPlatform: 'T07', status: 'ON TIME' },
      { code: 'WN 412', destination: 'AUSTIN', scheduledTime: '20:25', gateOrPlatform: 'C15', status: 'ON TIME' },
      { code: 'AA 718', destination: 'CHARLOTTE', scheduledTime: '20:40', gateOrPlatform: 'T12', status: 'ON TIME' },
    ],
    announcementText:
      'Attention Southwest travelers on flight WN 412 to Austin. Due to a mechanical inspection, flight WN 412 has been cancelled. Please check the Southwest app or see Customer Service at Gate C15 for hotel vouchers.',
    keywords: ['WN 412', 'Austin', 'mechanical inspection', 'cancelled', 'Gate C15'],
    translationVi:
      'Chuyến bay Southwest WN 412 đi Austin đã bị hủy do kiểm tra kỹ thuật. Vui lòng xem ứng dụng hoặc gặp nhân viên tại Cổng C15 để nhận phiếu khách sạn.',
    target: { affectedCode: 'WN 412', newStatus: 'CANCELLED', newDetail: 'Vouchers · Gate C15' },
    statusChoices: ['CANCELLED', 'DELAYED', 'GATE CHANGE', 'BUS REPLACEMENT'],
    detailChoices: ['Vouchers · Gate C15', '21:15 (+50m)', 'Gate T07', 'Gate C05'],
  },
  {
    id: 'pa-17',
    venue: 'train',
    dialect: 'en-US',
    terminalName: 'Washington Union Station · Amtrak',
    topicLabelVi: 'Bảo trì đường ray · Xe buýt Amtrak thay thế',
    difficulty: 'busy',
    boardRows: [
      { code: 'AM 184', destination: 'PHILADELPHIA', scheduledTime: '13:10', gateOrPlatform: 'Track 15', status: 'ON TIME' },
      { code: 'AM 215', destination: 'BOSTON SOUTH', scheduledTime: '13:30', gateOrPlatform: 'Track 11', status: 'ON TIME' },
      { code: 'AM 092', destination: 'RICHMOND', scheduledTime: '13:50', gateOrPlatform: 'Track 22', status: 'ON TIME' },
    ],
    announcementText:
      'Service advisory for Amtrak train AM 092 to Richmond. Because of bridge maintenance south of the station, chartered buses will replace train AM 092 from Bus Gate 4 on the upper deck.',
    keywords: ['AM 092', 'Richmond', 'bridge maintenance', 'chartered buses', 'Bus Gate 4'],
    translationVi:
      'Do bảo trì cầu phía nam nhà ga, chuyến tàu Amtrak AM 092 đi Richmond được thay bằng xe buýt tại Cổng Xe Buýt số 4 tầng trên.',
    target: { affectedCode: 'AM 092', newStatus: 'BUS REPLACEMENT', newDetail: 'Bus Gate 4' },
    statusChoices: ['BUS REPLACEMENT', 'PLATFORM CHANGE', 'DELAYED', 'FINAL CALL'],
    detailChoices: ['Bus Gate 4', 'Bus Gate 9', 'Track 22', 'Track 14'],
  },
  {
    id: 'pa-18',
    venue: 'airport',
    dialect: 'en-US',
    terminalName: 'Los Angeles LAX · Baggage Claim',
    topicLabelVi: 'Tìm hành lý thất lạc / Quá khổ',
    difficulty: 'calm',
    boardRows: [
      { code: 'UA 114', destination: 'FROM HONOLULU', scheduledTime: '11:20', gateOrPlatform: 'Claim 3', status: 'ON TIME' },
      { code: 'AA 281', destination: 'FROM CHICAGO', scheduledTime: '11:35', gateOrPlatform: 'Claim 6', status: 'ON TIME' },
      { code: 'DL 509', destination: 'FROM NEW YORK', scheduledTime: '11:50', gateOrPlatform: 'Claim 1', status: 'ON TIME' },
    ],
    announcementText:
      'Attention arriving passengers from Honolulu on United flight UA 114. Oversized luggage and surfboards can now be picked up at Claim 9 next to the Lost and Found office.',
    keywords: ['Honolulu', 'UA 114', 'Oversized luggage', 'Claim 9'],
    translationVi:
      'Hành khách đến từ Honolulu trên chuyến UA 114: hành lý quá khổ và ván lướt sóng được trả tại Khu nhận hành lý số 9 cạnh phòng Tìm đồ thất lạc.',
    target: { affectedCode: 'UA 114', newStatus: 'GATE CHANGE', newDetail: 'Claim 9 (Oversized)' },
    statusChoices: ['GATE CHANGE', 'SECURITY ALERT', 'DELAYED', 'CANCELLED'],
    detailChoices: ['Claim 9 (Oversized)', 'Claim 3', 'Claim 6', 'Gate B14'],
  },
  {
    id: 'pa-19',
    venue: 'airport',
    dialect: 'en-US',
    terminalName: 'Boston Logan · TSA Checkpoint',
    topicLabelVi: 'Nhắc an ninh TSA (chất lỏng & laptop)',
    difficulty: 'calm',
    boardRows: [
      { code: 'JB 102', destination: 'SAN DIEGO', scheduledTime: '06:45', gateOrPlatform: 'C19', status: 'ON TIME' },
      { code: 'TSA-04', destination: 'CHECKPOINT C', scheduledTime: 'LIVE', gateOrPlatform: 'LANE 4', status: 'ON TIME' },
      { code: 'AA 440', destination: 'PHOENIX', scheduledTime: '07:10', gateOrPlatform: 'B08', status: 'ON TIME' },
    ],
    announcementText:
      'TSA security reminder for Checkpoint C, code TSA-04. Please remove laptops and liquids over three point four ounces before reaching Lane 2 Express Scanner to keep lines moving smoothly.',
    keywords: ['TSA-04', 'Checkpoint C', 'laptops and liquids', 'Lane 2'],
    translationVi:
      'Nhắc nhở an ninh TSA-04 tại Cổng C: vui lòng lấy laptop và chất lỏng ra khỏi túi trước khi tới Cổng soi nhanh số 2.',
    target: { affectedCode: 'TSA-04', newStatus: 'SECURITY ALERT', newDetail: 'Lane 2 Scanner' },
    statusChoices: ['SECURITY ALERT', 'DELAYED', 'GATE CHANGE', 'FINAL CALL'],
    detailChoices: ['Lane 2 Scanner', 'Lane 6 Scanner', 'Gate C19', 'Claim 4'],
  },
  {
    id: 'pa-20',
    venue: 'train',
    dialect: 'en-US',
    terminalName: 'New York Penn Station · NJ Transit',
    topicLabelVi: 'Tàu cao điểm bị chậm (Signal Delay)',
    difficulty: 'rush',
    boardRows: [
      { code: 'NJ 384', destination: 'TRENTON', scheduledTime: '17:18', gateOrPlatform: 'Track 6', status: 'ON TIME' },
      { code: 'NJ 326', destination: 'LONG BRANCH', scheduledTime: '17:27', gateOrPlatform: 'Track 9', status: 'ON TIME' },
      { code: 'LI 744', destination: 'JAMAICA', scheduledTime: '17:34', gateOrPlatform: 'Track 17', status: 'ON TIME' },
    ],
    announcementText:
      'Commuter update. NJ Transit train NJ 384 to Trenton is currently delayed by twenty minutes because of congestion in the Hudson River tunnel. New departure is estimated at 17:38.',
    keywords: ['NJ 384', 'Trenton', 'delayed', 'twenty minutes', '17:38'],
    translationVi:
      'Cập nhật giờ cao điểm: Tàu NJ 384 đi Trenton bị chậm 20 phút do tắc nghẽn trong hầm sông Hudson; dự kiến khởi hành lúc 17:38.',
    target: { affectedCode: 'NJ 384', newStatus: 'DELAYED', newDetail: '17:38 (+20m)' },
    statusChoices: ['DELAYED', 'CANCELLED', 'PLATFORM CHANGE', 'BUS REPLACEMENT'],
    detailChoices: ['17:38 (+20m)', '17:28 (+10m)', '17:48 (+30m)', 'Track 16'],
  },
  {
    id: 'pa-21',
    venue: 'airport',
    dialect: 'en-US',
    terminalName: 'Seattle-Tacoma (SEA)',
    topicLabelVi: 'Đổi cổng sang nhà ga vệ tinh',
    difficulty: 'busy',
    boardRows: [
      { code: 'AS 072', destination: 'ANCHORAGE', scheduledTime: '14:05', gateOrPlatform: 'N08', status: 'ON TIME' },
      { code: 'DL 241', destination: 'MINNEAPOLIS', scheduledTime: '14:25', gateOrPlatform: 'A11', status: 'ON TIME' },
      { code: 'AS 198', destination: 'SAN JOSE', scheduledTime: '14:40', gateOrPlatform: 'C12', status: 'ON TIME' },
    ],
    announcementText:
      'Gate update for Alaska flight AS 198 to San Jose. Please take the underground train to the North Satellite — your flight now departs from Gate N14 instead of Gate C12.',
    keywords: ['AS 198', 'San Jose', 'North Satellite', 'Gate N14'],
    translationVi:
      'Cập nhật cổng cho chuyến AS 198 đi San Jose: vui lòng đi tàu ngầm nội bộ sang Nhà ga Bắc, khởi hành ở Cổng N14 thay vì C12.',
    target: { affectedCode: 'AS 198', newStatus: 'GATE CHANGE', newDetail: 'Gate N14' },
    statusChoices: ['GATE CHANGE', 'DELAYED', 'FINAL CALL', 'CANCELLED'],
    detailChoices: ['Gate N14', 'Gate N04', 'Gate C14', 'Gate A11'],
  },
  {
    id: 'pa-22',
    venue: 'train',
    dialect: 'en-US',
    terminalName: 'Chicago Union Station · Metra',
    topicLabelVi: 'Gọi lên tàu lần cuối tuyến ngoại ô',
    difficulty: 'rush',
    boardRows: [
      { code: 'MT 415', destination: 'AURORA', scheduledTime: '18:02', gateOrPlatform: 'Track 10', status: 'BOARDING' },
      { code: 'MT 511', destination: 'EVANSTON', scheduledTime: '18:14', gateOrPlatform: 'Track 3', status: 'ON TIME' },
      { code: 'MT 609', destination: 'JOLIET', scheduledTime: '18:22', gateOrPlatform: 'Track 12', status: 'ON TIME' },
    ],
    announcementText:
      'All aboard! Final call for Metra express train MT 415 to Aurora on Track 10. Conductors are closing the doors in one minute — please step clear of the yellow line.',
    keywords: ['All aboard', 'Final call', 'MT 415', 'Track 10', 'one minute'],
    translationVi:
      'Tất cả lên tàu! Gọi lần cuối cho tàu nhanh Metra MT 415 đi Aurora tại Đường ray 10; cửa sẽ đóng sau 1 phút nữa.',
    target: { affectedCode: 'MT 415', newStatus: 'FINAL CALL', newDetail: 'Track 10 (1m)' },
    statusChoices: ['FINAL CALL', 'DELAYED', 'CANCELLED', 'PLATFORM CHANGE'],
    detailChoices: ['Track 10 (1m)', 'Track 3', 'Track 12', 'Bus Gate 4'],
  },
];
