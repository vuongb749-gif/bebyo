/* Bebyo: gợi ý câu trả lời cho người tư vấn (04/12/2026).
   Khách vừa nói gì, Bebyo hiện ngay 2 đến 3 câu trả lời mềm mại đã dịch sẵn bên phía người Việt: bấm là khách thấy
   bản tiếng Anh ngay (đọc to nếu bật), không cần mạng, không sợ dịch sai. Giúp câu chuyện trôi, không bị khựng,
   không bí lời khi xã giao.
   - y: nhận ra khách đang nói về chuyện gì (dò chữ trong câu tiếng Anh của khách). Thứ tự là thứ tự ưu tiên:
     khách chưa hiểu thì gợi ý nói lại trước; chào, cảm ơn, tạm biệt xếp sau chuyện chính.
   - Mỗi chủ đề có các câu theo từng chuyện; "chung" dùng cho mọi chủ đề. Chưa chọn chủ đề thì Bebyo tự nhận chủ đề
     theo thuật ngữ hai bên đã nói.
   - Câu viết theo cách xưng "em, anh chị"; nếu chọn xưng "tôi, bạn" thì Bebyo tự đổi khi hiện.
   - Chỉ viết câu đúng ở mọi nơi (hỏi lại, hẹn gửi tài liệu, xếp lịch...), không tự hứa điều cụ thể của từng dự án,
     phòng khám: chuyện cụ thể thì người tư vấn tự nói.
   - Không dùng cách viết "nhìn lùi" (?<=) trong mẫu dò chữ: iPhone đời cũ không đọc được, hỏng cả file.
   - mo: câu mở lời khi bắt đầu cuộc nói chuyện (phá băng). */
