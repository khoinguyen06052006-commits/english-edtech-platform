export type EmailBlockKey = 'subject' | 'opener' | 'body' | 'closer';

export interface EmailBlockOption {
  id: string;
  text: string;
  directness: number; // 0..100
  diplomacy: number; // 0..100
  nuanceVi: string;
}

export interface EmailClinicCase {
  id: string;
  titleVi: string;
  contextVi: string;
  recipientLabel: string;
  cefrLevel: 'B1' | 'B2' | 'C1';
  blocks: Record<EmailBlockKey, [EmailBlockOption, EmailBlockOption, EmailBlockOption]>;
}

export const EMAIL_CLINIC_CASES: readonly EmailClinicCase[] = [
  {
    id: 'case-01-late-colleague',
    titleVi: 'Nhắc khéo đồng nghiệp trễ deadline',
    contextVi: 'Đồng nghiệp chưa gửi phần số liệu cho bài thuyết trình ngày mai.',
    recipientLabel: 'Đồng nghiệp cùng dự án (Alex)',
    cefrLevel: 'B1',
    blocks: {
      subject: [
        { id: 's1', text: 'Where is your part???', directness: 92, diplomacy: 10, nuanceVi: 'Quá gay gắt và dùng 3 dấu chấm hỏi kiểu trách móc.' },
        { id: 's2', text: 'Quick check-in: Q3 slides data for tomorrow’s deck', directness: 78, diplomacy: 86, nuanceVi: 'Vùng vàng: rõ đầu việc, rõ hạn và giữ giọng hợp tác.' },
        { id: 's3', text: 'Hi Alex', directness: 18, diplomacy: 65, nuanceVi: 'Quá chung chung, người nhận không biết email đang gấp.' },
      ],
      opener: [
        { id: 'o1', text: 'Hi Alex, hope your week is going smoothly so far!', directness: 60, diplomacy: 90, nuanceVi: 'Mở đầu ấm áp, giảm căng thẳng trước khi hỏi tiến độ.' },
        { id: 'o2', text: 'Alex, you missed yesterday’s deadline.', directness: 95, diplomacy: 15, nuanceVi: 'Mở đầu bằng lời buộc tội khiến đối phương phòng thủ ngay lập tức.' },
        { id: 'o3', text: 'Sorry to bother you again, I know you are super busy...', directness: 30, diplomacy: 68, nuanceVi: 'Hơi quá rụt rè, tự hạ thấp yêu cầu công việc chính đáng.' },
      ],
      body: [
        { id: 'b1', text: 'I am pulling the final deck together by 4 PM today. Could you let me know if your Q3 metrics will be ready by 2 PM, or if you need a hand with anything?', directness: 80, diplomacy: 92, nuanceVi: 'Xuất sắc: nêu hạn chót rõ ràng đồng thời ngỏ ý hỗ trợ.' },
        { id: 'b2', text: 'You must send me your numbers immediately so I can finish.', directness: 96, diplomacy: 12, nuanceVi: 'Dùng "must" + "immediately" mang giọng ra lệnh cho đồng cấp.' },
        { id: 'b3', text: 'Whenever you have some spare time, maybe we could look at the numbers.', directness: 25, diplomacy: 78, nuanceVi: 'Quá mơ hồ, dễ bị trễ tiếp vì không có mốc giờ cụ thể.' },
      ],
      closer: [
        { id: 'c1', text: 'Thanks so much in advance!\nBest,\nMinh', directness: 72, diplomacy: 88, nuanceVi: 'Gọn gàng, thân thiện và chuyên nghiệp.' },
        { id: 'c2', text: 'Send ASAP.\nMinh', directness: 94, diplomacy: 10, nuanceVi: 'Cộc lốc như tin nhắn ra lệnh.' },
        { id: 'c3', text: 'Thx u!!', directness: 45, diplomacy: 22, nuanceVi: 'Dùng viết tắt chat ("thx u") thiếu chuyên nghiệp.' },
      ],
    },
  },
  {
    id: 'case-02-decline-meeting',
    titleVi: 'Từ chối lời mời họp không cần thiết',
    contextVi: 'Bạn được mời vào cuộc họp 1 tiếng không liên quan trực tiếp mảng của bạn khi đang kẹt deadline.',
    recipientLabel: 'Quản lý nhóm khác (Sarah)',
    cefrLevel: 'B2',
    blocks: {
      subject: [
        { id: 's1', text: 'Re: Brand Sync — Async update instead of attending', directness: 80, diplomacy: 84, nuanceVi: 'Rõ ràng mục đích từ chối lịch sự kèm giải pháp thay thế.' },
        { id: 's2', text: 'Cannot join', directness: 86, diplomacy: 25, nuanceVi: 'Hơi cộc lốc, dễ tạo cảm giác thiếu hợp tác.' },
        { id: 's3', text: 'About tomorrow', directness: 22, diplomacy: 58, nuanceVi: 'Thiếu thông tin cuộc họp nào.' },
      ],
      opener: [
        { id: 'o1', text: 'Hi Sarah, thanks for including me in tomorrow’s Brand Sync.', directness: 65, diplomacy: 90, nuanceVi: 'Ghi nhận thiện chí trước khi từ chối.' },
        { id: 'o2', text: 'Sarah, I don’t think I need to be in this meeting.', directness: 90, diplomacy: 28, nuanceVi: 'Hơi lạnh lùng nếu không có lời cảm ơn đệm trước.' },
        { id: 'o3', text: 'Hi Sarah, I am really overwhelmed right now and stressed.', directness: 42, diplomacy: 52, nuanceVi: 'Kể lể cảm xúc cá nhân hơi dài dòng.' },
      ],
      body: [
        { id: 'b1', text: 'Since I am heads-down on Friday’s release and my input is mainly on item 3, I will skip the live call and leave my notes in the shared doc beforehand so your team stays unblocked.', directness: 84, diplomacy: 92, nuanceVi: 'Rất chuyên nghiệp: giải thích lý do công việc và chủ động gửi ghi chú trước.' },
        { id: 'b2', text: 'I am too busy to attend. Just email me the notes later.', directness: 92, diplomacy: 18, nuanceVi: 'Giọng điệu đẩy việc sang người khác.' },
        { id: 'b3', text: 'I might try to drop by if my schedule opens up, let’s see.', directness: 28, diplomacy: 68, nuanceVi: 'Không chốt rõ có tham gia hay không làm người tổ chức bị động.' },
      ],
      closer: [
        { id: 'c1', text: 'Feel free to ping me if anything comes up during the call.\nBest regards,\nMinh', directness: 75, diplomacy: 90, nuanceVi: 'Vẫn mở kênh hỗ trợ nhanh dù không họp trực tiếp.' },
        { id: 'c2', text: 'Hope you understand, sorry again!', directness: 48, diplomacy: 64, nuanceVi: 'Xin lỗi lặp lại không cần thiết khi bảo vệ thời gian làm việc.' },
        { id: 'c3', text: 'Thanks.', directness: 70, diplomacy: 40, nuanceVi: 'Hơi cụt ở tình huống từ chối.' },
      ],
    },
  },
  {
    id: 'case-03-client-delay',
    titleVi: 'Báo trễ tiến độ dự án cho khách hàng',
    contextVi: 'Một hạng mục kỹ thuật phát sinh lỗi cần thêm 2 ngày kiểm thử so với cam kết thứ Tư.',
    recipientLabel: 'Khách hàng (Mr. David Chen)',
    cefrLevel: 'B2',
    blocks: {
      subject: [
        { id: 's1', text: 'Timeline Update: Phase 2 Delivery Moved to Friday (Oct 18)', directness: 84, diplomacy: 86, nuanceVi: 'Minh bạch ngay trên tiêu đề, có ngày giao mới rõ ràng.' },
        { id: 's2', text: 'Bad news about Phase 2', directness: 78, diplomacy: 22, nuanceVi: 'Gây hoang mang không cần thiết cho khách hàng.' },
        { id: 's3', text: 'Quick note on our project', directness: 24, diplomacy: 64, nuanceVi: 'Che giấu tính chất quan trọng của thông báo đổi lịch.' },
      ],
      opener: [
        { id: 'o1', text: 'Dear David, I am writing to share a proactive update on our Phase 2 rollout.', directness: 74, diplomacy: 90, nuanceVi: 'Thể hiện sự chủ động và chuyên nghiệp.' },
        { id: 'o2', text: 'Hi David, unfortunately the dev team messed up the timeline.', directness: 88, diplomacy: 12, nuanceVi: 'Tuyệt đối không đổ lỗi nội bộ trước mặt khách hàng.' },
        { id: 'o3', text: 'Dear David, we are so deeply sorry for everything.', directness: 30, diplomacy: 55, nuanceVi: 'Xin lỗi chung chung khiến khách nghĩ sự cố cực kỳ nghiêm trọng.' },
      ],
      body: [
        { id: 'b1', text: 'During final QA, we spotted an edge-case payment bug. Rather than shipping an unstable build tomorrow, we recommend taking two extra days to resolve and verify it, delivering a clean release by Friday at 2 PM.', directness: 82, diplomacy: 92, nuanceVi: 'Tập trung vào bảo vệ chất lượng cho khách + chốt giờ giao mới cụ thể.' },
        { id: 'b2', text: 'We cannot make Wednesday’s deadline and will send it sometime next week.', directness: 86, diplomacy: 20, nuanceVi: 'Không giải thích lợi ích và không chốt ngày giờ rõ ràng.' },
        { id: 'b3', text: 'Things are taking slightly longer than anticipated on our side.', directness: 32, diplomacy: 65, nuanceVi: 'Quá mơ hồ, khách sẽ phải hỏi ngược lại khi nào xong.' },
      ],
      closer: [
        { id: 'c1', text: 'Thank you for your patience — happy to jump on a 10-minute call today if you would like to walk through the details.\nKind regards,\nMinh', directness: 78, diplomacy: 92, nuanceVi: 'Chủ động đề nghị gọi nhanh nếu khách cần thêm thông tin.' },
        { id: 'c2', text: 'Let me know if that’s fine.', directness: 68, diplomacy: 42, nuanceVi: 'Hơi ngắn và thiếu sự trân trọng với khách hàng.' },
        { id: 'c3', text: 'Sorry again for the trouble!!', directness: 45, diplomacy: 48, nuanceVi: 'Dùng hai dấu chấm than thiếu điềm tĩnh.' },
      ],
    },
  },
  {
    id: 'case-04-request-extension',
    titleVi: 'Xin sếp gia hạn deadline nội bộ',
    contextVi: 'Bạn vừa nhận thêm việc khẩn nên báo cáo tuần cần dời từ chiều thứ Năm sang trưa thứ Sáu.',
    recipientLabel: 'Quản lý trực tiếp (Ms. Linh)',
    cefrLevel: 'B1',
    blocks: {
      subject: [
        { id: 's1', text: 'Request: Shift Weekly Analytics Report to Friday 12 PM', directness: 82, diplomacy: 86, nuanceVi: 'Nêu rõ đề xuất và mốc giờ mới ngay trên tiêu đề.' },
        { id: 's2', text: 'Need more time', directness: 75, diplomacy: 32, nuanceVi: 'Không rõ hạng mục nào và cần thêm bao lâu.' },
        { id: 's3', text: 'Hello Ms. Linh', directness: 15, diplomacy: 62, nuanceVi: 'Không có nội dung ngữ cảnh.' },
      ],
      opener: [
        { id: 'o1', text: 'Hi Linh, I wanted to flag a quick scheduling trade-off early.', directness: 76, diplomacy: 88, nuanceVi: 'Báo sớm theo hướng quản trị ưu tiên rất chuyên nghiệp.' },
        { id: 'o2', text: 'Hi Linh, I have too much work and cannot finish today.', directness: 88, diplomacy: 28, nuanceVi: 'Nghe hơi than phiền thay vì đề xuất giải pháp.' },
        { id: 'o3', text: 'Hi Linh, hope you are having a wonderful day!', directness: 40, diplomacy: 78, nuanceVi: 'Ổn nhưng hơi vòng nếu việc cần chốt nhanh.' },
      ],
      body: [
        { id: 'b1', text: 'With today’s urgent client audit taking priority, would it be okay to move the Weekly Analytics Report from Thursday 5 PM to Friday 12 PM? The headline numbers are already ready if you need a preview today.', directness: 82, diplomacy: 92, nuanceVi: 'Xuất sắc: nêu lý do ưu tiên, hỏi xác nhận lịch mới và gửi sẵn số liệu chính nếu sếp cần.' },
        { id: 'b2', text: 'I will submit the report tomorrow instead because of the client audit.', directness: 92, diplomacy: 24, nuanceVi: 'Tự ý dời lịch mà không hỏi ý kiến quản lý.' },
        { id: 'b3', text: 'I am not sure when I can wrap up the report, maybe late tomorrow.', directness: 30, diplomacy: 55, nuanceVi: 'Thiếu cam kết mốc giờ cụ thể.' },
      ],
      closer: [
        { id: 'c1', text: 'Please let me know if Friday noon works on your end.\nBest,\nMinh', directness: 78, diplomacy: 88, nuanceVi: 'Rõ ràng, gọn gàng, tôn trọng quyết định của sếp.' },
        { id: 'c2', text: 'Thanks for understanding, I’ll try my best.', directness: 48, diplomacy: 68, nuanceVi: '"Try my best" tạo cảm giác thiếu chắc chắn.' },
        { id: 'c3', text: 'Pls confirm asap.', directness: 85, diplomacy: 18, nuanceVi: 'Viết tắt "pls" và thúc giục sếp "asap" không phù hợp.' },
      ],
    },
  },
  {
    id: 'case-05-data-mistake-apology',
    titleVi: 'Xin lỗi vì sai sót số liệu trong báo cáo đã gửi',
    contextVi: 'Bạn vừa phát hiện cột tổng doanh thu trong file gửi sáng nay bị cộng nhầm 1 dòng.',
    recipientLabel: 'Ban lãnh đạo & Nhóm tài chính',
    cefrLevel: 'B2',
    blocks: {
      subject: [
        { id: 's1', text: 'Correction: Updated Q2 Revenue Table (v2 Attached)', directness: 86, diplomacy: 88, nuanceVi: 'Rõ ràng là bản đính chính v2 để mọi người không dùng nhầm bản cũ.' },
        { id: 's2', text: 'So sorry! Mistake in previous email', directness: 68, diplomacy: 45, nuanceVi: 'Quá cảm xúc và không nêu rõ tệp nào được cập nhật.' },
        { id: 's3', text: 'New file attached', directness: 42, diplomacy: 50, nuanceVi: 'Người đọc dễ bỏ qua không biết file cũ có lỗi.' },
      ],
      opener: [
        { id: 'o1', text: 'Hi everyone, I am writing to share a quick correction to the Q2 report sent earlier this morning.', directness: 82, diplomacy: 88, nuanceVi: 'Thẳng thắn, điềm tĩnh và đúng trọng tâm.' },
        { id: 'o2', text: 'Hi all, I feel terrible and cannot believe I missed this.', directness: 42, diplomacy: 48, nuanceVi: 'Tự trách quá mức làm giảm sự tin cậy chuyên môn.' },
        { id: 'o3', text: 'Hi all, please ignore the earlier spreadsheet.', directness: 80, diplomacy: 35, nuanceVi: 'Không nói rõ lý do khiến người nhận bối rối.' },
      ],
      body: [
        { id: 'b1', text: 'Row 14 was double-counted in the initial export, which overstated total revenue by $4,200. The corrected file (v2) is attached, and I have added a formula check to prevent this going forward.', directness: 86, diplomacy: 92, nuanceVi: 'Rất bản lĩnh: chỉ rõ dòng sai, mức chênh, đính kèm bản đúng và nêu biện pháp phòng ngừa.' },
        { id: 'b2', text: 'There was a small error in the numbers because the export tool glitched.', directness: 52, diplomacy: 38, nuanceVi: 'Đổ lỗi công cụ và không nêu rõ sai chỗ nào.' },
        { id: 'b3', text: 'Please use the new numbers instead of the old ones.', directness: 70, diplomacy: 32, nuanceVi: 'Quá sơ sài cho báo cáo tài chính.' },
      ],
      closer: [
        { id: 'c1', text: 'Apologies for any inconvenience, and thank you for your understanding.\nBest regards,\nMinh', directness: 75, diplomacy: 92, nuanceVi: 'Xin lỗi đúng mực, chuyên nghiệp.' },
        { id: 'c2', text: 'Sorry again a million times!', directness: 38, diplomacy: 45, nuanceVi: 'Quá kịch tính cho môi trường công sở.' },
        { id: 'c3', text: 'Best,\nMinh', directness: 72, diplomacy: 55, nuanceVi: 'Hơi thiếu lời xin lỗi ngắn khi mình gửi nhầm số liệu.' },
      ],
    },
  },
  {
    id: 'case-06-post-interview-thanks',
    titleVi: 'Gửi thư cảm ơn sau buổi phỏng vấn',
    contextVi: 'Bạn vừa kết thúc buổi phỏng vấn rất cởi mở với Hiring Manager và muốn ghi điểm ấn tượng.',
    recipientLabel: 'Hiring Manager (Ms. Rachel Kim)',
    cefrLevel: 'B1',
    blocks: {
      subject: [
        { id: 's1', text: 'Thank you — Product Analyst Interview (Minh Nguyen)', directness: 80, diplomacy: 92, nuanceVi: 'Rõ vị trí ứng tuyển và tên ứng viên giúp nhà tuyển dụng tìm lại ngay.' },
        { id: 's2', text: 'Thank you!', directness: 45, diplomacy: 70, nuanceVi: 'Quá ngắn, dễ chìm giữa hàng trăm email.' },
        { id: 's3', text: 'When will I get the result?', directness: 92, diplomacy: 18, nuanceVi: 'Hỏi kết quả ngay sau phỏng vấn tạo ấn tượng sốt ruột.' },
      ],
      opener: [
        { id: 'o1', text: 'Dear Rachel, thank you so much for taking the time to speak with me today about the Product Analyst role.', directness: 74, diplomacy: 92, nuanceVi: 'Lịch sự, rõ ràng và ấm áp.' },
        { id: 'o2', text: 'Hey Rachel, great chatting earlier!', directness: 60, diplomacy: 54, nuanceVi: 'Hơi quá suồng sã nếu mới gặp lần đầu.' },
        { id: 'o3', text: 'Dear Hiring Manager, thank you for the interview.', directness: 55, diplomacy: 62, nuanceVi: 'Bỏ quên tên người phỏng vấn khiến thư giống mẫu copy-paste.' },
      ],
      body: [
        { id: 'b1', text: 'I especially enjoyed hearing about your upcoming onboarding experiment. It reinforced how closely my SQL and user-retention background matches what your team is building this quarter.', directness: 78, diplomacy: 92, nuanceVi: 'Điểm cộng lớn: nhắc lại chi tiết thật trong buổi phỏng vấn và nối với thế mạnh bản thân.' },
        { id: 'b2', text: 'I am very hardworking and really hope you will hire me for this job.', directness: 58, diplomacy: 48, nuanceVi: 'Chung chung, không nhấn mạnh giá trị đóng góp cụ thể.' },
        { id: 'b3', text: 'Please let me know your hiring decision as soon as possible.', directness: 88, diplomacy: 22, nuanceVi: 'Tạo áp lực không cần thiết ngay trong thư cảm ơn.' },
      ],
      closer: [
        { id: 'c1', text: 'Please let me know if I can share any additional work samples. I look forward to hearing about next steps.\nWarm regards,\nMinh Nguyen', directness: 76, diplomacy: 92, nuanceVi: 'Chuyên nghiệp, tinh tế và mở ngỏ.' },
        { id: 'c2', text: 'Hope to hear good news soon!\nMinh', directness: 60, diplomacy: 62, nuanceVi: 'Hơi thân mật quá mức trong vòng tuyển dụng chính thức.' },
        { id: 'c3', text: 'Regards.', directness: 68, diplomacy: 38, nuanceVi: 'Quá khô khan và quên ký tên.' },
      ],
    },
  },
  {
    id: 'case-07-followup-no-reply',
    titleVi: 'Theo dõi (Follow-up) email 1 tuần chưa có phản hồi',
    contextVi: 'Bạn đã gửi bản đề xuất hợp tác 7 ngày trước nhưng đối tác chưa trả lời.',
    recipientLabel: 'Đối tác tiềm năng (Mr. James Park)',
    cefrLevel: 'B2',
    blocks: {
      subject: [
        { id: 's1', text: 'Following up: Partnership Proposal for Q4 Workshop', directness: 78, diplomacy: 88, nuanceVi: 'Lịch sự, nhắc đúng chủ đề để người nhận nhớ ngay.' },
        { id: 's2', text: 'Still waiting for your reply', directness: 92, diplomacy: 14, nuanceVi: 'Giọng trách móc dễ làm mất cơ hội hợp tác.' },
        { id: 's3', text: 'Bump', directness: 64, diplomacy: 28, nuanceVi: 'Quá suồng sã với đối tác bên ngoài.' },
      ],
      opener: [
        { id: 'o1', text: 'Hi James, hope you had a great week — just bubbling this back up to the top of your inbox.', directness: 70, diplomacy: 90, nuanceVi: 'Cách nói bản xứ rất tự nhiên và dễ chịu.' },
        { id: 'o2', text: 'Hi James, you haven’t replied to my email from last Monday.', directness: 94, diplomacy: 16, nuanceVi: 'Nghe như đang kiểm điểm đối tác.' },
        { id: 'o3', text: 'Hi James, sorry to disturb you again.', directness: 32, diplomacy: 64, nuanceVi: 'Không cần xin lỗi khi gửi follow-up hợp lý.' },
      ],
      body: [
        { id: 'b1', text: 'I would love to know if the Q4 workshop proposal aligns with your current priorities. If timing is tight this month, I am completely happy to revisit it in November.', directness: 78, diplomacy: 92, nuanceVi: 'Vừa hỏi rõ vừa tạo lối thoát lịch sự ("no-pressure out") giúp tỷ lệ phản hồi cao hơn hẳn.' },
        { id: 'b2', text: 'Please reply yes or no today so I can close my list.', directness: 95, diplomacy: 12, nuanceVi: 'Ép buộc phản hồi gây phản cảm.' },
        { id: 'b3', text: 'Just checking in to see if there are any thoughts at all.', directness: 35, diplomacy: 72, nuanceVi: 'Hơi nhạt, thiếu gợi ý bước tiếp theo.' },
      ],
      closer: [
        { id: 'c1', text: 'Either way, appreciate your time!\nBest regards,\nMinh', directness: 74, diplomacy: 90, nuanceVi: 'Lịch thiệp, không tạo áp lực.' },
        { id: 'c2', text: 'Looking forward to your immediate response.', directness: 88, diplomacy: 24, nuanceVi: '"Immediate response" quá thúc ép.' },
        { id: 'c3', text: 'Thanks,\nMinh', directness: 72, diplomacy: 68, nuanceVi: 'Chấp nhận được nhưng hơi ngắn với đối tác mới.' },
      ],
    },
  },
  {
    id: 'case-08-budget-increase',
    titleVi: 'Đề xuất tăng ngân sách dự án',
    contextVi: 'Cần xin duyệt thêm $1,500 cho công cụ kiểm thử tự động để rút ngắn thời gian ra mắt.',
    recipientLabel: 'Giám đốc Bộ phận (Ms. Elena)',
    cefrLevel: 'C1',
    blocks: {
      subject: [
        { id: 's1', text: 'Proposal: $1,500 QA Automation Budget to Cut Release Time by 30%', directness: 84, diplomacy: 88, nuanceVi: 'Gắn ngay con số ngân sách với lợi ích ROI đo được.' },
        { id: 's2', text: 'Need more budget', directness: 82, diplomacy: 30, nuanceVi: 'Không nêu con số và không thấy giá trị hoàn vốn.' },
        { id: 's3', text: 'Quick idea for our team', directness: 25, diplomacy: 65, nuanceVi: 'Quá chung chung cho email xin duyệt tài chính.' },
      ],
      opener: [
        { id: 'o1', text: 'Hi Elena, following our goal to accelerate Q4 releases, I put together a brief budget proposal.', directness: 78, diplomacy: 90, nuanceVi: 'Bám sát mục tiêu ưu tiên của lãnh đạo ngay từ câu đầu.' },
        { id: 'o2', text: 'Hi Elena, our current budget is too small to work properly.', directness: 88, diplomacy: 22, nuanceVi: 'Nghe như than vãn thiếu tính xây dựng.' },
        { id: 'o3', text: 'Hi Elena, I was wondering if maybe there is any extra money left.', directness: 28, diplomacy: 62, nuanceVi: 'Thiếu tự tin và thiếu góc nhìn đầu tư.' },
      ],
      body: [
        { id: 'b1', text: 'Allocating $1,500 for automated browser testing will save an estimated 18 engineering hours per sprint—paying for itself within six weeks. I have attached a one-page cost comparison for your review.', directness: 84, diplomacy: 90, nuanceVi: 'Chuẩn mực thuyết phục lãnh đạo: số liệu tiết kiệm rõ ràng + tài liệu tóm tắt 1 trang.' },
        { id: 'b2', text: 'We must buy this tool right away or our releases will keep breaking.', directness: 92, diplomacy: 18, nuanceVi: 'Giọng đe dọa thiếu dữ liệu định lượng.' },
        { id: 'b3', text: 'A new testing tool would probably be nice for the team to have.', directness: 26, diplomacy: 70, nuanceVi: 'Lý do quá yếu ("nice to have"), rất dễ bị từ chối.' },
      ],
      closer: [
        { id: 'c1', text: 'Would you have 10 minutes on Thursday to review this together?\nBest regards,\nMinh', directness: 80, diplomacy: 90, nuanceVi: 'Đề xuất bước chốt gọn nhẹ.' },
        { id: 'c2', text: 'Please approve by EOD.', directness: 92, diplomacy: 20, nuanceVi: 'Thúc ép cấp trên quá gấp mà chưa trao đổi.' },
        { id: 'c3', text: 'Let me know what you think whenever.', directness: 30, diplomacy: 68, nuanceVi: '"Whenever" dễ khiến đề xuất bị treo vô thời hạn.' },
      ],
    },
  },
  {
    id: 'case-09-out-of-office',
    titleVi: 'Bàn giao công việc trước kỳ nghỉ phép (OOO)',
    contextVi: 'Bạn nghỉ phép 4 ngày tuần tới và cần báo đội ngũ ai là người hỗ trợ thay thế.',
    recipientLabel: 'Đội ngũ dự án & Đối tác liên quan',
    cefrLevel: 'B1',
    blocks: {
      subject: [
        { id: 's1', text: 'OOO Handover: Minh Out Mon–Thu (Nov 10–13) — Backup Contacts', directness: 85, diplomacy: 88, nuanceVi: 'Đủ ngày nghỉ và báo rõ có người hỗ trợ thay thế.' },
        { id: 's2', text: 'I am on vacation next week', directness: 76, diplomacy: 48, nuanceVi: 'Thiếu ngày cụ thể và thông tin bàn giao.' },
        { id: 's3', text: 'FYI', directness: 20, diplomacy: 32, nuanceVi: 'Quá cộc lốc, dễ bị bỏ qua.' },
      ],
      opener: [
        { id: 'o1', text: 'Hi team, quick heads-up that I will be out on annual leave from Monday, Nov 10 through Thursday, Nov 13.', directness: 82, diplomacy: 88, nuanceVi: 'Ngắn gọn, thân thiện và đầy đủ ngày tháng.' },
        { id: 'o2', text: 'Hi all, do not message me next week as I will be offline.', directness: 92, diplomacy: 18, nuanceVi: 'Giọng hơi phòng thủ và gay gắt.' },
        { id: 'o3', text: 'Hi everyone, I am taking a few days off soon.', directness: 30, diplomacy: 70, nuanceVi: 'Không ghi rõ ngày đi và ngày quay lại.' },
      ],
      body: [
        { id: 'b1', text: 'All current deliverables are updated in the tracker. For urgent client questions, please reach out to Lan (cc’d); for data requests, Huy has full access. I will catch up on everything else when I return on Friday morning.', directness: 84, diplomacy: 92, nuanceVi: 'Bàn giao cực kỳ chỉn chu: phân rõ đầu mối dự phòng và thời điểm quay lại.' },
        { id: 'b2', text: 'Ask Lan if anything breaks while I am gone.', directness: 82, diplomacy: 28, nuanceVi: 'Thiếu ngữ cảnh và không cc người hỗ trợ.' },
        { id: 'b3', text: 'I will check my phone occasionally if there is a major fire.', directness: 44, diplomacy: 64, nuanceVi: 'Không bàn giao rõ đầu mối thay thế.' },
      ],
      closer: [
        { id: 'c1', text: 'Thanks in advance for covering — see you all Friday!\nBest,\nMinh', directness: 75, diplomacy: 92, nuanceVi: 'Cảm ơn đồng nghiệp hỗ trợ rất khéo.' },
        { id: 'c2', text: 'Bye!', directness: 60, diplomacy: 36, nuanceVi: 'Quá ngắn cho email công việc.' },
        { id: 'c3', text: 'Cheers,\nMinh', directness: 70, diplomacy: 76, nuanceVi: 'Tự nhiên trong môi trường startup/quốc tế.' },
      ],
    },
  },
  {
    id: 'case-10-scope-creep',
    titleVi: 'Phản hồi yêu cầu phát sinh ngoài phạm vi (Scope Creep)',
    contextVi: 'Khách hàng yêu cầu làm thêm 2 tính năng mới miễn phí ngay trước ngày bàn giao.',
    recipientLabel: 'Khách hàng (Ms. Hannah)',
    cefrLevel: 'C1',
    blocks: {
      subject: [
        { id: 's1', text: 'Re: Additional Reporting Filters — Options for Phase 2', directness: 80, diplomacy: 90, nuanceVi: 'Định khung khéo léo thành hạng mục Giai đoạn 2 thay vì từ chối gay gắt.' },
        { id: 's2', text: 'Out of scope — cannot do for free', directness: 95, diplomacy: 14, nuanceVi: 'Quá cứng nhắc, dễ làm căng thẳng mối quan hệ.' },
        { id: 's3', text: 'About your new requests', directness: 38, diplomacy: 64, nuanceVi: 'Hơi mơ hồ.' },
      ],
      opener: [
        { id: 'o1', text: 'Hi Hannah, thank you for sharing those filter ideas — they will definitely make the dashboard even more useful.', directness: 68, diplomacy: 92, nuanceVi: 'Ghi nhận giá trị ý tưởng trước khi đặt ranh giới phạm vi.' },
        { id: 'o2', text: 'Hi Hannah, those features were never in our signed contract.', directness: 94, diplomacy: 16, nuanceVi: 'Đưa hợp đồng ra chặn ngay câu đầu nghe rất đối đầu.' },
        { id: 'o3', text: 'Hi Hannah, we will try to squeeze them in somehow.', directness: 32, diplomacy: 68, nuanceVi: 'Nhượng bộ không rõ ranh giới sẽ gây trễ toàn bộ dự án.' },
      ],
      body: [
        { id: 'b1', text: 'To keep our Friday launch on schedule, these two filters sit outside the agreed Phase 1 scope. We can either (A) ship Phase 1 on Friday and quote them as a fast Phase 2 add-on next week, or (B) include them now with a revised timeline and estimate.', directness: 84, diplomacy: 92, nuanceVi: 'Kỹ thuật "Yes, and / Option A vs B" đỉnh cao — giữ ranh giới chặt mà vẫn trao quyền chọn cho khách.' },
        { id: 'b2', text: 'We cannot build extra features unless you pay more first.', directness: 92, diplomacy: 15, nuanceVi: 'Thô cứng, thiếu giải pháp linh hoạt.' },
        { id: 'b3', text: 'Adding those might make things a bit tight for our engineers.', directness: 28, diplomacy: 70, nuanceVi: 'Quá nhẹ, khách vẫn sẽ hiểu là bạn đồng ý làm miễn phí.' },
      ],
      closer: [
        { id: 'c1', text: 'Which option works best for your launch goals?\nWarm regards,\nMinh', directness: 80, diplomacy: 90, nuanceVi: 'Chốt câu hỏi mở hướng về mục tiêu của khách.' },
        { id: 'c2', text: 'Let us know your choice immediately.', directness: 90, diplomacy: 22, nuanceVi: 'Quá thúc ép.' },
        { id: 'c3', text: 'Thanks,\nMinh', directness: 70, diplomacy: 60, nuanceVi: 'Hơi cụt ở email cần chốt quyết định.' },
      ],
    },
  },
  {
    id: 'case-11-urgent-review',
    titleVi: 'Nhờ đồng nghiệp hoặc sếp duyệt gấp tài liệu',
    contextVi: 'Cần xem nhanh hợp đồng 2 trang trước 4 giờ chiều hôm nay để kịp gửi đối tác.',
    recipientLabel: 'Quản lý Pháp chế (Mr. Phong)',
    cefrLevel: 'B1',
    blocks: {
      subject: [
        { id: 's1', text: 'Time-Sensitive: 2-Page Partner NDA Review Needed by 4 PM Today', directness: 86, diplomacy: 86, nuanceVi: 'Nêu rõ độ dài (2 trang) và hạn chót (4 PM) để người nhận ước lượng công sức ngay.' },
        { id: 's2', text: 'URGENT!!! PLEASE READ NOW', directness: 94, diplomacy: 12, nuanceVi: 'Viết hoa toàn bộ + 3 dấu chấm than tạo cảm giác hoảng loạn.' },
        { id: 's3', text: 'NDA document', directness: 30, diplomacy: 55, nuanceVi: 'Không thể hiện tính gấp rút.' },
      ],
      opener: [
        { id: 'o1', text: 'Hi Phong, I know today is packed, so I really appreciate you taking a quick look at this.', directness: 68, diplomacy: 92, nuanceVi: 'Thể hiện sự tôn trọng quỹ thời gian của đối phương.' },
        { id: 'o2', text: 'Phong, I need this signed off right now.', directness: 95, diplomacy: 14, nuanceVi: 'Quá áp đặt.' },
        { id: 'o3', text: 'Hi Phong, sorry to bother you with another document.', directness: 36, diplomacy: 64, nuanceVi: 'Hơi rụt rè.' },
      ],
      body: [
        { id: 'b1', text: 'I have highlighted the only two modified clauses in yellow (Sections 4 and 7) so it should take under five minutes. Would it be possible to get your green light by 4 PM today?', directness: 84, diplomacy: 92, nuanceVi: 'Cực kỳ tinh tế: làm sẵn phần tóm tắt để tiết kiệm thời gian cho người duyệt.' },
        { id: 'b2', text: 'Attached is the NDA. Check everything and send it back before 4.', directness: 92, diplomacy: 18, nuanceVi: 'Giọng sai khiến.' },
        { id: 'b3', text: 'Attached is a contract for whenever you get a chance.', directness: 22, diplomacy: 70, nuanceVi: 'Thiếu hạn chót 4 PM sẽ khiến việc bị trễ.' },
      ],
      closer: [
        { id: 'c1', text: 'Huge thanks for your help on this!\nBest,\nMinh', directness: 74, diplomacy: 90, nuanceVi: 'Chân thành và gọn gàng.' },
        { id: 'c2', text: 'Waiting on you.', directness: 90, diplomacy: 14, nuanceVi: 'Tạo cảm giác áp lực nặng nề.' },
        { id: 'c3', text: 'Thx!\nMinh', directness: 55, diplomacy: 32, nuanceVi: 'Không nên viết tắt "Thx" với bộ phận pháp chế.' },
      ],
    },
  },
  {
    id: 'case-12-cross-team-handoff-error',
    titleVi: 'Báo lỗi từ bộ phận khác mà không đổ thừa',
    contextVi: 'File thiết kế từ nhóm Design thiếu kích thước banner di động khiến nhóm Dev bị chững lại.',
    recipientLabel: 'Trưởng nhóm Design (Ms. Trang)',
    cefrLevel: 'B2',
    blocks: {
      subject: [
        { id: 's1', text: 'Quick Asset Request: Mobile Banner Sizes for Homepage Launch', directness: 82, diplomacy: 88, nuanceVi: 'Tập trung vào tài nguyên cần bổ sung thay vì chỉ trích thiếu sót.' },
        { id: 's2', text: 'Missing files from your team again', directness: 94, diplomacy: 10, nuanceVi: 'Chữ "again" mang sắc thái công kích cá nhân.' },
        { id: 's3', text: 'Homepage banners', directness: 32, diplomacy: 60, nuanceVi: 'Không rõ đang cần hành động gì.' },
      ],
      opener: [
        { id: 'o1', text: 'Hi Trang, the desktop banners look fantastic—we just integrated them into staging.', directness: 66, diplomacy: 92, nuanceVi: 'Khen thật lòng phần đã tốt trước khi nhờ bổ sung.' },
        { id: 'o2', text: 'Hi Trang, your team forgot to export the mobile banners.', directness: 92, diplomacy: 18, nuanceVi: 'Đổ lỗi trực diện tạo căng thẳng liên phòng ban.' },
        { id: 'o3', text: 'Hi Trang, quick question about the folder.', directness: 44, diplomacy: 70, nuanceVi: 'An toàn nhưng hơi chậm vào ý.' },
      ],
      body: [
        { id: 'b1', text: 'It looks like the 360px mobile banner variants did not make it into the shared folder. Could your team drop those in by 3 PM today so we can wrap up responsive QA on time?', directness: 82, diplomacy: 92, nuanceVi: 'Dùng chủ ngữ trung tính ("did not make it into") tránh chỉ tay đổ lỗi mà vẫn chốt rõ kích thước & giờ cần.' },
        { id: 'b2', text: 'Because you forgot them, our dev team is completely blocked right now.', directness: 94, diplomacy: 14, nuanceVi: 'Tạo không khí đổ lỗi giữa hai nhóm.' },
        { id: 'b3', text: 'We noticed maybe some mobile files might be missing somewhere.', directness: 28, diplomacy: 66, nuanceVi: 'Không ghi rõ kích thước 360px và mốc thời gian.' },
      ],
      closer: [
        { id: 'c1', text: 'Thanks so much for the quick assist!\nBest,\nMinh', directness: 74, diplomacy: 90, nuanceVi: 'Giữ tinh thần đồng đội tích cực.' },
        { id: 'c2', text: 'Please double-check next time.', directness: 90, diplomacy: 14, nuanceVi: 'Lên giọng dạy dỗ đồng nghiệp.' },
        { id: 'c3', text: 'Best,\nMinh', directness: 72, diplomacy: 68, nuanceVi: 'Gọn nhưng hơi lạnh.' },
      ],
    },
  },
  {
    id: 'case-13-decline-job-offer',
    titleVi: 'Từ chối lời mời nhận việc (Decline Offer) giữ cầu nối',
    contextVi: 'Bạn đã nhận được thư mời làm việc nhưng chọn một cơ hội khác phù hợp hơn.',
    recipientLabel: 'Nhà tuyển dụng (Ms. Claire)',
    cefrLevel: 'B2',
    blocks: {
      subject: [
        { id: 's1', text: 'Marketing Specialist Offer — Minh Nguyen', directness: 80, diplomacy: 88, nuanceVi: 'Rõ ràng, lịch sự và chuyên nghiệp.' },
        { id: 's2', text: 'Rejecting your offer', directness: 92, diplomacy: 22, nuanceVi: 'Từ "rejecting" nghe quá cứng rắn.' },
        { id: 's3', text: 'Update', directness: 22, diplomacy: 52, nuanceVi: 'Quá mơ hồ.' },
      ],
      opener: [
        { id: 'o1', text: 'Dear Claire, thank you very much for extending the offer for the Marketing Specialist role and for such a thoughtful interview process.', directness: 70, diplomacy: 94, nuanceVi: 'Thể hiện sự trân trọng rõ ràng trước khi báo tin từ chối.' },
        { id: 'o2', text: 'Hi Claire, I decided not to join your company.', directness: 92, diplomacy: 24, nuanceVi: 'Quá đột ngột, dễ đóng sập cánh cửa kết nối tương lai.' },
        { id: 'o3', text: 'Dear Claire, I have been thinking a lot lately and it was a really hard week...', directness: 28, diplomacy: 60, nuanceVi: 'Vòng vo quá lâu trước khi vào quyết định.' },
      ],
      body: [
        { id: 'b1', text: 'After careful consideration, I have decided to accept another opportunity that aligns more closely with my long-term focus in product marketing. This was not an easy decision given how much I enjoyed meeting the team.', directness: 82, diplomacy: 94, nuanceVi: 'Rất khéo léo: dứt khoát, không nói xấu công ty và giữ thiện cảm sâu sắc.' },
        { id: 'b2', text: 'Another company offered me much higher pay so I am taking that one.', directness: 94, diplomacy: 20, nuanceVi: 'Nêu thẳng tiền bạc theo cách so sánh dễ gây mất thiện cảm.' },
        { id: 'b3', text: 'Maybe we can work together someday if things change.', directness: 24, diplomacy: 64, nuanceVi: 'Không khẳng định rõ ràng việc từ chối offer hiện tại.' },
      ],
      closer: [
        { id: 'c1', text: 'I sincerely appreciate your time and hope our paths cross again in the future. Wishing you and the team continued success!\nWarm regards,\nMinh Nguyen', directness: 76, diplomacy: 95, nuanceVi: 'Chốt thư đẹp, giữ trọn mạng lưới chuyên nghiệp.' },
        { id: 'c2', text: 'Sorry for wasting your time.', directness: 46, diplomacy: 45, nuanceVi: 'Không nên tự nhận là "lãng phí thời gian" — tuyển dụng là lựa chọn hai chiều.' },
        { id: 'c3', text: 'Good luck.\nMinh', directness: 70, diplomacy: 34, nuanceVi: 'Quá ngắn và hơi xa cách.' },
      ],
    },
  },
  {
    id: 'case-14-overdue-invoice',
    titleVi: 'Nhắc thanh toán hóa đơn quá hạn cho đối tác',
    contextVi: 'Hóa đơn #INV-2048 đã quá hạn thanh toán 10 ngày nhưng kế toán đối tác chưa chuyển khoản.',
    recipientLabel: 'Bộ phận Kế toán Đối tác',
    cefrLevel: 'B2',
    blocks: {
      subject: [
        { id: 's1', text: 'Friendly Reminder: Invoice #INV-2048 (10 Days Past Due)', directness: 84, diplomacy: 86, nuanceVi: 'Có số hóa đơn + số ngày quá hạn, vẫn giữ giọng lịch sự.' },
        { id: 's2', text: 'PAY YOUR OVERDUE BILL NOW', directness: 98, diplomacy: 6, nuanceVi: 'Quá hung hăng, dễ phá hỏng quan hệ khách hàng.' },
        { id: 's3', text: 'Checking on payment', directness: 40, diplomacy: 68, nuanceVi: 'Thiếu mã hóa đơn khiến kế toán phải tìm lại mất thời gian.' },
      ],
      opener: [
        { id: 'o1', text: 'Dear Accounts Payable Team, I hope this email finds you well.', directness: 60, diplomacy: 88, nuanceVi: 'Chuẩn mực lịch sự cho email tài chính B2B.' },
        { id: 'o2', text: 'Hello, you still haven’t paid us for last month.', directness: 92, diplomacy: 16, nuanceVi: 'Sắc thái trách móc.' },
        { id: 'o3', text: 'Hi, just a tiny reminder if you don’t mind.', directness: 28, diplomacy: 66, nuanceVi: 'Hơi quá nhún nhường với quyền lợi hợp đồng.' },
      ],
      body: [
        { id: 'b1', text: 'This is a courtesy reminder that Invoice #INV-2048 ($2,400, due Oct 1) is currently 10 days past due. I have re-attached a PDF copy for convenience—could you share an estimated payment date?', directness: 84, diplomacy: 92, nuanceVi: 'Tuyệt vời: đính kèm lại PDF giúp kế toán xử lý ngay + hỏi ngày thanh toán dự kiến.' },
        { id: 'b2', text: 'We will stop all services tomorrow if you don’t transfer $2,400 today.', directness: 96, diplomacy: 10, nuanceVi: 'Đe dọa cắt dịch vụ ngay lần nhắc đầu quá gay gắt.' },
        { id: 'b3', text: 'Please check if the payment went through somewhere.', directness: 36, diplomacy: 64, nuanceVi: 'Thiếu số tiền, ngày đến hạn và bản sao hóa đơn.' },
      ],
      closer: [
        { id: 'c1', text: 'If payment has already been processed, please disregard this note. Thank you!\nKind regards,\nMinh', directness: 76, diplomacy: 92, nuanceVi: 'Câu đệm "If payment has already been processed..." cực kỳ tinh tế trong kế toán quốc tế.' },
        { id: 'c2', text: 'Expecting payment today.', directness: 92, diplomacy: 18, nuanceVi: 'Quá cứng nhắc.' },
        { id: 'c3', text: 'Best,\nMinh', directness: 72, diplomacy: 68, nuanceVi: 'Ổn nhưng thiếu câu đệm lịch sự nếu họ đã chuyển khoản.' },
      ],
    },
  },
  {
    id: 'case-15-meeting-recap',
    titleVi: 'Chốt biên bản họp & phân công đầu việc (Meeting Recap)',
    contextVi: 'Vừa kết thúc cuộc họp 30 phút với 3 bộ phận; cần gửi email tóm tắt quyết định & ai làm gì trước khi nào.',
    recipientLabel: 'Toàn bộ thành viên dự họp',
    cefrLevel: 'B1',
    blocks: {
      subject: [
        { id: 's1', text: 'Recap & Action Items: Q4 Campaign Kickoff (Oct 14)', directness: 86, diplomacy: 88, nuanceVi: 'Dễ tìm kiếm lại sau này nhờ có cụm "Action Items" và ngày họp.' },
        { id: 's2', text: 'Notes', directness: 24, diplomacy: 55, nuanceVi: 'Quá cụt, không phân biệt được với các cuộc họp khác.' },
        { id: 's3', text: 'What everyone MUST do after today’s meeting', directness: 92, diplomacy: 18, nuanceVi: 'Viết hoa "MUST" tạo cảm giác áp đặt.' },
      ],
      opener: [
        { id: 'o1', text: 'Hi everyone, thanks for a productive kickoff session today! Here is a quick summary of what we aligned on:', directness: 78, diplomacy: 92, nuanceVi: 'Năng lượng tích cực và đi thẳng vào tóm tắt.' },
        { id: 'o2', text: 'Hi all, here are your tasks so nobody forgets.', directness: 88, diplomacy: 22, nuanceVi: '"So nobody forgets" nghe như đang nhắc nhở trẻ con.' },
        { id: 'o3', text: 'Hi team, we talked about a lot of interesting things today.', directness: 30, diplomacy: 74, nuanceVi: 'Hơi dàn trải, chưa định hướng hành động.' },
      ],
      body: [
        { id: 'b1', text: '• Decision: Launch soft beta on Nov 1.\n• Action — Lan: Finalize landing copy by Wed 5 PM.\n• Action — Huy: Complete tracking QA by Thu 3 PM.\n• Action — Minh: Share partner checklist by Thu 5 PM.', directness: 88, diplomacy: 88, nuanceVi: 'Chuẩn vàng: gạch đầu dòng rõ 3 yếu tố Who – What – By When.' },
        { id: 'b2', text: 'We will launch soon and everyone should finish their parts by the end of the week.', directness: 30, diplomacy: 68, nuanceVi: 'Không gắn tên người phụ trách dễ dẫn tới đùn đẩy.' },
        { id: 'b3', text: 'Lan must finish copy, Huy must finish QA, and do not miss Thursday.', directness: 94, diplomacy: 14, nuanceVi: 'Dùng "must" lặp lại nặng nề.' },
      ],
      closer: [
        { id: 'c1', text: 'Please reply if I missed or misstated anything. Thanks all!\nBest,\nMinh', directness: 76, diplomacy: 92, nuanceVi: 'Mở cơ hội đính chính giúp cả nhóm đồng thuận tuyệt đối.' },
        { id: 'c2', text: 'No further questions, let’s execute.', directness: 86, diplomacy: 30, nuanceVi: 'Khép lại hơi đột ngột.' },
        { id: 'c3', text: 'Sent from my iPhone', directness: 40, diplomacy: 32, nuanceVi: 'Thiếu lời kết chuyên nghiệp.' },
      ],
    },
  },
];