window.BEBYO_GOI_Y = {
  y: [
    ['khong-hieu', /(^\s*(sorry|pardon( me)?|excuse me|what)\s*[?.!]*\s*$)|\b(repeat|don'?t understand|do not understand|didn'?t (catch|get|hear) (that|it|you)|what do you mean|say (that|it) again|more slowly|slow down|speak slowly)\b/i],
    ['gia', /\b(price|prices|pricing|cost|costs|how much|expensive|cheap|cheaper|discount|budget|fees?|charge|afford|quote)\b/i],
    ['thanh-toan', /\b(pay|paying|payment|payments|installments?|deposit|loan|bank|mortgage|finance|financing|cash|card|transfer)\b/i],
    ['phap-ly', /\b(pink book|red book|ownership|owners?|own (a|an|the|it|this|that|property|land|real estate)|foreigners?|legal|title|certificate|contract|permit|licen[cs]e|lease(hold)?|freehold)\b/i],
    ['xem', /\b(see (it|the|them|this|that|a|an|more|some|other|inside|around)|visit|viewing|view (it|the|them|this|that)|show unit|show flat|tour|appointment|book (a|an|the|it|me|us|my)|booking|come back|available)\b/i],
    ['tien-ich', /\b(pool|gym|parking|car park|park|school|hospital|amenit\w*|security|playground|supermarket|mall|(sea|river|city|mountain|ocean|beach|nice|good|beautiful) views?|views)\b/i],
    ['dau', /\b(pain|painful|hurt|hurts|ache|aching|sore|bleed\w*|swollen|swelling|fever|dizzy|sick|nause\w*|scared|afraid|nervous)\b/i],
    ['thuoc', /\b(medicine|medication|medications|pills?|tablets?|prescription|dose|antibiotics?|drugs?|painkillers?)\b/i],
    ['bao-hiem', /\b(insurance|insured|claim|invoice|receipt)\b/i],
    ['thoi-gian', /\b(how long|how many (days|visits|times|sessions|appointments)|when will|ready|finish(ed)?|wait(ing)?|handover|completion)\b/i],
    ['duong', /\b(where is|where's|how (do|can) i get|directions?|map|how far|far from|is it far|near(by|est)?|close to|address|location|located|taxi|grab|airport|hotel)\b/i],
    ['an', /\b(food|eat|eating|restaurant|spicy|vegetarian|vegan|allerg\w*|drink|coffee|breakfast|lunch|dinner|menu)\b/i],
    ['mua', /\b(buy|buying|shop|shopping|souvenirs?|market|size|colou?r|bargain)\b/i],
    ['chao', /\b(hello|hi|hey|good (morning|afternoon|evening)|nice to meet|how are you)\b/i],
    ['cam-on', /\b(thank|thanks|appreciate)\b/i],
    ['tam-biet', /\b(bye|goodbye|see you|have to go|gotta go|leave now|next time)\b/i]
  ],
  // Khách hỏi mà không rõ chuyện gì: câu nối để không bị khựng.
  hoi: [
    ["Dạ câu hỏi rất hay, em giải thích ngay cho anh chị ạ.", "That's a great question, let me explain."],
    ["Anh chị đợi em một chút, em kiểm tra cho chính xác nhé.", "Please give me a moment, I'll check to be accurate."]
  ],
  // Khách kể chuyện (không hỏi, không rõ chuyện gì): câu đáp lại để câu chuyện không bị khựng.
  nghe: [
    ["Dạ em hiểu rồi ạ.", "I see, thank you."],
    ["Anh chị chia sẻ thêm giúp em nhé.", "Could you tell me a little more?"]
  ],
  chung: {
    mo: [
      ["Dạ em chào anh chị, rất vui được gặp anh chị.", "Hello, it's a pleasure to meet you."],
      ["Anh chị cứ nói tự nhiên, máy sẽ dịch cho hai bên ạ.", "Please speak naturally, this phone will translate for both of us."],
      ["Anh chị đến Việt Nam lâu chưa ạ?", "How long have you been in Vietnam?"]
    ],
    chao: [
      ["Dạ em chào anh chị, rất vui được gặp anh chị.", "Hello, it's a pleasure to meet you."],
      ["Anh chị đến Việt Nam lâu chưa ạ?", "How long have you been in Vietnam?"],
      ["Em có thể giúp gì cho anh chị ạ?", "How can I help you today?"]
    ],
    'cam-on': [
      ["Dạ không có gì ạ, em rất vui được giúp anh chị.", "You're welcome, I'm happy to help."],
      ["Anh chị còn câu hỏi nào khác không ạ?", "Do you have any other questions?"]
    ],
    'tam-biet': [
      ["Cảm ơn anh chị đã dành thời gian, hẹn gặp lại ạ.", "Thank you for your time. See you again."],
      ["Em sẽ gửi thông tin qua Zalo hoặc WhatsApp cho anh chị nhé.", "I'll send you the details via Zalo or WhatsApp."],
      ["Chúc anh chị một ngày tốt lành ạ.", "Have a nice day."]
    ],
    'khong-hieu': [
      ["Dạ để em nói lại chậm hơn nhé.", "Let me say that again more slowly."],
      ["Anh chị nói lại giúp em được không ạ?", "Could you say that again, please?"],
      ["Để em viết ra cho anh chị xem nhé.", "Let me write it down for you."]
    ]
  },
  bds: {
    mo: [
      ["Anh chị đang tìm căn hộ để ở hay để đầu tư ạ?", "Are you looking for a home to live in or an investment?"],
      ["Anh chị cần căn mấy phòng ngủ ạ?", "How many bedrooms do you need?"]
    ],
    gia: [
      ["Dạ em gửi anh chị bảng giá chi tiết từng căn nhé.", "I'll send you the detailed price list for each unit."],
      ["Ngân sách của anh chị khoảng bao nhiêu để em chọn căn phù hợp ạ?", "What is your budget, so I can suggest the right units?"],
      ["Để em kiểm tra chính sách chiết khấu tốt nhất cho anh chị ạ.", "Let me check the best discount available for you."]
    ],
    'thanh-toan': [
      ["Em gửi anh chị lịch thanh toán chi tiết nhé.", "I'll send you the detailed payment schedule."],
      ["Anh chị muốn thanh toán theo tiến độ hay vay ngân hàng ạ?", "Would you prefer to pay in installments or take a bank loan?"],
      ["Em có thể giới thiệu anh chị ngân hàng đang hỗ trợ vay cho dự án ạ.", "I can introduce you to the banks that offer loans for this project."]
    ],
    'phap-ly': [
      ["Em gửi anh chị bản sao hồ sơ pháp lý để anh chị xem trước nhé.", "I'll send you copies of the legal documents to review first."],
      ["Anh chị mua đứng tên cá nhân hay công ty ạ?", "Will you buy under your own name or a company?"],
      ["Để em kiểm tra kỹ và trả lời anh chị bằng văn bản nhé.", "Let me check carefully and reply to you in writing."]
    ],
    xem: [
      ["Anh chị có muốn đi xem nhà mẫu không ạ?", "Would you like to visit the show unit?"],
      ["Anh chị rảnh lúc nào để em sắp xếp lịch xem nhà ạ?", "When are you free, so I can arrange a viewing?"],
      ["Em gửi anh chị vị trí nhà mẫu qua Zalo nhé.", "I'll send you the show unit location via Zalo."]
    ],
    'tien-ich': [
      ["Em gửi anh chị danh sách tiện ích của dự án nhé.", "I'll send you the list of the project's amenities."],
      ["Anh chị quan tâm tiện ích nào nhất ạ?", "Which amenities matter most to you?"]
    ],
    'thoi-gian': [
      ["Em gửi anh chị tiến độ xây dựng và thời gian bàn giao nhé.", "I'll send you the construction progress and the handover date."]
    ],
    mua: [
      ["Anh chị mua để ở hay để đầu tư ạ?", "Are you buying to live in or as an investment?"],
      ["Anh chị cần căn mấy phòng ngủ ạ?", "How many bedrooms do you need?"]
    ]
  },
  'nha-khoa': {
    mo: [
      ["Anh chị muốn khám tổng quát hay đang có chỗ nào khó chịu ạ?", "Would you like a general check-up, or is something bothering you?"],
      ["Anh chị có sợ đau không ạ? Bác sĩ sẽ làm nhẹ nhàng.", "Are you worried about pain? The dentist will be gentle."]
    ],
    gia: [
      ["Chi phí tùy tình trạng răng, bác sĩ khám xong sẽ báo giá chi tiết ạ.", "The cost depends on your teeth; the dentist will give you a detailed quote after the check-up."],
      ["Em gửi anh chị bảng giá của phòng khám nhé.", "I'll show you the clinic's price list."]
    ],
    dau: [
      ["Anh chị yên tâm, bác sĩ sẽ giải thích từng bước và gây tê nếu cần ạ.", "Don't worry, the dentist will explain each step and use local anaesthetic if needed."],
      ["Anh chị đau ở răng nào, chỉ giúp em nhé.", "Which tooth hurts? Please show me."],
      ["Anh chị bị đau bao lâu rồi ạ?", "How long has it been hurting?"]
    ],
    'thoi-gian': [
      ["Bác sĩ sẽ cho anh chị biết cần mấy buổi sau khi khám ạ.", "The dentist will tell you how many visits you need after the check-up."],
      ["Anh chị ở Việt Nam đến khi nào để em xếp lịch cho kịp ạ?", "How long are you staying in Vietnam, so I can schedule it in time?"]
    ],
    'bao-hiem': [
      ["Phòng khám có xuất hóa đơn để anh chị làm hồ sơ bảo hiểm ạ.", "The clinic can issue an invoice for your insurance claim."],
      ["Để em kiểm tra bảo hiểm của anh chị có áp dụng được không ạ.", "Let me check whether your insurance can be used."]
    ],
    xem: [
      ["Anh chị muốn hẹn lịch lúc nào ạ?", "When would you like to book an appointment?"],
      ["Em gửi anh chị lịch hẹn qua Zalo hoặc WhatsApp nhé.", "I'll send you the appointment details via Zalo or WhatsApp."]
    ],
    thuoc: [
      ["Anh chị có bị dị ứng thuốc nào không ạ?", "Are you allergic to any medication?"],
      ["Bác sĩ sẽ kê đơn và hướng dẫn cách dùng thuốc ạ.", "The dentist will prescribe and explain how to take the medicine."]
    ]
  },
  'y-te': {
    mo: [
      ["Anh chị thấy khó chịu ở đâu ạ?", "Where do you feel unwell?"],
      ["Anh chị bị như vậy bao lâu rồi ạ?", "How long have you had this?"]
    ],
    dau: [
      ["Anh chị đau ở đâu, chỉ giúp em nhé.", "Where does it hurt? Please show me."],
      ["Mức đau từ 1 đến 10 là bao nhiêu ạ?", "On a scale of 1 to 10, how bad is the pain?"],
      ["Anh chị bị như vậy bao lâu rồi ạ?", "How long have you had this?"]
    ],
    thuoc: [
      ["Anh chị có đang dùng thuốc gì không ạ?", "Are you taking any medication?"],
      ["Anh chị có bị dị ứng thuốc nào không ạ?", "Are you allergic to any medication?"],
      ["Bác sĩ sẽ kê đơn và hướng dẫn cách uống thuốc ạ.", "The doctor will prescribe and explain how to take the medicine."]
    ],
    'bao-hiem': [
      ["Anh chị có mang theo thẻ bảo hiểm không ạ?", "Do you have your insurance card with you?"],
      ["Bệnh viện có xuất hóa đơn để anh chị làm hồ sơ bảo hiểm ạ.", "The hospital can issue an invoice for your insurance claim."]
    ],
    gia: [
      ["Em báo anh chị chi phí trước khi làm nhé.", "I'll tell you the cost before any procedure."]
    ],
    'thoi-gian': [
      ["Anh chị đợi khoảng ít phút, bác sĩ sẽ gọi tên ạ.", "Please wait a few minutes, the doctor will call your name."]
    ]
  },
  'du-lich': {
    mo: [
      ["Anh chị đến Đà Nẵng lần đầu phải không ạ?", "Is this your first time in Da Nang?"],
      ["Anh chị muốn đi đâu hôm nay ạ?", "Where would you like to go today?"]
    ],
    duong: [
      ["Để em chỉ đường trên bản đồ cho anh chị nhé.", "Let me show you the way on the map."],
      ["Em gọi xe Grab cho anh chị nhé.", "I'll book a Grab car for you."]
    ],
    an: [
      ["Anh chị ăn được cay không ạ?", "Can you eat spicy food?"],
      ["Anh chị có kiêng món gì không ạ?", "Are there any foods you avoid?"],
      ["Em giới thiệu anh chị vài món đặc sản nhé.", "Let me recommend a few local specialties."]
    ],
    gia: [
      ["Để em báo giá chi tiết cho anh chị ạ.", "Let me give you the detailed price."]
    ],
    mua: [
      ["Anh chị muốn mua quà lưu niệm gì ạ?", "What kind of souvenirs are you looking for?"],
      ["Anh chị thử cỡ khác không ạ?", "Would you like to try another size?"]
    ]
  }
};
