(function(global){
"use strict";
const TTTK = global.TTTK = global.TTTK || {};

// ============================================================
// KHO 70+ KỲ NGỘ CHỐNG TRÙNG LẶP (4 NHÓM DATA-DRIVEN)
// ============================================================
// Cấu trúc mỗi sự kiện tĩnh:
// { id, title, group, once, cooldown, minRealm, maxRealm, era, forbidManual, req, text, choices: [{label, tag, req, run(E,S)}] }
// Nhóm: "manual" (16 độc bản), "story" (28 độc bản theo 3 tầng), "context" (10 ngữ cảnh + chuỗi đồ đệ), "era" (6 thiên thời), "world" (12 tuần hoàn)

function mkManualEvent(id, title, manualId, minR, maxR, intro, c1, c2){
  return {
    id, title, group:"manual", once:true, minRealm:minR, maxRealm:maxR, forbidManual:manualId,
    text: intro,
    choices: [
      {
        label: c1.label, tag: c1.tag || "Truyền Thừa",
        run(E, S){
          const rate = Math.min(0.95, Math.max(0.25, (c1.baseRate || 0.68) + (S.stats[c1.stat||"ngo_tinh"] - 10) * 0.012));
          if(E.rollLucky(rate, title)){
            E.grantManual(manualId, "Kỳ Ngộ Truyền Thừa");
            if(c1.bonusStat) E.addStat(c1.bonusStat, 1);
            return c1.ok || "Ngươi lĩnh hội tinh yếu trên cổ bi, thành công ghi nhớ trọn bộ công pháp!";
          } else {
            E.gainTuvi(Math.round(E.realmNeed() * 0.08));
            if(c1.failInj) E.addInjury(c1.failInj);
            return c1.fail || "Cấm chế truyền thừa phản phệ khiến tâm thần rung chuyển, ngươi chỉ kịp ghi nhớ đôi chút ý cảnh rồi lui ra.";
          }
        }
      },
      {
        label: c2.label, tag: c2.tag || "Ổn Thỏa",
        run(E, S){
          if(c2.costStones && S.stones >= c2.costStones){
            S.stones -= c2.costStones;
            E.grantManual(manualId, "Mua / Phá Trận Truyền Thừa");
            return c2.ok || "Ngươi bỏ linh thạch phá giải cấm chế an toàn, trọn vẹn thu lấy truyền thừa.";
          }
          const st = Math.round(35 + S.realm * 35);
          E.addStones(st);
          E.gainTuvi(Math.round(E.realmNeed() * 0.06));
          return c2.fallback || `Ngươi không mạo hiểm cưỡng đoạt, chỉ thu gom linh vật ngoại vi (+${st} Linh Thạch) và cảm ngộ chút đạo vận.`;
        }
      }
    ]
  };
}


function mkSkillEvent(id, title, skillId, minR, maxR, intro, c1, c2){
  return {
    id, title, group:"skill", once:true, minRealm:minR, maxRealm:maxR, forbidSkill:skillId,
    text: intro,
    choices: [
      {
        label: c1.label, tag: c1.tag || "Võ Kỹ",
        run(E, S){
          const rate = Math.min(0.95, Math.max(0.25, (c1.baseRate || 0.70) + (S.stats[c1.stat||"can_cot"] - 10) * 0.012));
          if(E.rollLucky(rate, title)){
            E.grantSkill(skillId, "Kỳ Ngộ Võ Đạo");
            if(c1.bonusStat) E.addStat(c1.bonusStat, 1);
            return c1.ok || "Ngươi diễn luyện theo đạo ý khắc trên di tích, lĩnh ngộ trọn vẹn bộ Võ Kỹ này!";
          } else {
            E.addSkillExp(60);
            if(c1.failInj) E.addInjury(c1.failInj);
            return c1.fail || "Sát ý trong truyền thừa quá mạnh khiến ngươi chấn thương nhẹ, nhưng kinh nghiệm thực chiến vẫn tăng tiến.";
          }
        }
      },
      {
        label: c2.label, tag: c2.tag || "Ổn Thỏa",
        run(E, S){
          if(c2.costStones && S.stones >= c2.costStones){
            S.stones -= c2.costStones;
            E.grantSkill(skillId, "Đổi / Phá Ấn Võ Kỹ");
            return c2.ok || "Ngươi bỏ linh thạch phá giải ấn ký an toàn, thu trọn bí kíp Võ Kỹ.";
          }
          const st = Math.round(35 + S.realm * 35);
          E.addStones(st);
          E.addSkillExp(45);
          return c2.fallback || `Ngươi không mạo hiểm cưỡng cầu, chỉ thu gom linh thạch ngoại vi (+${st} LT) và rèn luyện thêm võ ý.`;
        }
      }
    ]
  };
}

// 32 KỲ NGỘ TRUYỀN THỪA CÔNG PHÁP ĐỘC BẢN (forbidManual chặn tuyệt đối trùng lặp)
const MANUAL_EVENTS = [
  mkManualEvent("ev_m_dan_khi","Lão Đạo Sĩ Ven Đường","m_dan_khi",0,1,
    "Một lão đạo sĩ áo rách ngồi dưới gốc đa cổ thụ, thấy ngươi có duyên bèn lấy ra quyển trúc giản ố vàng.",
    {label:"Cung kính bái tạ, tiếp nhận trúc giản",stat:"co_duyen",baseRate:0.88},
    {label:"Xin lão đạo chỉ điểm vài câu rồi cáo từ",fallback:"Lão đạo mỉm cười chỉ điểm hô hấp thổ nạp, giúp ngươi tinh tiến căn cơ."}),
  mkManualEvent("ev_m_truong_xuan","Dược Cốc Thanh Mộc Bi","m_truong_xuan",0,3,
    "Trong thung lũng đầy sương sớm, ngươi phát hiện tấm bia đá xanh khắc khẩu quyết dưỡng sinh kéo dài tuổi thọ.",
    {label:"Ngồi xếp bằng lĩnh hội mộc ý trên bia",stat:"can_cot",baseRate:0.76,bonusStat:"can_cot"},
    {label:"Hái thảo dược quanh bia đem bán",fallback:"Ngươi hái được một bó linh thảo thanh mộc đổi lấy linh thạch."}),
  mkManualEvent("ev_m_kim_cang","Cổ Tự Kim Cương Tượng","m_kim_cang",0,3,
    "Pho tượng cổ trong ngôi miếu đổ nát bất ngờ nứt vỏ đất sét, lộ ra văn tự luyện thể khắc trên thân đồng.",
    {label:"Dùng khí huyết cộng hưởng cổ tượng",stat:"can_cot",baseRate:0.74,failInj:6,bonusStat:"can_cot"},
    {label:"Chép tạm ngoại thiên rồi rời đi",fallback:"Ngươi thu thập được chút tâm đắc luyện thể và lễ vật cổ tự."}),
  mkManualEvent("ev_m_thanh_van","Kiếm Khí Lưu Ngân Trên Vách Đá","m_thanh_van",1,4,
    "Trên vách núi Thanh Vân còn lưu lại ba vết kiếm ngàn năm chưa tan, ẩn chứa pháp môn ngự kiếm.",
    {label:"Chăm chú quan sát kiếm ý suốt bảy ngày",stat:"ngo_tinh",baseRate:0.70,failInj:8,bonusStat:"ngo_tinh"},
    {label:"Bỏ 80 Linh Thạch bày trận hộ tâm để lĩnh hội",costStones:80,tag:"80 LT"}),
  mkManualEvent("ev_m_huyen_thuy","Hàn Đàm Nguyệt Ảnh","m_huyen_thuy",1,4,
    "Đêm trăng tròn, mặt hồ băng hiện lên hàng chữ thủy văn lưu động — truyền thừa Huyền Thủy Tĩnh Tâm Kinh.",
    {label:"Trầm mình xuống hàn đàm tiếp nhận thủy văn",stat:"tam_canh",baseRate:0.72,failInj:7,bonusStat:"tam_canh"},
    {label:"Ngồi bên bờ hấp thụ nguyệt hoa",fallback:"Ánh trăng gột rửa tâm thần, tu vi tăng nhẹ và nhặt được hàn ngọc."}),
  mkManualEvent("ev_m_xich_hoa","Dung Nham Hỏa Cốc Di Thư","m_xich_hoa",1,5,
    "Sâu trong khe núi lửa tắt, một bộ hài cốt mặc đạo bào đỏ thẫm ôm chặt hộp ngọc tỏa nhiệt rực rỡ.",
    {label:"Xông qua hỏa chướng mở hộp ngọc",stat:"can_cot",baseRate:0.68,failInj:10},
    {label:"Dùng 110 Linh Thạch mua băng phù hộ thân lấy hộp",costStones:110,tag:"110 LT"}),
  mkManualEvent("ev_m_thai_am","Quảng Hàn Cung Tàn Tích","m_thai_am",2,6,
    "Một mảnh cung điện băng tinh rơi xuống nhân gian trong đêm nguyệt thực, tỏa ra Thái Âm đạo vận thuần khiết.",
    {label:"Bước vào hàn điện đón nhận truyền thừa",stat:"ngo_tinh",baseRate:0.65,failInj:11,bonusStat:"tam_canh"},
    {label:"Thu nhặt mảnh băng tinh bên ngoài",fallback:"Mảnh băng tinh hàm chứa linh khí dồi dào, bán được giá cao."}),
  mkManualEvent("ev_m_tu_la","Chiến Trường Cổ Huyết Bia","m_tu_la",2,6,
    "Giữa bãi chiến trường thượng cổ nồng nặc sát khí, bia đá Tu La vang lên tiếng gầm mời gọi kẻ mạnh.",
    {label:"Lấy sát ý đối sát ý, cưỡng đoạt huyết kinh",stat:"tam_canh",baseRate:0.64,failInj:14,bonusStat:"can_cot"},
    {label:"Thu thập linh thạch sót lại trên chiến trường",fallback:"Ngươi cẩn trọng tránh xa huyết bia, nhặt nhạnh chiến lợi phẩm ngoại vi."}),
  mkManualEvent("ev_m_cuu_chuyen","Đan Vương Cổ Lô","m_cuu_chuyen",2,6,
    "Trong hang động ẩn dưới thác nước, lò đan chín chân vẫn còn lưu lại mảnh ngọc giản ghi Cửu Chuyển Kim Đan Kinh.",
    {label:"Nhỏ máu khai mở cấm chế cổ lô",stat:"ngo_tinh",baseRate:0.66,failInj:9},
    {label:"Dùng 220 Linh Thạch kích hoạt trận pháp dẫn mạch",costStones:220,tag:"220 LT"}),
  mkManualEvent("ev_m_bac_minh","Vòng Xoáy Linh Mạch Bắc Minh","m_bac_minh",2,6,
    "Đáy hồ xoáy sâu nghìn trượng ẩn chứa trận đồ hấp linh kỳ dị, tương truyền là Bắc Minh Thôn Linh Công.",
    {label:"Thả lỏng kinh mạch hòa theo vòng xoáy",stat:"co_duyen",baseRate:0.64,failInj:12},
    {label:"Ngồi bên rìa vòng xoáy mượn linh khí tu luyện",fallback:"Ngươi mượn thế linh mạch tăng tiến tu vi mà không mạo hiểm."}),
  mkManualEvent("ev_m_loi_de","Cửu Tiêu Lôi Trì Hạ Giới","m_loi_de",3,8,
    "Giữa cơn giông chín ngày không dứt, một cột sét tím bổ nứt đỉnh núi, để lộ ngọc tỉ khắc Lôi Đế Cửu Biến.",
    {label:"Đón lôi uy bước lên đỉnh núi đoạt ngọc tỉ",stat:"can_cot",baseRate:0.60,failInj:16,bonusStat:"can_cot"},
    {label:"Dùng 420 Linh Thạch bày Tị Lôi Trận tiếp cận",costStones:420,tag:"420 LT"}),
  mkManualEvent("ev_m_thai_hu","Thái Hư Kiếm Giới Chi Môn","m_thai_hu",3,8,
    "Vết nứt hư không mở ra trước mắt, bên trong là vô tận cổ kiếm chầu về một quyển kiếm kinh lơ lửng.",
    {label:"Tiến vào kiếm giới ứng thí kiếm tâm",stat:"ngo_tinh",baseRate:0.60,failInj:15,bonusStat:"ngo_tinh"},
    {label:"Đứng ngoài quan kiếm ngộ đạo rồi lui",fallback:"Ngươi ghi nhớ được vài đường kiếm ý, tu vi và tài phú đều tăng."}),
  mkManualEvent("ev_m_vanco","Thần Thụ Vạn Cổ Kết Trái Đạo","m_vanco_truong",3,8,
    "Gốc cổ thụ che phủ cả châu lục trổ hoa ngàn năm một lần, trên vỏ cây hiện ra văn tự Vạn Cổ Trường Thanh Quyết.",
    {label:"Thả thần thức cộng minh cùng sinh cơ thần thụ",stat:"tam_canh",baseRate:0.62,failInj:10,bonusStat:"tam_canh"},
    {label:"Nhặt lá rơi chứa sinh cơ về luyện hóa",fallback:"Lá thần thụ mang lại sinh lực dồi dào và bán được nhiều linh thạch."}),
  mkManualEvent("ev_m_thien_co","Thiên Cơ Lâu Vô Tự Quyển","m_thien_co",3,8,
    "Tàn tích Thiên Cơ Lâu bất ngờ hiện hình giữa biển mây, quyển sách không chữ mở ra trước mặt kẻ hữu duyên.",
    {label:"Dùng thần niệm diễn toán thiên cơ",stat:"khi_van",baseRate:0.62,failInj:11,bonusStat:"khi_van"},
    {label:"Bỏ 460 Linh Thạch đổi lấy chìa khóa giải ấn",costStones:460,tag:"460 LT"}),
  mkManualEvent("ev_m_hon_don","Hỗn Độn Bia Đá Ngoài Cửu Thiên","m_hon_don",5,9,
    "Khi thần du thái hư, ngươi chạm trán một mảnh bia hỗn độn trôi dạt từ kỷ nguyên khai thiên — ẩn tàng Đế Kinh tối thượng.",
    {label:"Cưỡng ép in khắc đạo văn Hỗn Độn vào thức hải",stat:"ngo_tinh",baseRate:0.55,failInj:22,bonusStat:"ngo_tinh"},
    {label:"Lùi lại hấp thụ một tia Hỗn Độn Khí bên ngoài",fallback:"Một tia Hỗn Độn Khí đủ giúp tu vi ngươi tăng mạnh mà vẫn bảo toàn tính mạng."}),
  mkManualEvent("ev_m_thai_thuong","Thái Thượng Tiên Cung Huyễn Cảnh","m_thai_thuong",5,9,
    "Giữa giấc đại định, một đạo hư ảnh cổ tiên trao cho ngươi cơ hội đọc ba trang Thái Thượng Vong Tình Thiên Thư.",
    {label:"Vong tình nhập định, lĩnh hội thiên thư",stat:"tam_canh",baseRate:0.56,failInj:18,bonusStat:"tam_canh"},
    {label:"Bái tạ cổ tiên xin một bình tiên dịch",fallback:"Hư ảnh gật đầu ban cho tiên dịch giúp tu vi tăng tiến lớn."}),
  mkManualEvent("ev_m_thiet_kim","Lò Rèn Cổ Trên Đỉnh Thiết Sơn","m_thiet_kim",0,2,
    "Trong lò rèn bỏ hoang trên đỉnh núi sắt, tấm bia đồng còn khắc khẩu quyết Thiết Kim Dưỡng Khí Quyết.",
    {label:"Vận khí cảm ứng kim mạch trên bia đồng",stat:"can_cot",baseRate:0.84,bonusStat:"can_cot"},
    {label:"Thu nhặt mảnh tinh thiết đem bán",fallback:"Tinh thiết cổ rèn bán được kha khá linh thạch."}),
  mkManualEvent("ev_m_hau_tho","Đất Đá Cổ Miếu Sơn Thần","m_hau_tho",0,2,
    "Dưới chân tượng Sơn Thần đổ nát ẩn giấu một quyển thạch thư khắc Hậu Thổ Nạp Linh Công.",
    {label:"Tĩnh tọa tiếp dẫn địa khí từ thạch thư",stat:"tam_canh",baseRate:0.84,bonusStat:"tam_canh"},
    {label:"Dọn dẹp miếu cổ lấy linh thạch cúng tế",fallback:"Nhặt được vài khối linh thạch cũ và tâm cảnh lắng dịu."}),
  mkManualEvent("ev_m_ngung_hoa","Hỏa Thạch Động Dưới Suối Nóng","m_ngung_hoa",0,2,
    "Dưới mạch suối nước nóng bốc khói, vách đá đỏ rực khắc văn tự Ngưng Hỏa Dẫn Dương Quyết.",
    {label:"Hấp thụ hỏa khí lĩnh hội khẩu quyết",stat:"can_cot",baseRate:0.82,failInj:5},
    {label:"Lấy hỏa thạch ven hang đem bán",fallback:"Hỏa thạch ấm áp rất được luyện đan sư ưa chuộng."}),
  mkManualEvent("ev_m_thanh_phong","Thanh Phong Cốc Vết Kiếm Cổ","m_thanh_phong_kiem",0,3,
    "Gió lùa qua khe núi Thanh Phong phát ra tiếng ngân như kiếm minh, ẩn chứa Thanh Phong Dẫn Kiếm Quyết.",
    {label:"Lắng nghe phong kiếm ngộ đạo suốt ba ngày",stat:"ngo_tinh",baseRate:0.78,bonusStat:"ngo_tinh"},
    {label:"Thu thập linh thảo ven khe gió",fallback:"Gió mát thanh tâm, thu thêm linh thạch từ thảo dược."}),
  mkManualEvent("ev_m_linh_thuy","Suối Bạc Giữa Rừng Trúc","m_linh_thuy",0,3,
    "Dòng suối trong vắt phản chiếu hình người ngồi đả tọa, truyền ra đạo vận Linh Thủy Tẩy Mạch Công.",
    {label:"Uống một ngụm suối bạc rồi nhập định lĩnh hội",stat:"tam_canh",baseRate:0.78,bonusStat:"tam_canh"},
    {label:"Đựng linh thủy đem bán tại phường thị",fallback:"Linh thủy trong vắt bán được giá tốt."}),
  mkManualEvent("ev_m_tieu_loi","Cây Cổ Thụ Bị Sét Đánh Chẻ Đôi","m_tieu_loi",0,3,
    "Thân cây ngàn năm bị sét đánh cháy đen nhưng lõi gỗ lại hiện ra phù văn Tiểu Lôi Tối Thể Quyết.",
    {label:"Chạm tay dẫn tia điện tàn dư vào kinh mạch",stat:"can_cot",baseRate:0.76,failInj:7,bonusStat:"can_cot"},
    {label:"Chặt một khúc Lôi Kích Mộc đem bán",fallback:"Lôi Kích Mộc mang lại khoản linh thạch đáng kể."}),
  mkManualEvent("ev_m_canh_kim","Bạch Hổ Đá Trong Khe Hẻm","m_canh_kim",1,5,
    "Pho tượng Bạch Hổ bằng đá trắng trong khe núi tỏa ra sát khí hệ Kim — truyền thừa Canh Kim Sát Phạt Kinh.",
    {label:"Đón sát khí Canh Kim, khắc khẩu quyết vào tâm",stat:"can_cot",baseRate:0.70,failInj:10,bonusStat:"can_cot"},
    {label:"Bỏ 120 Linh Thạch bày trận thu liễm sát khí lấy kinh",costStones:120,tag:"120 LT"}),
  mkManualEvent("ev_m_am_sat","U Cốc Bạch Cốt Trận","m_am_sat",1,5,
    "Trong sơn cốc âm u, một vị ma tu cổ đại để lại ngọc giản đen nhánh ghi chép Âm Sát Luyện Hồn Công.",
    {label:"Cưỡng ép luyện hóa ma niệm trong ngọc giản",stat:"tam_canh",baseRate:0.68,failInj:12},
    {label:"Lục tìm linh thạch quanh bạch cốt rồi rời đi",fallback:"Tránh xa ma niệm, thu được không ít linh thạch cổ."}),
  mkManualEvent("ev_m_hoang_tho","Hoàng Thổ Cổ Bia Trấn Đầm Lầy","m_hoang_tho",1,5,
    "Giữa đầm lầy mênh mông sừng sững tấm bia đất vàng bất động ngàn năm — khắc Hoàng Thổ Trấn Sơn Lục.",
    {label:"Đứng vững giữa trọng áp để đọc hết cổ bia",stat:"can_cot",baseRate:0.70,failInj:9,bonusStat:"can_cot"},
    {label:"Bỏ 115 Linh Thạch mua định thổ phù chép kinh",costStones:115,tag:"115 LT"}),
  mkManualEvent("ev_m_thanh_lien","Ao Sen Xanh Trong Tiểu Động Thiên","m_thanh_lien",2,6,
    "Giữa hang động ẩn mật nở rộ một đóa Thanh Liên ba mươi sáu cánh, nhụy hoa ẩn tàng Thanh Liên Tạo Hóa Quyết.",
    {label:"Đả tọa cạnh ao sen cảm ứng tạo hóa mộc ý",stat:"tam_canh",baseRate:0.66,bonusStat:"tam_canh"},
    {label:"Hái hạt sen xanh mang về luyện hóa",fallback:"Hạt sen chứa linh khí tinh thuần giúp tăng tu vi và tài phú."}),
  mkManualEvent("ev_m_bach_de","Kim Điện Di Tích Bạch Đế","m_bach_de_kim",2,6,
    "Tòa cổ điện bằng hoàng kim lộ ra sau trận bão cát, trên ngai vàng đặt quyển Bạch Đế Kim Hoàng Kinh.",
    {label:"Vượt qua kiếm trận kim quang đoạt đế kinh",stat:"can_cot",baseRate:0.65,failInj:13,bonusStat:"khi_van"},
    {label:"Bỏ 240 Linh Thạch kích hoạt lệnh bài cổ vào điện",costStones:240,tag:"240 LT"}),
  mkManualEvent("ev_m_cuu_cung","Cửu Cung Lôi Đài Trên Mây","m_cuu_cung_loi",2,7,
    "Chín cột đá hình bát quái phát ra hồ quang liên tục, tâm trận lưu giữ Cửu Cung Thiên Lôi Quyết.",
    {label:"Bước theo bộ pháp Cửu Cung tiến vào tâm trận",stat:"ngo_tinh",baseRate:0.64,failInj:14,bonusStat:"ngo_tinh"},
    {label:"Ngồi ngoài rìa mượn lôi khí tôi luyện thân thể",fallback:"Dư uy hồ quang giúp tu vi tinh tiến và thu gom lôi tinh."}),
  mkManualEvent("ev_m_dai_nhat","Thái Dương Thần Đàn Viễn Cổ","m_dai_nhat_hoa",3,8,
    "Giữa sa mạc lửa bất tắt, một tòa thần đàn khắc hình Kim Ô tỏa nhiệt khủng khiếp — ẩn tàng Đại Nhật Phần Thiên Đế Điển.",
    {label:"Chịu đựng liệt diễm bước lên thần đàn nhận kinh",stat:"can_cot",baseRate:0.60,failInj:17,bonusStat:"can_cot"},
    {label:"Bỏ 440 Linh Thạch mua băng tinh châu hộ thân lấy kinh",costStones:440,tag:"440 LT"}),
  mkManualEvent("ev_m_u_minh","Vết Nứt U Minh Ma Uyên","m_u_minh_ma",3,8,
    "Ma khí từ địa tâm cuộn trào, một quyển huyết sắc ma điển bay lên trước mắt: U Minh Thôn Thiên Ma Công.",
    {label:"Dùng đạo tâm trấn áp ma tính, thu phục ma điển",stat:"tam_canh",baseRate:0.60,failInj:18,bonusStat:"co_duyen"},
    {label:"Thu gom ma tinh quanh vết nứt rồi rời đi",fallback:"Ma tinh bán tại hắc thị thu về khoản linh thạch khổng lồ."}),
  mkManualEvent("ev_m_bat_diet","Hậu Thổ Hoàng Lăng Xuất Thế","m_bat_diet_tho",5,9,
    "Mặt đất thượng giới chấn động, một tòa hoàng lăng cổ xưa trồi lên mang theo truyền thừa Bất Diệt Hậu Thổ Hoàng Kinh.",
    {label:"Gánh trọn trọng lực sơn hà tiếp nhận Hoàng Kinh",stat:"can_cot",baseRate:0.56,failInj:21,bonusStat:"can_cot"},
    {label:"Nhặt khối tức nhướng rơi ngoài hoàng lăng",fallback:"Một nắm tức nhướng thượng cổ đủ đổi lấy vô số tài nguyên."}),
  mkManualEvent("ev_m_cuu_thien","Thiên Hà Chi Thủy Đổ Xuống Nhân Gian","m_cuu_thien_thuy",5,9,
    "Một nhánh Thiên Hà từ cửu thiên trút xuống thành thác bạc, trong màn nước hiện rõ Cửu Thiên Thái Thủy Chân Kinh.",
    {label:"Đắm mình giữa thác Thiên Hà lĩnh hội chân kinh",stat:"ngo_tinh",baseRate:0.56,failInj:19,bonusStat:"ngo_tinh"},
    {label:"Hứng một bầu Thiên Hà Thủy mang về tu luyện",fallback:"Thiên Hà Thủy giúp tu vi tăng vọt và thanh lọc tâm thần."})
];

// 20 KỲ NGỘ TRUYỀN THỪA VÕ KỸ ĐỘC BẢN (forbidSkill chặn tuyệt đối trùng lặp)
const SKILL_EVENTS = [
  mkSkillEvent("ev_s_du_phong","Lão Tiều Phu Bước Trên Ngọn Cỏ","s_du_phong_bo",0,2,
    "Một lão tiều phu gánh củi đi lướt trên ngọn cỏ không để lại dấu chân — chính là thân pháp Du Phong Đạp Vân Bộ.",
    {label:"Kính cẩn mời trà xin thọ giáo bộ pháp",stat:"co_duyen",baseRate:0.86,bonusStat:"co_duyen"},
    {label:"Quan sát bước chân từ xa tự suy diễn",fallback:"Học lỏm được vài bước khinh công và nhặt được linh thảo ven đường."}),
  mkSkillEvent("ev_s_pha_thach","Vết Chưởng Trên Tảng Đá Ngàn Cân","s_pha_thach_chuong",0,2,
    "Tảng đá lớn chặn đường có dấu bàn tay lún sâu ba tấc, chứa kình lực của Phá Thạch Chấn Sơn Chưởng.",
    {label:"Đặt tay vào dấu chưởng cảm nhận kình lực",stat:"can_cot",baseRate:0.84,bonusStat:"can_cot"},
    {label:"Vỡ đá lấy quặng sắt bên trong đem bán",fallback:"Trong đá ẩn chứa mạch thiết tinh bán được giá tốt."}),
  mkSkillEvent("ev_s_hoa_dien","Hỏa Công Truyền Chỉ Pháp Tại Quán Trọ","s_hoa_dien_chi",0,2,
    "Một lãng khách dùng ngón tay điểm sáng bếp lửa lạnh ngắt, hứng thú muốn truyền lại Hỏa Diễm Điểm Tinh Chỉ.",
    {label:"Lập tức bái sư học nghệ một đêm",stat:"ngo_tinh",baseRate:0.84,bonusStat:"ngo_tinh"},
    {label:"Mời rượu giao hảo rồi chia tay",fallback:"Lãng khách tặng lại túi lộ phí và vài lời khuyên thực chiến."}),
  mkSkillEvent("ev_s_thanh_moc","Cổ Đằng Quấn Rồng Trong Rừng Sâu","s_thanh_moc_trien",0,3,
    "Những dây cổ đằng sống động tự động kết thành thế phòng ngự hoàn mỹ — nguồn gốc của Thanh Mộc Triền Thân Quyết.",
    {label:"Ngồi quan sát quy luật dây đằng suốt năm ngày",stat:"tam_canh",baseRate:0.78,bonusStat:"tam_canh"},
    {label:"Hái linh quả mọc trên cổ đằng đem bán",fallback:"Linh quả tươi ngọt bán chạy tại phường thị."}),
  mkSkillEvent("ev_s_kim_quang","Vết Đao Kim Quang Cắt Đôi Đỉnh Núi","s_kim_quang_tram",0,3,
    "Đỉnh núi sắc cạnh như bị một nhát đao bổ phẳng, tàn dư kim khí vẫn còn lưu lại Kim Quang Phá Giáp Trảm.",
    {label:"Dùng thần niệm chạm vào vết đao lĩnh ngộ",stat:"can_cot",baseRate:0.76,failInj:7,bonusStat:"can_cot"},
    {label:"Thu nhặt mảnh kim thạch ven vết chém",fallback:"Kim thạch tinh khiết đem lại nguồn linh thạch khá."}),
  mkSkillEvent("ev_s_lac_anh","Rừng Đào Rơi Cánh Kiếm Ý","s_lac_anh_kiem",0,3,
    "Giữa rừng đào nở rộ, từng cánh hoa bay theo quỹ đạo kiếm chiêu tuyệt đẹp — chính là Lạc Anh Phi Hoa Kiếm.",
    {label:"Rút cành đào múa theo cánh hoa lĩnh ngộ",stat:"ngo_tinh",baseRate:0.78,bonusStat:"ngo_tinh"},
    {label:"Ngồi ngắm hoa dưỡng tâm uống rượu",fallback:"Tâm thần thư thái, võ ý và tu vi đều tăng nhẹ."}),
  mkSkillEvent("ev_s_thuy_long","Sóng Thần Cuộn Trào Nơi Cửa Biển","s_thuy_long_quyen",1,4,
    "Sóng biển cuộn lên hình thủy long vỗ vào vách đá, ẩn chứa đạo lý quyền pháp Thủy Long Quyển Lãng.",
    {label:"Đứng trên mỏm đá đánh quyền đối sóng",stat:"can_cot",baseRate:0.74,failInj:8},
    {label:"Lặn tìm trân châu thủy tinh ven bờ",fallback:"Thu hoạch được trân châu bán lấy linh thạch."}),
  mkSkillEvent("ev_s_kinh_loi","Động Sét Tím Nơi Đỉnh Cô Phong","s_kinh_loi_chi",1,4,
    "Tia chớp nhỏ đánh liên hồi vào một hòn đá đen, khắc lên đường vân Kinh Lôi Phá Không Chỉ.",
    {label:"Đưa ngón tay dẫn điện cảm ngộ chỉ pháp",stat:"can_cot",baseRate:0.74,failInj:9,bonusStat:"can_cot"},
    {label:"Bỏ 95 Linh Thạch mua ngọc giản chép sẵn từ tán tu",costStones:95,tag:"95 LT"}),
  mkSkillEvent("ev_s_ngu_kiem","Kiếm Trủng Thanh Vân Di Lưu","s_ngu_kiem_thuat",1,5,
    "Giữa rừng kiếm gỉ sét, một thanh linh kiếm bỗng bay lên diễn luyện trọn bộ Thanh Vân Ngự Kiếm Thuật.",
    {label:"Theo dõi đường kiếm khắc sâu vào thức hải",stat:"ngo_tinh",baseRate:0.70,failInj:9,bonusStat:"ngo_tinh"},
    {label:"Bỏ 130 Linh Thạch bày Tụ Kiếm Trận thu ấn ký",costStones:130,tag:"130 LT"}),
  mkSkillEvent("ev_s_huyen_bang","Tượng Băng Nữ Đế Trong Hang Tuyết","s_huyen_bang_an",1,5,
    "Trong hang tuyết vạn năm, pho tượng băng kết thủ ấn kỳ lạ tỏa hàn khí thấu xương: Huyền Băng Phong Thiên Ấn.",
    {label:"Chịu rét buốt mô phỏng thủ ấn tượng băng",stat:"tam_canh",baseRate:0.70,failInj:9,bonusStat:"tam_canh"},
    {label:"Đục lấy khối vạn niên hàn băng mang đi bán",fallback:"Hàn băng cực kỳ quý giá tại phường thị."}),
  mkSkillEvent("ev_s_phan_thien","Chưởng Ấn Cháy Rực Trên Vách Núi Lửa","s_phan_thien_chuong",1,5,
    "Trên vách núi lửa còn lưu dấu chưởng của một vị hỏa tu tiền bối — truyền thừa Phần Thiên Liệt Diễm Chưởng.",
    {label:"Đối chưởng cùng hỏa ấn hấp thụ chưởng ý",stat:"can_cot",baseRate:0.68,failInj:11,bonusStat:"can_cot"},
    {label:"Bỏ 140 Linh Thạch dùng thủy trận dập bớt lửa lấy bia",costStones:140,tag:"140 LT"}),
  mkSkillEvent("ev_s_bach_ho","Xương Cổ Bạch Hổ Yêu Vương","s_bach_ho_trao",2,5,
    "Bộ xương Bạch Hổ khổng lồ trong thung lũng vẫn ẩn chứa sát ý thiên sinh của Bạch Hổ Canh Kim Trảo.",
    {label:"Cảm ứng cốt tủy Bạch Hổ lĩnh ngộ trảo pháp",stat:"can_cot",baseRate:0.68,failInj:12},
    {label:"Lấy răng nanh Bạch Hổ bán lấy linh thạch",fallback:"Nanh Yêu Vương được thương hội mua với giá cao."}),
  mkSkillEvent("ev_s_huyet_anh","Huyết Đao Mắc Trên Cổ Thụ Khô","s_huyet_anh_dao",2,5,
    "Một thanh huyết đao tàn phế cắm sâu vào thân cây khô, đao ý vẫn ngân nga khẩu quyết Huyết Ảnh Đoạt Mệnh Đao.",
    {label:"Rút huyết đao đón nhận đao ý ma đạo",stat:"tam_canh",baseRate:0.66,failInj:13},
    {label:"Phong ấn đao ý rồi đem bán thanh tàn đao",fallback:"Tàn đao vẫn còn linh tính bán được khoản linh thạch lớn."}),
  mkSkillEvent("ev_s_tu_la","Huyết Hải Đồ Đằng Nơi Cổ Chiến Trường","s_tu_la_huyet_tram",2,6,
    "Bức đồ đằng vẽ Tu La vung đao chém trời hiện lên giữa sương máu — chính là Tu La Huyết Hải Trảm.",
    {label:"Bước vào sương máu đối mặt sát ý đoạt đao pháp",stat:"can_cot",baseRate:0.64,failInj:15,bonusStat:"can_cot"},
    {label:"Bỏ 260 Linh Thạch mua Tĩnh Tâm Phù giải ấn đồ đằng",costStones:260,tag:"260 LT"}),
  mkSkillEvent("ev_s_nguyet_hoa","Kiếm Vũ Dưới Trăng Tại Cổ Hồ","s_nguyet_hoa_kiem",2,6,
    "Đêm rằm, một đạo tàn ảnh tiên tử múa kiếm trên mặt hồ, mỗi chiêu đều là Nguyệt Hoa Lưu Quang Kiếm.",
    {label:"Lặng lẽ nhập định hòa theo ánh trăng ghi nhớ kiếm chiêu",stat:"ngo_tinh",baseRate:0.66,bonusStat:"ngo_tinh"},
    {label:"Hấp thụ nguyệt hoa trên mặt hồ tu luyện",fallback:"Nguyệt hoa thanh khiết giúp tăng tu vi và võ ý."}),
  mkSkillEvent("ev_s_thanh_lien","Kiếm Bi Thanh Liên Giữa Rừng Trúc","s_thanh_lien_kiem_ca",2,6,
    "Tấm bia ngọc khắc bài thơ kiếm đạo ẩn chứa Thanh Liên Kiếm Ca bỗng phát quang khi ngươi đi ngang qua.",
    {label:"Ngâm thơ diễn kiếm cộng hưởng cùng kiếm bi",stat:"ngo_tinh",baseRate:0.65,bonusStat:"tam_canh"},
    {label:"Bỏ 250 Linh Thạch mở cấm chế sao chép kiếm bi",costStones:250,tag:"250 LT"}),
  mkSkillEvent("ev_s_ban_son","Cự Thạch Ấn Cổ Nơi Đỉnh Thái Nhạc","s_ban_son_an",2,6,
    "Một quả ấn đá nặng vạn cân khắc sơn hà xã tắc — ẩn chứa tuyệt kỹ phòng ngự Bàn Sơn Trấn Nhạc Ấn.",
    {label:"Vận toàn lực nhấc ấn đá để lĩnh ngộ thủ quyết",stat:"can_cot",baseRate:0.65,failInj:14,bonusStat:"can_cot"},
    {label:"Khai thác linh khoáng quanh chân núi",fallback:"Thu hoạch đầy túi linh thạch thượng phẩm."}),
  mkSkillEvent("ev_s_cuu_loi","Lôi Trận Cổ Trong Hang Mây","s_cuu_loi_thien_la",3,7,
    "Chín tầng lưới sét tự vận hành trong hang mây, lưu giữ trọn vẹn Cửu Lôi Thiên La Chưởng.",
    {label:"Xông qua lưới sét chạm vào lôi hạch lĩnh ngộ",stat:"can_cot",baseRate:0.62,failInj:16,bonusStat:"can_cot"},
    {label:"Bỏ 380 Linh Thạch bày Tị Lôi Trận thu lấy lôi hạch",costStones:380,tag:"380 LT"}),
  mkSkillEvent("ev_s_loi_dinh","Lôi Đế Chiến Bia Thượng Giới","s_loi_dinh_van_quan",3,8,
    "Một tấm chiến bia đen cháy rơi từ trên mây, khắc thiên phẩm võ kỹ Lôi Đình Vạn Quân Ấn.",
    {label:"Đón lôi uy rèn cốt, khắc chiến bia vào thức hải",stat:"can_cot",baseRate:0.60,failInj:18,bonusStat:"can_cot"},
    {label:"Bỏ 480 Linh Thạch dùng cổ phù áp chế lôi uy chép ấn",costStones:480,tag:"480 LT"}),
  mkSkillEvent("ev_s_thai_hu","Vết Kiếm Xé Rách Hư Không","s_thai_hu_kiem_vuc",3,8,
    "Giữa bầu trời quang đãng bỗng hiện một vết kiếm dài trăm dặm, ẩn giấu Thái Hư Vạn Kiếm Vực.",
    {label:"Thả thần thức vào vết kiếm cảm ngộ kiếm vực",stat:"ngo_tinh",baseRate:0.60,failInj:17,bonusStat:"ngo_tinh"},
    {label:"Thu lấy mảnh hư không tinh thạch rơi xuống",fallback:"Hư không tinh thạch đổi được đại lượng linh thạch."}),
  mkSkillEvent("ev_s_van_moc","Cổ Thụ Tái Sinh Giữa Tro Tàn","s_van_moc_hoi_xuan",3,8,
    "Giữa vùng đất cháy rụi, một chồi non bỗng hóa thành rừng rậm trong nháy mắt — hiển hóa Vạn Mộc Hồi Xuân Quyết.",
    {label:"Ngồi giữa rừng mới sinh cảm ngộ luân hồi sinh tử",stat:"tam_canh",baseRate:0.62,bonusStat:"tam_canh"},
    {label:"Hái lá thần mộc mang về luyện đan",fallback:"Lá thần mộc mang lại nhiều linh thạch và võ ý."}),
  mkSkillEvent("ev_s_dai_nhat","Kim Ô Tàn Vũ Rơi Trên Biển Lửa","s_dai_nhat_kim_o",3,8,
    "Một chiếc lông vũ vàng rực rơi xuống thiêu cháy cả dãy núi, ẩn chứa đạo ý Đại Nhật Kim Ô Trảm.",
    {label:"Chịu đựng chân hỏa nắm lấy Kim Ô tàn vũ",stat:"can_cot",baseRate:0.59,failInj:18,bonusStat:"khi_van"},
    {label:"Bỏ 470 Linh Thạch phong ấn tàn vũ mang về nghiên cứu",costStones:470,tag:"470 LT"}),
  mkSkillEvent("ev_s_hondon_tram","Khai Thiên Phủ Ảnh Nơi Cửu Thiên","s_hon_don_khai_thien_tram",5,9,
    "Giữa mây hỗn độn hiện lên một đạo trảm ảnh khai thiên lập địa — Tiên Phẩm Võ Kỹ Hỗn Độn Khai Thiên Trảm!",
    {label:"Đối mặt uy áp khai thiên, ghi nhớ một trảm tuyệt thế",stat:"ngo_tinh",baseRate:0.54,failInj:22,bonusStat:"can_cot"},
    {label:"Lùi lại hấp thụ dư ba kiếm khí hỗn độn",fallback:"Dư ba hỗn độn cũng đủ giúp võ ý và tu vi tăng vọt."}),
  mkSkillEvent("ev_s_thai_thuong_kiem","Thái Thượng Kiếm Đàn Hư Ảnh","s_thai_thuong_kiem_quyet",5,9,
    "Một tòa bạch ngọc kiếm đàn xuất hiện trong biển ý thức, truyền xuống Thái Thượng Vô Tình Kiếm.",
    {label:"Tĩnh tâm vong tình, tiếp nhận Tiên Phẩm Kiếm Quyết",stat:"tam_canh",baseRate:0.55,failInj:19,bonusStat:"tam_canh"},
    {label:"Bái tạ kiếm đàn xin một tia tiên khí hộ thân",fallback:"Tiên khí tẩm bổ nguyên thần giúp tu vi tinh tiến lớn."}),
  mkSkillEvent("ev_s_u_minh_quyen","Ma Thần Tàn Thủ Xuyên Hư Không","s_u_minh_diet_the",5,9,
    "Một cánh tay ma thần cổ đại để lại quyền ấn trên tinh không — ẩn chứa U Minh Diệt Thế Ma Quyền.",
    {label:"Cưỡng ép đối quyền cùng tàn ảnh ma thần",stat:"can_cot",baseRate:0.54,failInj:24,bonusStat:"can_cot"},
    {label:"Thu thập tinh hạch vỡ vụn quanh quyền ấn",fallback:"Tinh hạch thượng giới mang lại nguồn tài phú khổng lồ."})
];

// 28 KỲ NGỘ CỐT TRUYỆN / BÍ CẢNH ĐỘC BẢN THEO 3 TẦNG CẢNH GIỚI
const STORY_EVENTS = [
  // --- HẠ GIỚI (Phàm -> Trúc Cơ, 10 sự kiện) ---
  { id:"st_ha_1", title:"Hắc Phong Cốc Linh Tuyền", group:"story", once:true, minRealm:0, maxRealm:2,
    text:"Ngươi lạc vào khe núi sương mù, phát hiện một suối nước linh khí trắng xóa nhưng quanh đó có dấu vết yêu thú cấp thấp.",
    choices:[
      {label:"Lặng lẽ tắm linh tuyền tẩy cân phạt tủy", tag:"Căn Cốt", run(E,S){
        if(E.rollLucky(0.75,"Linh Tuyền")){ E.addStat("can_cot",2); E.gainTuvi(Math.round(E.realmNeed()*0.18)); return "Linh tuyền gột rửa tạp chất, gân cốt ngươi rắn chắc hơn hẳn (+2 Căn Cốt)!"; }
        E.addInjury(9); E.gainTuvi(Math.round(E.realmNeed()*0.08)); return "Yêu thú quay về bất ngờ, ngươi bị thương nhẹ nhưng vẫn kịp hấp thụ một phần linh tuyền.";
      }},
      {label:"Đựng đầy hồ lô linh thủy mang về bán", tag:"An Toàn", run(E,S){ E.addStones(85); return "Linh thủy bán rất chạy tại phường thị (+85 Linh Thạch)."; }}
    ]
  },
  { id:"st_ha_2", title:"Phường Thị Nhặt Mót Cổ Ngọc", group:"story", once:true, minRealm:0, maxRealm:2,
    text:"Tại sạp hàng tạp nham ở phường thị, một miếng ngọc bội bám đầy bùn đất bỗng ấm lên khi ngươi đi ngang qua.",
    choices:[
      {label:"Trả 45 Linh Thạch mua đứt không mặc cả", tag:"45 LT", req:S=>S.stones>=45, run(E,S){
        S.stones -= 45;
        if(E.rollLucky(0.68,"Nhặt Mót Cổ Ngọc")){ E.grantArtifact("a_tu_linh_b"); E.addStat("khi_van",1); return "Rửa sạch bùn đất, hóa ra là Tụ Linh Ngọc Bội chân chính (+1 Khí Vận)!"; }
        E.addItem("dan_tulin",2); return "Bên trong ngọc rỗng giấu hai viên Tụ Linh Đan thượng hạng.";
      }},
      {label:"Đứng xem cho vui rồi bỏ đi", tag:"Bỏ Qua", run(E,S){ E.addStat("tam_canh",1); return "Ngươi giữ tâm bình tĩnh không ham lợi nhỏ (+1 Tâm Cảnh)."; }}
    ]
  },
  { id:"st_ha_3", title:"Tán Tu Động Phủ Vô Chủ", group:"story", once:true, minRealm:0, maxRealm:2,
    text:"Mưa lớn làm sạt lở vách núi, lộ ra cửa động phủ của một vị tiền bối Trúc Cơ đã tọa hóa trăm năm.",
    choices:[
      {label:"Bái lễ tiền bối rồi khám xét động phủ", tag:"Khám Phá", run(E,S){
        E.addStones(110); E.addItem("dan_trucco",1); E.addStat("co_duyen",1);
        return "Ngươi hành lễ trang nghiêm rồi thu được 110 Linh Thạch và 1 viên Trúc Cơ Đan!";
      }},
      {label:"Phá trận cưỡng đoạt thạch thất bên trong", tag:"Mạo Hiểm", run(E,S){
        if(E.rollLucky(0.55,"Phá Trận Động Phủ")){ E.addStones(190); E.grantArtifact("a_moc_thu"); return "Trận pháp đã suy yếu, ngươi gom sạch kho báu (+190 LT & Thanh Mộc Hộ Thân Phù)!"; }
        E.addInjury(14); return "Tàn trận kích hoạt bắn ra kiếm khí khiến ngươi bị thương phải tháo chạy.";
      }}
    ]
  },
  { id:"st_ha_4", title:"Thiếu Niên Bị Truy Sát", group:"story", once:true, minRealm:0, maxRealm:3,
    text:"Một thiếu niên áo gấm bị hai tên tán tu đuổi giết chạy ngang chỗ ngươi ẩn tu, cầu xin ra tay cứu mạng.",
    choices:[
      {label:"Xuất thủ tương cứu, đánh đuổi truy binh", tag:"Ân Nhân", run(E,S){
        if(E.rollLucky(0.66 + E.getCombatPower()*0.004,"Cứu Thiếu Niên")){
          E.addRelation("ally", "Lâm Tử Phong", S.realm + 1, "Được ngươi cứu mạng năm xưa");
          E.addStones(90); return "Ngươi đánh lui kẻ địch; thiếu niên ghi tạc ân tình, kết làm Ân Nhân và tặng 90 Linh Thạch!";
        }
        E.addInjury(12); E.addRelation("nemesis","Huyết Ảnh Tán Nhân", S.realm + 1, "Phá hỏng việc truy sát của hắn");
        return "Đối phương quá mạnh khiến ngươi bị thương rút lui, lại kết oán với một tên Túc Địch.";
      }},
      {label:"Ẩn hơi thở đứng nhìn, tránh họa sát thân", tag:"Cẩu Đạo", run(E,S){ E.addStat("tam_canh",1); return "Giới tu tiên tàn khốc, ngươi giữ mạng bình an (+1 Tâm Cảnh)."; }}
    ]
  },
  { id:"st_ha_5", title:"Trận Mưa Linh Vũ Hiếm Có", group:"story", once:true, minRealm:0, maxRealm:2,
    text:"Đêm hạ chí, mây ngũ sắc tụ trên đỉnh núi trút xuống cơn mưa linh khí ngọt mát thấm vào từng lỗ chân lông.",
    choices:[
      {label:"Ngồi giữa trời mưa vận công hấp thụ", tag:"Tu Vi", run(E,S){ E.gainTuvi(Math.round(E.realmNeed()*0.28)); E.addStat("can_cot",1); return "Linh vũ tưới tắm kinh mạch, tu vi tăng vọt (+1 Căn Cốt)!"; }},
      {label:"Bày chậu ngọc hứng lấy Linh Lộ đem nấu trà", tag:"Ngộ Đạo", run(E,S){ E.addItem("dan_ngodao",1); E.addStat("ngo_tinh",1); return "Ngươi luyện thành một bình Ngộ Đạo Linh Trà (+1 Ngộ Tính)."; }}
    ]
  },
  { id:"st_ha_6", title:"Cờ Vây Dưới Tán Tùng", group:"story", once:true, minRealm:1, maxRealm:3,
    text:"Một lão giả râu bạc đang bày tàn cục cờ vây trên bàn đá giữa núi sâu, mời ngươi đi một nước.",
    choices:[
      {label:"Tĩnh tâm suy diễn rồi đặt một quân cờ", tag:"Ngộ Tính", run(E,S){
        if(E.rollLucky(0.65 + (S.stats.ngo_tinh-10)*0.015,"Tàn Cục Cờ Vây")){
          E.addStat("ngo_tinh",2); E.addManualExp(110); return "Lão giả vỗ đùi tán thưởng, chỉ điểm đôi câu khiến ngươi đại ngộ (+2 Ngộ Tính, +110 Lĩnh Ngộ)!";
        }
        E.addStat("tam_canh",1); return "Nước cờ còn non nhưng lão giả khen ngươi giữ được bình tĩnh (+1 Tâm Cảnh).";
      }},
      {label:"Nhún nhường đứng xem lão giả tự đánh", tag:"Bình Ổn", run(E,S){ E.addManualExp(65); return "Quan sát biến hóa của tàn cục cũng giúp công pháp tiến triển (+65 Lĩnh Ngộ)."; }}
    ]
  },
  { id:"st_ha_7", title:"Huyết Lan Nở Trong Hang Dơi", group:"story", once:true, minRealm:1, maxRealm:3,
    text:"Trong hang sâu có ba đóa Huyết Lan trăm năm sắp nở rộ, nhưng bầy Yêu Dơi mắt đỏ đang vây quanh bảo vệ.",
    choices:[
      {label:"Đột kích hái trọn ba đóa Huyết Lan", tag:"Chiến Đấu", run(E,S){
        if(E.rollLucky(0.62 + E.getCombatPower()*0.004,"Hái Huyết Lan")){
          E.addItem("dan_hoixuan",1); E.addItem("dan_trucco",1); return "Ngươi ra tay dứt khoát, thu được Huyết Lan luyện thành Hồi Xuân Đan & Trúc Cơ Đan!";
        }
        E.addInjury(12); return "Bầy yêu dơi phản công dữ dội khiến ngươi trúng thương phải rút ra.";
      }},
      {label:"Chờ bầy dơi đi săn rồi chỉ hái một đóa rìa ngoài", tag:"Cẩn Trọng", run(E,S){ E.addItem("dan_tulin",2); return "An toàn thu được linh thảo chế thành 2 viên Tụ Linh Đan."; }}
    ]
  },
  { id:"st_ha_8", title:"Cổ Kính Soi Tâm Ma", group:"story", once:true, minRealm:1, maxRealm:3,
    text:"Một tấm gương đồng cổ chôn dưới rễ cổ thụ bất ngờ chiếu rọi bóng tối sâu thẳm trong nội tâm ngươi.",
    choices:[
      {label:"Nhìn thẳng vào gương đối mặt chấp niệm", tag:"Tâm Cảnh", run(E,S){
        if(E.rollLucky(0.65 + (S.stats.tam_canh-10)*0.015,"Cổ Kính Soi Tâm")){
          E.addStat("tam_canh",3); S.bottleneck = false; return "Tâm ma tan biến dưới ánh gương, đạo tâm thông suốt (+3 Tâm Cảnh, phá sạch Bình Cảnh)!";
        }
        E.addInjury(8); return "Huyễn ảnh phản phệ làm thần hồn chấn động, ngươi vội đập vỡ cổ kính.";
      }},
      {label:"Phủ vải đen lên gương rồi bán cho thương nhân", tag:"Linh Thạch", run(E,S){ E.addStones(120); return "Kẻ sưu tầm cổ vật vui vẻ trả 120 Linh Thạch cho tấm cổ kính."; }}
    ]
  },
  { id:"st_ha_9", title:"Đan Lô Phát Nổ Ở Tán Tu Tập", group:"story", once:true, minRealm:1, maxRealm:3,
    text:"Một luyện đan sư sơ cấp luyện hỏng lò đan ngay giữa phố, mùi dược hương tràn ngập nhưng lò sắp vỡ tung.",
    choices:[
      {label:"Vận linh lực áp chế hỏa độc cứu lò đan", tag:"Hiệp Nghĩa", run(E,S){
        if(E.rollLucky(0.70,"Cứu Lò Đan")){
          E.addItem("dan_thanh",2); E.addRelation("ally","Dược Trần Tử", S.realm+1, "Giúp áp chế lò đan phát nổ");
          return "Lò đan bình ổn! Luyện đan sư cảm kích tặng 2 Thanh Tâm Giải Độc Đan và kết làm Ân Nhân.";
        }
        E.addToxicity(12); return "Khói đan bốc lên khiến ngươi hít phải không ít đan độc.";
      }},
      {label:"Lùi ra xa quan sát cách kết cấu hỏa trận", tag:"Quan Sát", run(E,S){ E.addStat("ngo_tinh",1); return "Từ sai lầm của người khác, ngươi rút ra bài học quý về vận chuyển linh lực (+1 Ngộ Tính)."; }}
    ]
  },
  { id:"st_ha_10", title:"Tiểu Bí Cảnh Thanh Mộc Mở Cửa", group:"story", once:true, minRealm:1, maxRealm:3,
    text:"Mười năm một lần, tiểu bí cảnh Thanh Mộc mở khe hở trong ba ngày, chỉ cho phép tu sĩ cảnh giới thấp tiến vào.",
    choices:[
      {label:"Tiến sâu vào lõi bí cảnh tranh đoạt cơ duyên", tag:"Bí Cảnh", run(E,S){
        if(E.rollLucky(0.64 + E.getCombatPower()*0.003,"Bí Cảnh Thanh Mộc")){
          E.grantArtifact("a_huyen_giap"); E.gainTuvi(Math.round(E.realmNeed()*0.25));
          return "Ngươi vượt qua khảo nghiệm cổ mộc, đoạt được Huyền Thiết Linh Giáp và đại lượng tu vi!";
        }
        E.addInjury(14); E.addStones(90); return "Gặp đồng đạo đánh lén trong bí cảnh, ngươi mang thương trở ra với chút chiến lợi phẩm.";
      }},
      {label:"Quét sạch linh thảo khu vực ngoại vi", tag:"Ổn Định", run(E,S){ E.addStones(150); E.addItem("dan_tulin",2); return "Thu hoạch đầy túi linh thảo và 150 Linh Thạch bình an trở về."; }}
    ]
  },

  // --- TRUNG GIỚI (Kết Đan -> Hóa Thần, 10 sự kiện) ---
  { id:"st_tr_1", title:"Bí Cảnh Vạn Kiếm Khai Mở", group:"story", once:true, minRealm:3, maxRealm:5,
    text:"Ngàn thanh cổ kiếm đồng loạt rền vang dưới lòng đất, mở ra lối vào Vạn Kiếm Trủng của một kiếm tông đã diệt vong.",
    choices:[
      {label:"Bước lên Kiếm Đài tiếp nhận kiếm ý gột rửa", tag:"Kiếm Ý", run(E,S){
        if(E.rollLucky(0.66,"Vạn Kiếm Trủng")){
          E.grantArtifact("a_thanh_kiem"); E.addStat("can_cot",2); E.addStat("ngo_tinh",1);
          return "Thanh Sương Cổ Kiếm nhận chủ! Kiếm ý rèn luyện thân tâm (+2 Căn Cốt, +1 Ngộ Tính).";
        }
        E.addInjury(16); E.addManualExp(120); return "Kiếm khí quá sắc khiến ngươi trọng thương, nhưng đổi lại lĩnh ngộ công pháp tăng mạnh.";
      }},
      {label:"Thu nhặt mảnh kiếm sắt tinh luyện ngoài rìa", tag:"Linh Thạch", run(E,S){ E.addStones(320); E.addItem("tinh_hoa",2); return "Bán tinh thiết cổ kiếm thu về 320 Linh Thạch cùng 2 Tinh Hoa Tu Sửa."; }}
    ]
  },
  { id:"st_tr_2", title:"Tàn Hồn Cổ Đan Tôn Trong Đá", group:"story", once:true, minRealm:3, maxRealm:5,
    text:"Một tảng linh thạch lớn bất ngờ truyền ra giọng nói già nua — tàn hồn một vị Đan Tôn đề nghị giao dịch tri thức.",
    choices:[
      {label:"Cung cấp 220 Linh Thạch nuôi dưỡng tàn hồn đổi đan phương", tag:"220 LT", req:S=>S.stones>=220, run(E,S){
        S.stones -= 220; E.addItem("dan_ketdan",1); E.addItem("dan_nguyen",1); E.addStat("ngo_tinh",2);
        return "Tàn hồn thỏa nguyện, chỉ điểm bí thuật luyện đan và tặng Kết Kim Đan + Hóa Anh Đan (+2 Ngộ Tính)!";
      }},
      {label:"Đề phòng đoạt xá, phong ấn tảng đá ném xuống vực", tag:"Cảnh Giác", run(E,S){ E.addStat("tam_canh",2); return "Đạo tâm kiên cố không tham lợi mơ hồ (+2 Tâm Cảnh)."; }}
    ]
  },
  { id:"st_tr_3", title:"Hải Vực Giao Long Lột Xác", group:"story", once:true, minRealm:3, maxRealm:5,
    text:"Ngoài Đông Hải nổi sóng thần, một con Giao Long nghìn năm vừa độ kiếp hóa rồng, để lại lớp lân giáp rực sáng.",
    choices:[
      {label:"Mạo hiểm lao xuống đáy biển nhặt Long Lân & Long Huyết", tag:"Mạo Hiểm", run(E,S){
        if(E.rollLucky(0.62 + E.getCombatPower()*0.003,"Giao Long Lột Xác")){
          E.addStat("can_cot",3); E.addStones(380); E.gainTuvi(Math.round(E.realmNeed()*0.22));
          return "Ngươi luyện hóa vài giọt Long Huyết, nhục thân đại tiến (+3 Căn Cốt, +380 Linh Thạch)!";
        }
        E.addInjury(18); return "Hải thú vây tranh Long Lân, ngươi trúng đòn nặng phải bỏ chạy.";
      }},
      {label:"Mượn dư uy thiên lôi ngoài rìa để tôi luyện thần thức", tag:"An Toàn", run(E,S){ E.addStat("tam_canh",2); E.addManualExp(130); return "Dư uy thiên kiếp rèn luyện đạo tâm (+2 Tâm Cảnh, +130 Lĩnh Ngộ)."; }}
    ]
  },
  { id:"st_tr_4", title:"Lục Đạo Luân Hồi Bàn Hư Ảnh", group:"story", once:true, minRealm:3, maxRealm:6,
    text:"Giữa hoang mạc cổ xưa, ảo ảnh Luân Hồi Bàn hiện lên trong nháy mắt, cho phép ngươi nhìn thoáng qua một góc nhân quả.",
    choices:[
      {label:"Dùng 15 năm Thọ Nguyên đổi lấy một lần quán đỉnh ngộ đạo", tag:"-15 Thọ", run(E,S){
        S.lifespanPenalty += 15; E.addStat("ngo_tinh",3); E.addStat("khi_van",2); E.gainTuvi(Math.round(E.realmNeed()*0.30));
        return "Tóc mai điểm bạc nhưng đại đạo sáng tỏ trong tâm (+3 Ngộ Tính, +2 Khí Vận, Tu Vi tăng vọt)!";
      }},
      {label:"Chắp tay chiêm bái, giữ vẹn nguyên thọ nguyên", tag:"Giữ Mình", run(E,S){ E.addStat("co_duyen",2); return "Một tia nhân quả tốt lành quấn lấy thân ngươi (+2 Cơ Duyên)."; }}
    ]
  },
  { id:"st_tr_5", title:"Thiên Hương Tửu Lâu Đấu Tửu Luận Đạo", group:"story", once:true, minRealm:3, maxRealm:5,
    text:"Các chân quân trung giới tụ họp tại Thiên Hương Lâu uống Linh Tuyền Tửu và luận bàn tâm đắc đột phá.",
    choices:[
      {label:"Bỏ 180 Linh Thạch nhập tiệc luận đạo", tag:"180 LT", req:S=>S.stones>=180, run(E,S){
        S.stones -= 180; S.bottleneck = false; E.addManualExp(160); E.addRelation("ally","Thanh Dương Chân Quân", S.realm+1, "Tri kỷ luận đạo tại Thiên Hương Lâu");
        return "Một đêm luận đạo phá tan Bình Cảnh, tăng mạnh lĩnh ngộ và kết giao thêm Ân Nhân!";
      }},
      {label:"Ngồi bàn góc nghe lỏm rồi rời đi", tag:"Tiết Kiệm", run(E,S){ E.addManualExp(70); return "Nghe lỏm được vài câu khẩu quyết hữu ích (+70 Lĩnh Ngộ)."; }}
    ]
  },
  { id:"st_tr_6", title:"Cửu U Hàn Tuyền Kết Băng Liên", group:"story", once:true, minRealm:3, maxRealm:6,
    text:"Dưới khe băng vạn năm, một đóa Cửu Diệp Băng Liên đang tỏa ánh lam lạnh buốt, có thể gột sạch mọi đan độc tích tụ.",
    choices:[
      {label:"Hái Băng Liên luyện hóa ngay tại chỗ", tag:"Thanh Tẩy", run(E,S){
        S.toxicity = 0; S.pillCount = Math.max(0, S.pillCount - 4); E.addStat("can_cot",2);
        return "Hàn khí thanh tẩy toàn thân: xóa sạch Đan Độc, giảm mạnh Kháng Dược và +2 Căn Cốt!";
      }},
      {label:"Phong ấn Băng Liên trong hộp ngọc bán cho đại tông", tag:"Linh Thạch", run(E,S){ E.addStones(480); return "Đại tông môn lập tức xuất 480 Linh Thạch thu mua Băng Liên."; }}
    ]
  },
  { id:"st_tr_7", title:"Huyễn Cảnh Thái Cổ Đấu Pháp", group:"story", once:true, minRealm:4, maxRealm:6,
    text:"Bầu trời trung giới bỗng phản chiếu trận chiến diệt thế thời Thái Cổ, từng đạo pháp tắc hiện rõ như chạm tay tới được.",
    choices:[
      {label:"Ghi nhớ đạo vận chiến đấu khắc vào linh đài", tag:"Chiến Ý", run(E,S){
        if(E.rollLucky(0.68,"Huyễn Cảnh Thái Cổ")){
          S.extraSoftCap = Math.min(12, (S.extraSoftCap||0) + 1); E.addManualExp(190);
          return "Thần hồn dung nhập một tia pháp tắc Thái Cổ (+1 Soft Cap toàn chỉ số, +190 Lĩnh Ngộ)!";
        }
        E.addInjury(14); return "Đạo uy quá nặng khiến thức hải bị chấn thương nhẹ.";
      }},
      {label:"Chỉ xem phần vận khí cơ bản để bảo toàn thần hồn", tag:"An Toàn", run(E,S){ E.gainTuvi(Math.round(E.realmNeed()*0.20)); return "Tu vi lắng đọng tinh thuần hơn đáng kể."; }}
    ]
  },
  { id:"st_tr_8", title:"Cổ Tháp Trấn Ma Nứt Vỡ", group:"story", once:true, minRealm:4, maxRealm:6,
    text:"Tòa cổ tháp chín tầng phong ấn yêu ma bị rung chuyển, một kiện pháp bảo hộ thân thượng cổ bay vút ra ngoài.",
    choices:[
      {label:"Ra tay trấn áp ma khí, thu phục cổ bảo", tag:"Đoạt Bảo", run(E,S){
        if(E.rollLucky(0.60 + E.getCombatPower()*0.003,"Cổ Tháp Trấn Ma")){
          E.grantArtifact("a_kim_chung"); return "Tiếng chuông vang dội đẩy lùi ma khí — Cửu Long Kim Chung quy phục ngươi!";
        }
        E.addInjury(20); E.addRelation("nemesis","Huyết Ma Lão Tổ", S.realm+1, "Bị ngươi cản đường tại Cổ Tháp");
        return "Ma đầu thoát khốn đánh ngươi trọng thương rồi bỏ trốn, trở thành Túc Địch nguy hiểm!";
      }},
      {label:"Cùng quần tu gia cố phong ấn từ xa", tag:"Công Đức", run(E,S){ E.addStat("khi_van",2); E.addStones(260); return "Được các tông môn kính trọng, khí vận tăng tiến (+2 Khí Vận, +260 LT)."; }}
    ]
  },
  { id:"st_tr_9", title:"Đạo Quả Ngộ Đạo Thụ Rụng Xuống", group:"story", once:true, minRealm:4, maxRealm:6,
    text:"Trong một tiểu thế giới vừa tan rã, một cành Ngộ Đạo Cổ Trà Thụ mang đầy hương thơm thần bí rơi xuống ngay trước động phủ ngươi.",
    choices:[
      {label:"Bày trận bảo vệ, luyện hóa thành Pháp Bảo tu luyện", tag:"Pháp Bảo", run(E,S){
        E.grantArtifact("a_ngodao_tra"); return "Ngươi tế luyện thành công Nhánh Ngộ Đạo Cổ Trà Thụ!";
      }},
      {label:"Pha trà uống hết ngay lập tức để đột phá tâm cảnh", tag:"Đốn Ngộ", run(E,S){
        E.addStat("ngo_tinh",3); E.addManualExp(240); return "Hương trà thấm vào thức hải giúp ngươi đại ngộ (+3 Ngộ Tính, +240 Lĩnh Ngộ)!";
      }}
    ]
  },
  { id:"st_tr_10", title:"Thương Hội Tinh Không Tuyển Hộ Vệ", group:"story", once:true, minRealm:3, maxRealm:6,
    text:"Đoàn thuyền bay của Thương Hội cần cao thủ hộ tống vượt qua Hắc Ám Hạp Cốc đầy tinh không đạo tặc.",
    choices:[
      {label:"Nhận lời hộ tống kiếm khoản thù lao lớn", tag:"Thù Lao", run(E,S){
        if(E.rollLucky(0.70 + E.getCombatPower()*0.003,"Hộ Tống Thương Hội")){
          E.addStones(560); E.addItem("dan_tho",1); return "Ngươi chém gọn đám đạo tặc, Thương Hội hậu tạ 560 Linh Thạch và 1 Diên Thọ Linh Quả!";
        }
        E.addInjury(18); E.addStones(180); return "Giao chiến ác liệt khiến ngươi mang thương, chỉ nhận được một phần thù lao.";
      }},
      {label:"Từ chối, ở lại động phủ chuyên tâm tu hành", tag:"Bế Quan", run(E,S){ E.gainTuvi(Math.round(E.realmNeed()*0.15)); return "Bình an tĩnh tu, tu vi tăng ổn định."; }}
    ]
  },

  // --- THƯỢNG GIỚI (Luyện Hư -> Độ Kiếp, 8 sự kiện) ---
  { id:"st_th_1", title:"Hư Không Tàn Giới Của Thái Cổ Đại Đế", group:"story", once:true, minRealm:6, maxRealm:9,
    text:"Xé rách tầng hư không thứ chín, ngươi phát hiện một mảnh tàn giới còn sót lại Đế Khí của một vị Đại Đế đã phi thăng.",
    choices:[
      {label:"Ngồi trên Đế Đài cảm ngộ pháp tắc hỗn độn", tag:"Đế Vận", run(E,S){
        if(E.rollLucky(0.65,"Đế Đài Thái Cổ")){
          S.extraSoftCap = Math.min(14, (S.extraSoftCap||0) + 2); E.addStat("ngo_tinh",3); E.addStat("tam_canh",2);
          return "Đế Khí tẩy lễ toàn thân: +2 Soft Cap vĩnh viễn, +3 Ngộ Tính, +2 Tâm Cảnh!";
        }
        E.addInjury(24); return "Đế uy quá mạnh phản phệ khiến kinh mạch tổn thương nặng.";
      }},
      {label:"Thu gom Tiên Tinh quanh Đế Đài rồi rút lui", tag:"Tài Phú", run(E,S){ E.addStones(1200); E.addItem("dan_tho",1); return "Thu hoạch lượng lớn Tiên Tinh (+1200 LT & 1 Diên Thọ Linh Quả)."; }}
    ]
  },
  { id:"st_th_2", title:"Thái Cực Đạo Đồ Xuất Thế", group:"story", once:true, minRealm:6, maxRealm:9,
    text:"Âm dương nhị khí xoay tròn trên vòm trời thượng giới, một bức Thái Cực Đạo Đồ cổ xưa đang chọn chủ mới.",
    choices:[
      {label:"Lấy bản nguyên dung hợp, thu phục Đạo Đồ", tag:"Chí Bảo", run(E,S){
        if(E.rollLucky(0.62 + (S.stats.tam_canh-20)*0.008,"Thái Cực Đạo Đồ")){
          E.grantArtifact("a_thai_cuc"); return "Âm dương tương sinh, Thái Cực Đạo Đồ hóa thành lưu quang nhập vào tay ngươi!";
        }
        E.addInjury(20); E.gainTuvi(Math.round(E.realmNeed()*0.18)); return "Chưa đủ cơ duyên hàng phục, ngươi chỉ kịp hấp thụ một phần âm dương khí.";
      }},
      {label:"Đứng ngoài chiêm ngưỡng âm dương chuyển hóa", tag:"Ngộ Đạo", run(E,S){ E.addStat("tam_canh",3); E.addManualExp(260); return "Lĩnh ngộ sâu sắc đạo lý cân bằng (+3 Tâm Cảnh, +260 Lĩnh Ngộ)."; }}
    ]
  },
  { id:"st_th_3", title:"Tinh Thần Hải Triều", group:"story", once:true, minRealm:6, maxRealm:9,
    text:"Biển sao ngoài vực đổ xuống tinh quang như thác lũ, ẩn giấu một tòa Tinh Thần Tụ Linh Bàn thời thượng cổ.",
    choices:[
      {label:"Lao vào biển sao đoạt Tinh Thần Bàn", tag:"Pháp Bảo", run(E,S){
        if(E.rollLucky(0.64,"Tinh Thần Hải Triều")){ E.grantArtifact("a_tinh_than"); return "Ngươi vượt qua tinh phong, đoạt lấy Tinh Thần Tụ Linh Bàn!"; }
        E.addInjury(18); E.addStones(650); return "Tinh phong cắt rách đạo bào gây thương tích, nhưng nhặt được khối tinh thạch quý (+650 LT).";
      }},
      {label:"Mượn tinh quang rèn luyện nguyên thần", tag:"Tu Vi", run(E,S){ E.gainTuvi(Math.round(E.realmNeed()*0.26)); return "Nguyên thần sáng rực như sao trời, tu vi tăng tiến mạnh!"; }}
    ]
  },
  { id:"st_th_4", title:"Bất Tử Thần Dược Hiện Hình", group:"story", once:true, minRealm:6, maxRealm:9,
    text:"Một gốc Bất Tử Thần Dược hóa hình tiểu đồng chạy qua động phủ ngươi, để lại mùi thơm kéo dài sinh mệnh.",
    choices:[
      {label:"Bày khốn trận nhẹ nhàng xin vài giọt dược dịch", tag:"Thọ Nguyên", run(E,S){
        S.lifespanBonus += 120; E.addStat("can_cot",2); return "Thần dược cảm thấy ngươi không có sát ý, để lại ba giọt tiên dịch (+120 năm Thọ Nguyên, +2 Căn Cốt)!";
      }},
      {label:"Hô hào phong tỏa cướp trọn gốc Thần Dược", tag:"Nghịch Thiên", run(E,S){
        if(E.rollLucky(0.45,"Cướp Thần Dược")){
          S.lifespanBonus += 260; E.addStat("can_cot",4); E.addRelation("nemesis","Thủ Dược Cổ Thánh", S.realm+1, "Tranh đoạt Bất Tử Thần Dược");
          return "Đoạt được nửa gốc thần dược (+260 năm Thọ, +4 Căn Cốt), nhưng đắc tội một vị Cổ Thánh!";
        }
        E.addInjury(26); return "Thần dược độn không biến mất, cấm chế hộ thân của nó đánh ngươi trọng thương.";
      }}
    ]
  },
  { id:"st_th_5", title:"Đông Hoàng Chung Vang Khắp Cửu Châu", group:"story", once:true, minRealm:7, maxRealm:9,
    text:"Một tiếng chuông cổ chấn động thời không, Đông Hoàng Cổ Chung trong truyền thuyết xuất hiện giữa vết nứt tiên giới.",
    choices:[
      {label:"Chống lại sóng âm diệt thế, vươn tay đoạt Chung", tag:"Tiên Bảo", run(E,S){
        if(E.rollLucky(0.52 + E.getCombatPower()*0.002,"Đông Hoàng Chung")){
          E.grantArtifact("a_dong_hoang"); return "Tiếng chuông thần phục! Đông Hoàng Cổ Chung chính thức nhận ngươi làm chủ!";
        }
        E.addInjury(28); return "Sóng âm đánh nát hộ thể linh quang, ngươi thổ huyết rút lui.";
      }},
      {label:"Ghi nhớ âm luật đại đạo trong tiếng chuông", tag:"Ngộ Đạo", run(E,S){ E.addStat("ngo_tinh",3); E.gainTuvi(Math.round(E.realmNeed()*0.22)); return "Âm luật cổ xưa giúp đạo pháp tinh tiến (+3 Ngộ Tính)."; }}
    ]
  },
  { id:"st_th_6", title:"Mảnh Vỡ Tạo Hóa Ngọc Điệp", group:"story", once:true, minRealm:7, maxRealm:9,
    text:"Khi tham ngộ pháp tắc hư không, một mảnh ngọc tỏa ánh tím mơ hồ trôi tới — tương truyền là Tạo Hóa Ngọc Điệp tàn phiến.",
    choices:[
      {label:"Lấy thần hồn cảm ứng, dung nạp tàn phiến", tag:"Tiên Bảo", run(E,S){
        if(E.rollLucky(0.54 + (S.stats.khi_van-20)*0.008,"Tạo Hóa Ngọc Điệp")){
          E.grantArtifact("a_tao_hoa"); return "Ánh sáng tạo hóa bao phủ thức hải — ngươi thu được Tạo Hóa Ngọc Điệp Tàn Phiến!";
        }
        E.addManualExp(320); return "Mảnh ngọc chỉ lưu lại một đạo tin tức đại đạo rồi tan vào hư không (+320 Lĩnh Ngộ).";
      }},
      {label:"Không cưỡng cầu, chỉ mượn ánh ngọc phá Bình Cảnh", tag:"Phá Cảnh", run(E,S){
        S.bottleneck = false; S.btPity = Math.min(0.24, S.btPity + 0.10); return "Mọi khúc mắc đạo đồ tan biến, Bình Cảnh tự phá và đạo vận đột phá tăng mạnh!";
      }}
    ]
  },
  { id:"st_th_7", title:"Chư Thiên Luận Đạo Hội", group:"story", once:true, minRealm:7, maxRealm:9,
    text:"Ba vị Đại Năng thượng giới mở tọa đàm trên mây trắng, mời các cường giả cùng cảnh giới tới tranh biện đại đạo.",
    choices:[
      {label:"Lên đài tranh biện, chứng minh đạo tâm của mình", tag:"Đại Ngộ", run(E,S){
        if(E.rollLucky(0.68,"Chư Thiên Luận Đạo")){
          E.addStat("ngo_tinh",3); E.addStat("tam_canh",3); E.gainTuvi(Math.round(E.realmNeed()*0.28));
          return "Lời luận đạo của ngươi chấn động tứ tọa (+3 Ngộ Tính, +3 Tâm Cảnh, Tu Vi tăng lớn)!";
        }
        E.addStat("tam_canh",1); E.addManualExp(160); return "Dù chưa thắng thế nhưng mở mang tầm mắt (+1 Tâm Cảnh, +160 Lĩnh Ngộ).";
      }},
      {label:"Trao đổi tài nguyên với các Đại Năng bên lề", tag:"Giao Dịch", run(E,S){ E.addStones(1500); E.addItem("tinh_hoa",3); return "Thu về 1500 Linh Thạch và 3 Tinh Hoa Tu Sửa."; }}
    ]
  },
  { id:"st_th_8", title:"Cánh Cổng Tiên Lộ Hư Ảo", group:"story", once:true, minRealm:8, maxRealm:9,
    text:"Một tia sáng Tiên Giới xuyên qua thiên khung, rọi thẳng lên con đường tu hành phía trước ngươi.",
    choices:[
      {label:"Đắm mình trong Tiên Quang chuẩn bị cho kiếp nạn cuối", tag:"Tiên Vận", run(E,S){
        S.btPillBuff = Math.max(S.btPillBuff, 0.16); S.injury = Math.max(0, S.injury - 40);
        return "Tiên Quang chữa lành thương tổn và ban phúc +16% tỷ lệ Đột Phá lần tới!";
      }},
      {label:"Dùng Tiên Quang tôi luyện Pháp Bảo đang đeo", tag:"Cường Hóa", run(E,S){
        E.repairAllEquipped(100); E.addStat("khi_van",3); return "Toàn bộ Pháp Bảo trang bị phục hồi 100% Độ Bền và sáng rực (+3 Khí Vận)!";
      }}
    ]
  }
];

// 10 KỲ NGỘ NGỮ CẢNH & CHUỖI THU ĐỒ ĐỆ 3 HỒI
const CONTEXT_EVENTS = [
  // Chuỗi Đồ Đệ Hồi 1: Thu Đồ Đệ
  { id:"ctx_disciple_1", title:"Thu Đồ Đệ — Thiếu Niên Cầu Đạo", group:"context", once:true, minRealm:2, maxRealm:8,
    req: S => !S.disciple && !S.vows.includes("thien_sat"),
    text:"Trước cổng động phủ, một thiếu niên tư chất bất phàm quỳ suốt ba ngày đêm dưới mưa, khẩn cầu ngươi thu làm môn hạ.",
    choices:[
      {label:"Thu làm chân truyền, xuất 120 Linh Thạch truyền đạo", tag:"120 LT", req:S=>S.stones>=120, run(E,S){
        S.stones -= 120;
        const loyal = E.rng() < 0.65;
        S.disciple = { name: E.pick(["Lý Thanh Liên","Sở Mặc","Tô Vãn Tình","Diệp Phàm Trần","Mục Vân"]), years:0, stage:1, loyal };
        return `Ngươi thu ${S.disciple.name} làm đồ đệ, dốc lòng chỉ điểm căn cơ. Nhân quả tương lai khó lường...`;
      }},
      {label:"Tặng vài câu khẩu quyết rồi bảo tự đi tìm đường", tag:"Từ Chối", run(E,S){ E.addStat("tam_canh",1); return "Thiếu niên dập đầu tạ ơn rồi rời đi (+1 Tâm Cảnh)."; }}
    ]
  },
  // Chuỗi Đồ Đệ Hồi 2: Đồ Đệ Xuất Sư
  { id:"ctx_disciple_2", title:"Đồ Đệ Xuất Sư Hành Tẩu", group:"context", once:true, minRealm:2, maxRealm:9,
    req: S => S.disciple && S.disciple.stage === 1 && S.disciple.years >= 25,
    text:"Đồ đệ của ngươi tu vi đã có thành tựu, đến trước động phủ xin phép xuống núi lịch luyện tìm cơ duyên đột phá.",
    choices:[
      {label:"Ban thêm đan dược & 100 Linh Thạch làm lộ phí", tag:"Hậu Ái", run(E,S){
        const spend = Math.min(S.stones, 100); S.stones -= spend;
        S.disciple.stage = 2; S.disciple.years = 0;
        if(E.rng() < 0.35) S.disciple.loyal = true;
        return `${S.disciple.name} bái biệt sư tôn lên đường. Hạt giống ân tình đã gieo sâu.`;
      }},
      {label:"Khuyên dặn nghiêm khắc rồi thả cho tự lập", tag:"Nghiêm Sư", run(E,S){
        S.disciple.stage = 2; S.disciple.years = 0;
        return `${S.disciple.name} cúi đầu lĩnh mệnh, bước vào hồng trần tu tiên giới.`;
      }}
    ]
  },
  // Chuỗi Đồ Đệ Hồi 3: Báo Ân hoặc Khi Sư Diệt Tổ
  { id:"ctx_disciple_3", title:"Đồ Đệ Trở Về — Nhân Quả Thành Hình", group:"context", once:true, minRealm:3, maxRealm:9,
    req: S => S.disciple && S.disciple.stage === 2 && S.disciple.years >= 40,
    text:"Nhiều thập kỷ trôi qua, một đạo độn quang kinh thiên hạ xuống trước động phủ — chính là đồ đệ năm xưa đã trở thành cường giả một phương!",
    choices:[
      {label:"Mở đại trận nghênh đón đồ đệ", tag:"Nhân Quả", run(E,S){
        const d = S.disciple; d.stage = 3;
        if(d.loyal){
          E.addStones(500 + S.realm * 140);
          E.addItem("dan_tho", 1);
          E.addRelation("ally", d.name + " (Đồ Đệ)", S.realm + 1, "Trung thành báo ân sư tôn");
          return `${d.name} quỳ gối dâng lên Diên Thọ Linh Quả cùng hậu lễ báo ân (+${500+S.realm*140} LT) và thề hộ đạo cho ngươi!`;
        } else {
          E.addRelation("nemesis", d.name + " (Phản Đồ)", S.realm + 1, "Khi sư diệt tổ, mưu đoạt động phủ");
          if(E.rollLucky(0.55 + E.getCombatPower()*0.004,"Trấn Áp Phản Đồ")){
            E.addStones(420); return `${d.name} lộ nguyên hình Khi Sư Diệt Tổ! Ngươi kịp ra tay trọng thương phản đồ, đoạt lại 420 Linh Thạch.`;
          }
          E.addInjury(26); S.stones = Math.max(0, Math.round(S.stones * 0.75));
          return `${d.name} bất ngờ đánh lén Khi Sư Diệt Tổ! Ngươi trọng thương và bị cướp mất một phần Linh Thạch.`;
        }
      }}
    ]
  },
  // Phàm Thai Vô Căn nghịch thiên
  { id:"ctx_pham_thai", title:"Nghịch Thiên Thể Tu — Phá Xiềng Phàm Thai", group:"context", once:true, minRealm:0, maxRealm:4,
    req: S => S.rootId === "pham_thai",
    text:"Một vị lão thể tu ẩn thế nhìn ra ngươi là Phàm Thai Vô Căn nhưng vẫn kiên trì tu đạo, bèn cười lớn truyền cho bí pháp rèn gân cốt lấy lực phá đạo!",
    choices:[
      {label:"Chịu đựng nỗi đau lột xác, tu luyện Nghịch Thiên Thể Thuật", tag:"Độc Bản Phàm Thai", run(E,S){
        E.addStat("can_cot",5); E.addStat("tam_canh",3); S.extraSoftCap = Math.min(12,(S.extraSoftCap||0)+2);
        return "Gân cốt tái sinh! Ngươi bù đắp được thiếu hụt thiên phú (+5 Căn Cốt, +3 Tâm Cảnh, +2 Soft Cap)!";
      }}
    ]
  },
  // Sự kiện khi dính Đạo Thương nặng
  { id:"ctx_injury_heal", title:"Lão Y Tiên Trong Thôn Hoang", group:"context", once:true, minRealm:1, maxRealm:8,
    req: S => S.injury >= 35,
    text:"Thấy ngươi mang Đạo Thương trầm trọng lê bước qua núi hoang, một lão nhân hái thuốc mắt sáng như sao đề nghị châm cứu trị thương.",
    choices:[
      {label:"Trả 100 Linh Thạch nhờ lão y tiên cứu chữa", tag:"100 LT", req:S=>S.stones>=100, run(E,S){
        S.stones -= 100; S.injury = 0; E.addStat("can_cot",1);
        return "Bảy mũi ngân châm hạ xuống, toàn bộ Đạo Thương tan biến hoàn toàn (+1 Căn Cốt)!";
      }},
      {label:"Xin một thang thảo dược cầm cự", tag:"Miễn Phí", run(E,S){
        S.injury = Math.max(0, S.injury - 22); return "Đạo Thương thuyên giảm đáng kể (-22 Đạo Thương).";
      }}
    ]
  },
  // Sự kiện khi bật Lời Thề Vô Đan
  { id:"ctx_vow_vodan", title:"Đạo Tâm Thuần Tịnh — Không Mượn Ngoại Dược", group:"context", once:true, minRealm:2, maxRealm:8,
    req: S => S.vows.includes("vo_dan"),
    text:"Vì cả đời không dính một hạt tạp đan, kinh mạch ngươi trong suốt như pha lê, đột nhiên tự sinh cộng hưởng với thiên địa!",
    choices:[
      {label:"Thuận thế rèn luyện kinh mạch thuần khiết", tag:"Khổ Hạnh", run(E,S){
        S.extraSoftCap = Math.min(12,(S.extraSoftCap||0)+2); E.addStat("can_cot",3); E.gainTuvi(Math.round(E.realmNeed()*0.25));
        return "Vô Đan Chi Đạo hiển uy: +2 Soft Cap, +3 Căn Cốt và Tu Vi tinh thuần tăng mạnh!";
      }}
    ]
  },
  // Sự kiện khi đang cầm Pháp Bảo Cam/Đỏ
  { id:"ctx_high_art", title:"Bảo Quang Xung Thiên — Cường Giả Dòm Ngó", group:"context", once:true, minRealm:3, maxRealm:9,
    req: S => {
      const d = S.equipped.defense, c = S.equipped.cultivate;
      const check = a => a && ["orange","red"].includes((TTTK.getById(TTTK.ARTIFACTS,a.id)||{}).rarity);
      return check(d) || check(c);
    },
    text:"Khí tức Pháp Bảo tuyệt thế trên người ngươi bị một vị tán tu lão quái phát giác, hắn chặn đường đòi trao đổi hoặc tỷ thí!",
    choices:[
      {label:"Lấy bảo uy áp ngược lại, đánh một trận định thắng bại", tag:"Quyết Đấu", run(E,S){
        if(E.rollLucky(0.62 + E.getCombatPower()*0.004,"Hộ Bảo Quyết Đấu")){
          E.addStones(550); E.addStat("tam_canh",2); return "Ngươi đánh lui lão quái, đoạt túi trữ vật (+550 LT, +2 Tâm Cảnh)!";
        }
        E.damageArtifact("defense", 22); E.addInjury(16); return "Trận chiến ác liệt khiến Pháp Bảo sứt mẻ và ngươi bị thương nhẹ, nhưng vẫn giữ được chí bảo.";
      }},
      {label:"Phá không độn tẩu, không dây dưa", tag:"Rút Lui", run(E,S){ E.addStat("khi_van",1); return "Ngươi mượn địa hình thoát thân an toàn (+1 Khí Vận)."; }}
    ]
  },
  // Sự kiện khi kẹt Bình Cảnh lâu
  { id:"ctx_bottleneck", title:"Đốn Ngộ Dưới Thác Nước Ngàn Thước", group:"context", once:true, minRealm:1, maxRealm:8,
    req: S => S.bottleneck,
    text:"Bình Cảnh giam cầm ngươi đã lâu; đứng dưới thác nước ầm ầm đổ xuống, âm thanh đại đạo bỗng vang lên rõ mồn một.",
    choices:[
      {label:"Ngồi dưới dòng thác đánh tan xiềng xích Bình Cảnh", tag:"Phá Bình Cảnh", run(E,S){
        S.bottleneck = false; S.btPity = Math.min(0.24, S.btPity + 0.08); E.addStat("ngo_tinh",1);
        return "Bình Cảnh vỡ vụn! Tâm thần khoan khoái (+1 Ngộ Tính, +8% Đạo Vận đột phá)!";
      }}
    ]
  },
  // Sự kiện khi bật Khổ Hạnh Bần Hàn
  { id:"ctx_vow_poor", title:"Hàn Môn Quật Khởi — Tự Lực Khai Mạch", group:"context", once:true, minRealm:1, maxRealm:7,
    req: S => S.vows.includes("ban_han"),
    text:"Cảnh nghèo túng buộc ngươi phải tự nghiên cứu cách dẫn linh khí không cần linh thạch, vô tình ngộ ra một tia bản nguyên tự nhiên.",
    choices:[
      {label:"Khắc sâu pháp môn khổ tu vào tâm khảm", tag:"Khổ Hạnh", run(E,S){
        E.addStat("tam_canh",3); E.addManualExp(180); return "Nghịch cảnh rèn người (+3 Tâm Cảnh, +180 Lĩnh Ngộ)!";
      }}
    ]
  },
  // Kỳ Ngộ Tông Môn Đại Bỉ (tuần hoàn mỗi 35 năm)
  { id:"ctx_sect_tourney", title:"Tông Môn Đại Bỉ — Luận Kiếm Tranh Phong", group:"context", cooldown:35, minRealm:1, maxRealm:9,
    req: S => !!S.sect,
    text:"Tông Môn mở Đại Bỉ mười năm một lần, đệ tử các phong tề tựu tranh đoạt thứ hạng và bảo vật ban thưởng!",
    choices:[
      {label:"Đăng đài tỷ thí tranh ngôi đầu bảng", tag:"Đại Bỉ", run(E,S){
        if(E.rollLucky(0.58 + E.getCombatPower()*0.003, "Tông Môn Đại Bỉ")){
          const ch = 80 + S.realm * 25;
          const st = 120 + S.realm * 65;
          S.sect.contrib += ch; E.addStones(st); E.addManualExp(110); E.addSkillExp(95);
          return `Ngươi áp đảo quần hùng đoạt hạng Nhất! Nhận +${ch} Cống Hiến, +${st} LT & đại tăng Lĩnh Ngộ!`;
        }
        S.sect.contrib += 30; E.addInjury(8); E.addSkillExp(60);
        return "Dừng bước ở bán kết, dính thương nhẹ nhưng vẫn nhận +30 Cống Hiến & +60 Lĩnh Ngộ Võ Kỹ.";
      }},
      {label:"Ngồi dưới đài quan chiến học hỏi chiêu thức", tag:"An Toàn", run(E,S){
        E.addManualExp(70); E.addSkillExp(70); S.sect.contrib += 15;
        return "Quan sát cao thủ tỷ thí giúp lĩnh ngộ Công Pháp & Võ Kỹ đều tăng (+15 Cống Hiến).";
      }}
    ]
  },
  // Kỳ Ngộ Ma Đạo Tập Kích Tông Môn (tuần hoàn mỗi 45 năm)
  { id:"ctx_sect_raid", title:"Cường Địch Tập Kích Sơn Môn!", group:"context", cooldown:45, minRealm:2, maxRealm:9,
    req: S => !!S.sect,
    text:"Hộ sơn đại trận rung chuyển dữ dội — một nhóm cao thủ Ma Đạo đang vây công sơn môn, trưởng lão phát lệnh hiệu triệu toàn tông ứng chiến!",
    choices:[
      {label:"Xông lên tuyến đầu hộ tông diệt địch!", tag:"Đấu Pháp", run(E,S){
        S.sect.contrib += 95 + S.realm * 20;
        E.startCombat("Ma Đạo Tiên Phong", Math.min(9, S.realm + 1), null, "Hộ Tông Diệt Ma");
        return "Ngươi dẫn đầu đệ tử xông ra nghênh chiến (+Cống Hiến lớn), bước vào Đấu Pháp trực diện!";
      }},
      {label:"Hỗ trợ tiếp tế đan dược & gia cố hộ sơn đại trận", tag:"Hậu Cần", run(E,S){
        S.sect.contrib += 45; E.addStones(80 + S.realm * 30);
        return "Đại trận đứng vững đẩy lui ma đạo! Ngươi nhận +45 Cống Hiến và thưởng Linh Thạch.";
      }}
    ]
  },
  // Kỳ Ngộ Cùng Đạo Lữ Khám Phá Bí Cảnh (tuần hoàn mỗi 38 năm)
  { id:"ctx_partner_realm", title:"Cùng Đạo Lữ Khám Phá Cổ Bí Cảnh", group:"context", cooldown:38, minRealm:1, maxRealm:9,
    req: S => !!S.partner,
    text:"Đạo Lữ của ngươi phát hiện một tòa tiểu bí cảnh ẩn giấu sau thác nước, rủ ngươi đồng hành vào trong tìm kiếm cơ duyên.",
    choices:[
      {label:"Cùng Đạo Lữ song kiếm hợp bích tiến sâu vào lõi bí cảnh", tag:"Song Hành", run(E,S){
        if(E.rollLucky(0.72 + E.getCombatPower()*0.002, "Bí Cảnh Đạo Lữ")){
          const st = 150 + S.realm * 80;
          E.addStones(st); E.gainTuvi(Math.round(E.realmNeed()*0.22));
          S.materials.herb = (S.materials.herb || 0) + 2; S.materials.ore = (S.materials.ore || 0) + 1;
          return `Hai người tâm ý tương thông phá giải cấm chế! Thu +${st} LT, +2 Linh Thảo, +1 Tinh Thiết & đại tăng Tu Vi!`;
        }
        E.addInjury(10); E.gainTuvi(Math.round(E.realmNeed()*0.10));
        return "Gặp thú dữ trấn giữ, hai người yểm trợ nhau rút lui an toàn với chút thu hoạch.";
      }},
      {label:"Dạo bước ngắm cảnh, thu hái linh thảo ngoài rìa", tag:"Lãng Mạn", run(E,S){
        S.materials.herb = (S.materials.herb || 0) + 3; E.addStat("tam_canh", 1);
        return "Tâm tình thư thái bên Đạo Lữ (+1 Tâm Cảnh, +3 Linh Thảo).";
      }}
    ]
  },
  // Kỳ Ngộ Hộ Pháp Đạo Lữ Độ Kiếp (độc bản 1 lần)
  { id:"ctx_partner_trib", title:"Hộ Pháp Đạo Lữ Độ Kiếp", group:"context", once:true, minRealm:2, maxRealm:9,
    req: S => !!S.partner,
    text:"Đạo Lữ của ngươi chạm tới bình cảnh đại đột phá, thiên kiếp sắp giáng xuống, cần ngươi bày trận hộ pháp ngăn kẻ gian quấy phá.",
    choices:[
      {label:"Toàn lực bày trận hộ pháp & chia sẻ linh lực", tag:"Hộ Pháp", run(E,S){
        E.addStat("tam_canh", 2); E.addStat("khi_van", 2);
        S.partner.realm = Math.min(9, (S.partner.realm || S.realm) + 1);
        E.gainTuvi(Math.round(E.realmNeed()*0.18));
        return `Đạo Lữ độ kiếp thành công! Nhân quả tương liên giúp ngươi cảm ngộ thiên kiếp (+2 Tâm Cảnh, +2 Khí Vận & Tu Vi tăng mạnh)!`;
      }}
    ]
  },
  // Sự kiện khi có Thiên Phú Đỏ
  { id:"ctx_red_talent", title:"Thiên Địa Cảm Ứng — Dị Tượng Hàng Lâm", group:"context", once:true, minRealm:2, maxRealm:9,
    req: S => S.talents.some(id => (TTTK.getById(TTTK.TALENTS,id)||{}).rarity === "red"),
    text:"Thiên phú nghịch thiên trên người ngươi khiến mây tím kéo dài ba ngàn dặm, một tia Thiên Đạo Khí Vận tự động hội tụ.",
    choices:[
      {label:"Hấp thụ Thiên Đạo Khí Vận tẩy luyện căn cơ", tag:"Dị Tượng", run(E,S){
        E.addStat("khi_van",2); E.addStat("co_duyen",2); E.gainTuvi(Math.round(E.realmNeed()*0.22));
        return "Dị tượng tiêu tan, khí vận quanh thân ngươi càng thêm rực rỡ (+2 Khí Vận, +2 Cơ Duyên)!";
      }}
    ]
  }
];

// 6 KỲ NGỘ ĐẶC THÙ THIÊN THỜI (mỗi chu kỳ Thiên Thời nổ tối đa 1 lần)
const ERA_EVENTS = [
  { id:"era_thai_binh", era:"thai_binh", title:"Thịnh Hội Giao Lưu Tu Tiên Giới", group:"era", minRealm:0, maxRealm:9,
    text:"Giữa thời Thái Bình Thịnh Thế, các tông môn mở hội giao lưu, giá đan dược và bí tịch giảm mạnh.",
    choices:[
      {label:"Mua 1 Ngộ Đạo Linh Trà với giá ưu đãi 90 LT", tag:"90 LT", req:S=>S.stones>=90, run(E,S){ S.stones-=90; E.addItem("dan_ngodao",1); E.addStat("co_duyen",1); return "Thu được Ngộ Đạo Linh Trà giá hời (+1 Cơ Duyên)!"; }},
      {label:"Tham gia trao đổi tâm đắc miễn phí", tag:"Luận Đạo", run(E,S){ E.addManualExp(90); return "Học hỏi được nhiều kinh nghiệm quý (+90 Lĩnh Ngộ)."; }}
    ]
  },
  { id:"era_trieu_tich", era:"trieu_tich", title:"Mỏ Linh Thạch Mới Trồi Lên", group:"era", minRealm:0, maxRealm:9,
    text:"Linh Khí Triều Tịch đẩy một mạch linh khoáng ẩn sâu lên mặt đất, nhiều tu sĩ đang kéo tới tranh đoạt.",
    choices:[
      {label:"Tranh đoạt lõi linh khoáng", tag:"Tranh Đoạt", run(E,S){
        if(E.rollLucky(0.60 + E.getCombatPower()*0.004,"Tranh Linh Khoáng")){
          const st = 180 + S.realm * 110; E.addStones(st); return `Ngươi chiếm được vị trí tốt, khai thác trọn ${st} Linh Thạch!`;
        }
        E.addInjury(14); E.addStones(60); return "Xảy ra hỗn chiến, ngươi bị thương nhẹ nhưng vẫn gom được 60 Linh Thạch.";
      }},
      {label:"Mượn linh khí trào dâng bên ngoài để đả tọa", tag:"Tu Luyện", run(E,S){ E.gainTuvi(Math.round(E.realmNeed()*0.24)); return "Linh khí dày đặc giúp tu vi tăng vọt!"; }}
    ]
  },
  { id:"era_mat_phap", era:"mat_phap", title:"Phường Thị Khan Hiếm Thời Mạt Pháp", group:"era", minRealm:0, maxRealm:9,
    text:"Kỷ nguyên Mạt Pháp khiến linh khí khô kiệt, một đại gia tộc đang rao mua đan dược với giá cực cao.",
    choices:[
      {label:"Tĩnh tâm rèn đạo tâm giữa thời khắc gian khó", tag:"Rèn Tâm", run(E,S){ E.addStat("tam_canh",2); E.addManualExp(110); return "Trong nghịch cảnh, đạo tâm càng vững (+2 Tâm Cảnh, +110 Lĩnh Ngộ)."; }},
      {label:"Đào bới tàn tích cổ tìm linh thạch sót lại", tag:"Tìm Tòi", run(E,S){ const st=120+S.realm*70; E.addStones(st); return `Tìm được hũ linh thạch cổ (+${st} Linh Thạch).`; }}
    ]
  },
  { id:"era_yeu_trieu", era:"yeu_trieu", title:"Săn Lùng Yêu Vương Trong Đại Triều", group:"era", minRealm:1, maxRealm:9,
    text:"Yêu Thú Đại Triều tràn qua biên cảnh, một đầu Yêu Vương bị thương đang ẩn náu gần dãy núi của ngươi.",
    choices:[
      {label:"Ra tay săn Yêu Vương đoạt Yêu Hạch thượng hạng", tag:"Săn Thú", run(E,S){
        if(E.rollLucky(0.62 + E.getCombatPower()*0.004,"Săn Yêu Vương")){
          const st = 220 + S.realm * 120; E.addStones(st); E.addItem("dan_hoixuan",1);
          return `Chém hạ Yêu Vương! Bán Yêu Hạch thu ${st} Linh Thạch và luyện được Hồi Xuân Đan!`;
        }
        E.addInjury(18); return "Yêu Vương phản đòn dữ dội trước lúc chết khiến ngươi trúng thương nặng.";
      }},
      {label:"Gia cố trận pháp động phủ án binh bất động", tag:"Phòng Thủ", run(E,S){ E.addStat("tam_canh",1); return "An toàn vượt qua làn sóng yêu thú (+1 Tâm Cảnh)."; }}
    ]
  },
  { id:"era_bao_loan", era:"bao_loan", title:"Vết Nứt Thiên Phạt Giáng Thế", group:"era", minRealm:2, maxRealm:9,
    text:"Thiên Đạo Bạo Loạn tạo ra một khe sét tím lơ lửng giữa không trung, ai dám lại gần có thể tôi luyện nhục thân.",
    choices:[
      {label:"Dẫn một tia tàn lôi rèn luyện thân thể", tag:"Tôi Luyện", run(E,S){
        if(E.rollLucky(0.60 + (S.stats.can_cot-12)*0.01,"Dẫn Tàn Lôi")){
          E.addStat("can_cot",3); E.gainTuvi(Math.round(E.realmNeed()*0.20)); return "Tàn lôi tôi luyện gân cốt đại thành (+3 Căn Cốt)!";
        }
        E.addInjury(18); return "Lôi lực mất kiểm soát gây thương tổn không nhỏ.";
      }},
      {label:"Thu thập Lôi Kích Mộc bên dưới làm vật liệu", tag:"An Toàn", run(E,S){ E.addItem("tinh_hoa",2); E.addStones(120); return "Thu được Lôi Kích Mộc chế thành 2 Tinh Hoa Tu Sửa và 120 Linh Thạch."; }}
    ]
  },
  { id:"era_hong_mong", era:"hong_mong", title:"Tử Khí Đông Lai — Hồng Mông Tẩy Lễ", group:"era", minRealm:0, maxRealm:9,
    text:"Kỷ nguyên Hồng Mông Sơ Khai rải xuống một dải Tử Khí nguyên thủy, vạn vật tranh nhau hấp thụ.",
    choices:[
      {label:"Toàn lực vận công hút trọn một tia Tử Khí", tag:"Đại Cơ Duyên", run(E,S){
        E.gainTuvi(Math.round(E.realmNeed()*0.32)); E.addStat("khi_van",2); E.addManualExp(140);
        return "Tử Khí nhập thể, tu vi bùng nổ (+2 Khí Vận, +140 Lĩnh Ngộ)!";
      }}
    ]
  }
];

// 12 THẾ SỰ TUẦN HOÀN (Có Cooldown 28-55 năm & chặn lặp 10 sự kiện gần nhất)
const WORLD_EVENTS = [
  { id:"w_herb_field", title:"Thung Lũng Linh Thảo Dã Ngoại", group:"world", cooldown:32, minRealm:0, maxRealm:9,
    text:"Trong lúc du ngoạn, ngươi bắt gặp một mảnh vườn linh thảo mọc hoang tỏa mùi thơm ngát.",
    choices:[
      {label:"Thu hoạch luyện thành linh đan", tag:"Đan Dược", run(E,S){ E.addItem(S.realm>=3?"dan_hoixuan":"dan_tulin",1); E.addItem("dan_thanh",1); return "Thu hoạch dồi dào, luyện được đan dược dự phòng!"; }},
      {label:"Đào cả gốc đem bán tại phường thị", tag:"Linh Thạch", run(E,S){ const st=70+S.realm*55; E.addStones(st); return `Bán toàn bộ linh thảo thu về ${st} Linh Thạch.`; }}
    ]
  },
  { id:"w_old_ruin", title:"Tàn Tích Cổ Trận", group:"world", cooldown:36, minRealm:1, maxRealm:9,
    text:"Một tòa cổ trận bán hủy hiện ra giữa sương mù, trận nhãn vẫn lấp lánh ánh sáng linh bảo.",
    choices:[
      {label:"Thử giải trận lấy vật phẩm tại trận nhãn", tag:"Giải Trận", run(E,S){
        if(E.rollLucky(0.65 + (S.stats.ngo_tinh-10)*0.01,"Giải Cổ Trận")){
          const st=110+S.realm*80; E.addStones(st); E.addItem("tinh_hoa",1); return `Phá trận thành công! Thu được ${st} Linh Thạch và 1 Tinh Hoa Tu Sửa.`;
        }
        E.addInjury(11); return "Trận pháp phản kích khiến ngươi bị thương nhẹ phải lui bước.";
      }},
      {label:"Ghi chép trận văn bên ngoài tăng ngộ tính", tag:"An Toàn", run(E,S){ E.addManualExp(85); return "Nghiên cứu cổ trận văn giúp lĩnh ngộ công pháp tăng (+85 Lĩnh Ngộ)."; }}
    ]
  },
  { id:"w_duel_invite", title:"Đồng Đạo Khiêu Chiến Tỷ Thí", group:"world", cooldown:34, minRealm:1, maxRealm:9,
    text:"Một tu sĩ cùng cảnh giới nghe danh ngươi bèn gửi chiến thư mời tỷ thí luận bàn võ đạo.",
    choices:[
      {label:"Nhận lời tỷ thí phân cao thấp", tag:"Tỷ Thí", run(E,S){
        if(E.rollLucky(0.62 + E.getCombatPower()*0.004,"Tỷ Thí Đồng Đạo")){
          const st=95+S.realm*65; E.addStones(st); E.addManualExp(95); return `Ngươi thắng đẹp! Đối phương tâm phục tặng ${st} Linh Thạch (+95 Lĩnh Ngộ).`;
        }
        E.addInjury(10); E.addStat("tam_canh",1); return "Thất thủ đôi chiêu mang thương nhẹ, nhưng học thêm kinh nghiệm thực chiến (+1 Tâm Cảnh).";
      }},
      {label:"Khéo léo cáo bận đang bế quan", tag:"Tránh Chiến", run(E,S){ E.gainTuvi(Math.round(E.realmNeed()*0.07)); return "Tránh thị phi, chuyên tâm tích lũy tu vi."; }}
    ]
  },
  { id:"w_spirit_vein", title:"Phát Hiện Chi Nhánh Linh Mạch", group:"world", cooldown:40, minRealm:0, maxRealm:9,
    text:"Đào sâu dưới lòng động phủ, ngươi vô tình chạm trúng một nhánh tiểu linh mạch chưa ai biết.",
    choices:[
      {label:"Lập tức bế quan hấp thụ sạch nhánh linh mạch", tag:"Tu Vi", run(E,S){ E.gainTuvi(Math.round(E.realmNeed()*0.22)); return "Linh khí cuồn cuộn đổ vào đan điền, tu vi tăng tiến rõ rệt!"; }},
      {label:"Đóng gói kết tinh thành Linh Thạch dự trữ", tag:"Linh Thạch", run(E,S){ const st=115+S.realm*75; E.addStones(st); return `Kết tinh được ${st} Linh Thạch tinh thuần.`; }}
    ]
  },
  { id:"w_wandering_monk", title:"Du Phương Cao Nhân Thuyết Pháp", group:"world", cooldown:38, minRealm:0, maxRealm:9,
    text:"Một vị du phương cao nhân ghé ngang trà quán thuyết giảng về đạo lý âm dương và tâm cảnh tu hành.",
    choices:[
      {label:"Kính trà lắng nghe suốt ba canh giờ", tag:"Ngộ Đạo", run(E,S){ E.addStat("tam_canh",1); E.addManualExp(100); return "Lòng nhẹ nhõm thanh tịnh (+1 Tâm Cảnh, +100 Lĩnh Ngộ)."; }},
      {label:"Thỉnh giáo cách hóa giải Đan Độc & Đạo Thương", tag:"Hồi Phục", run(E,S){ S.toxicity=Math.max(0,S.toxicity-18); S.injury=Math.max(0,S.injury-16); return "Cao nhân chỉ điểm pháp môn điều tức (-18 Đan Độc, -16 Đạo Thương)."; }}
    ]
  },
  { id:"w_meteor_iron", title:"Thiên Ngoại Vẫn Thiết Rơi Xuống", group:"world", cooldown:45, minRealm:2, maxRealm:9,
    text:"Một ngôi sao băng xé ngang trời đêm rơi xuống dãy núi gần đó, để lại khối Thiên Ngoại Vẫn Thiết nóng rực.",
    choices:[
      {label:"Luyện hóa Vẫn Thiết gia cố Pháp Bảo", tag:"Tu Sửa", run(E,S){ E.repairAllEquipped(45); E.addItem("tinh_hoa",1); return "Pháp Bảo hấp thụ tinh hoa vẫn thiết (+45 Độ Bền & +1 Tinh Hoa Tu Sửa)!"; }},
      {label:"Bán khối Vẫn Thiết cho Luyện Khí Tông", tag:"Linh Thạch", run(E,S){ const st=150+S.realm*90; E.addStones(st); return `Luyện Khí Tông mua ngay với giá ${st} Linh Thạch.`; }}
    ]
  },
  { id:"w_bounty_hunt", title:"Tiên Minh Treo Thưởng Ma Tu", group:"world", cooldown:42, minRealm:2, maxRealm:9,
    text:"Bảng cáo thị Tiên Minh treo thưởng hậu hĩnh cho ai tiêu diệt tên Ma Tu đang lẩn trốn trong vùng.",
    choices:[
      {label:"Nhận bảng truy nã lên đường trừ ma", tag:"Truy Nã", run(E,S){
        if(E.rollLucky(0.60 + E.getCombatPower()*0.004,"Trừ Ma Tiên Minh")){
          const st=170+S.realm*95; E.addStones(st); E.addStat("khi_van",1); return `Chém hạ Ma Tu! Lĩnh thưởng ${st} Linh Thạch (+1 Khí Vận).`;
        }
        E.addInjury(16); E.addRelation("nemesis","U Minh Ma Sát", S.realm+1, "Truy sát bất thành");
        return "Ma Tu quá gian xảo, ngươi trúng độc thủ bị thương và kết thêm Túc Địch.";
      }},
      {label:"Làm ngơ, không xen vào ân oán Tiên Minh", tag:"Bỏ Qua", run(E,S){ return "Ngươi tiếp tục hành trình tu luyện bình lặng."; }}
    ]
  },
  { id:"w_tea_ceremony", title:"Trà Hội Tán Tu", group:"world", cooldown:35, minRealm:0, maxRealm:7,
    text:"Vài vị tán tu hảo hữu mở tiệc trà nhỏ trao đổi tin tức bí cảnh và đan dược.",
    choices:[
      {label:"Góp 50 LT đổi lấy 1 bình Ngộ Đạo Linh Trà", tag:"50 LT", req:S=>S.stones>=50, run(E,S){ S.stones-=50; E.addItem("dan_ngodao",1); return "Đổi được Ngộ Đạo Linh Trà chất lượng tốt."; }},
      {label:"Trò chuyện kết giao duyên lành", tag:"Giao Hảo", run(E,S){
        if(!S.vows.includes("thien_sat") && E.rng() < 0.35){
          E.addRelation("ally", E.pick(["Bạch Vân Đạo Nhân","Hàn Sương Tiên Tử","Trần Mặc"]), S.realm, "Kết giao tại Trà Hội Tán Tu");
          return "Tâm đầu ý hợp, ngươi kết thêm một vị Ân Nhân đồng đạo!";
        }
        E.addStat("co_duyen",1); return "Nghe thêm nhiều chuyện lạ tu tiên giới (+1 Cơ Duyên).";
      }}
    ]
  },
  { id:"w_broken_sword", title:"Xác Tu Sĩ Dưới Vực Sâu", group:"world", cooldown:48, minRealm:1, maxRealm:9,
    text:"Dưới đáy khe đá có một bộ hài cốt mặc đạo bào đã mục nát, bên cạnh còn sót chiếc túi trữ vật cũ.",
    choices:[
      {label:"Chôn cất tử tế rồi mới mở túi trữ vật", tag:"Nhân Nghĩa", run(E,S){
        const st=90+S.realm*70; E.addStones(st); E.addStat("khi_van",1);
        if(E.rng()<0.45) E.addItem(S.realm>=3?"dan_ketdan":"dan_trucco",1);
        return `Ngươi đắp mộ cho người đã khuất, thu được ${st} Linh Thạch và tâm an khí thuận (+1 Khí Vận).`;
      }},
      {label:"Nhanh tay giật túi trữ vật rồi rời đi ngay", tag:"Vội Vã", run(E,S){
        const st=120+S.realm*75; E.addStones(st); return `Lấy nhanh được ${st} Linh Thạch rồi rút đi.`;
      }}
    ]
  },
  { id:"w_beast_egg", title:"Trứng Linh Thú Vô Chủ", group:"world", cooldown:50, minRealm:1, maxRealm:8,
    text:"Trong hốc cây cổ thụ có một quả trứng linh thú tỏa hào quang nhàn nhạt, không thấy thú mẹ đâu.",
    choices:[
      {label:"Bán cho Ngự Thú Tông kiếm một món lớn", tag:"Linh Thạch", run(E,S){ const st=140+S.realm*85; E.addStones(st); return `Ngự Thú Tông vui mừng thu mua với giá ${st} Linh Thạch.`; }},
      {label:"Hấp thụ linh khí tinh thuần từ quả trứng", tag:"Tu Vi", run(E,S){ E.gainTuvi(Math.round(E.realmNeed()*0.18)); E.addStat("can_cot",1); return "Tinh hoa linh thú bồi bổ gân cốt (+1 Căn Cốt)!"; }}
    ]
  },
  { id:"w_dream_dao", title:"Giấc Mộng Nam Kha", group:"world", cooldown:44, minRealm:0, maxRealm:9,
    text:"Trong lúc đả tọa, ngươi mơ thấy mình sống trọn trăm năm phàm trần, trải đủ vinh nhục rồi bừng tỉnh.",
    choices:[
      {label:"Ghi nhớ cảm xúc hồng trần tôi luyện Đạo Tâm", tag:"Tâm Cảnh", run(E,S){ E.addStat("tam_canh",2); S.bottleneck=false; return "Một giấc mộng dài hóa giải chấp niệm (+2 Tâm Cảnh, phá sạch Bình Cảnh)!"; }},
      {label:"Suy ngẫm quy luật biến hóa của thời gian", tag:"Ngộ Tính", run(E,S){ E.addStat("ngo_tinh",1); E.addManualExp(110); return "Mượn mộng ngộ đạo (+1 Ngộ Tính, +110 Lĩnh Ngộ)."; }}
    ]
  },
  { id:"w_night_market", title:"Quỷ Thị Nửa Đêm", group:"world", cooldown:46, minRealm:1, maxRealm:9,
    text:"Đêm không trăng, một khu Quỷ Thị mờ ảo xuất hiện bên bờ sông, bày bán đủ thứ vật phẩm không rõ nguồn gốc.",
    choices:[
      {label:"Thử vận may mua Túi Mù 80 Linh Thạch", tag:"80 LT", req:S=>S.stones>=80, run(E,S){
        S.stones -= 80;
        const r = E.rng();
        if(r < 0.30){ E.addItem("dan_tho",1); return "Đại phát tài! Bên trong là 1 quả Diên Thọ Linh Quả!"; }
        if(r < 0.70){ E.addItem("dan_ngodao",1); E.addItem("tinh_hoa",1); return "Mở ra Ngộ Đạo Linh Trà và Tinh Hoa Tu Sửa, lời nhẹ!"; }
        E.addStones(20); return "Chỉ là mớ đá vụn pha tạp, thu lại được 20 Linh Thạch.";
      }},
      {label:"Đi dạo một vòng rồi rời đi trước khi trời sáng", tag:"An Toàn", run(E,S){ E.addStat("co_duyen",1); return "Mở mang kiến thức về hắc đạo tu tiên giới (+1 Cơ Duyên)."; }}
    ]
  }
];

TTTK.STATIC_EVENTS = [].concat(MANUAL_EVENTS, SKILL_EVENTS, STORY_EVENTS, CONTEXT_EVENTS, ERA_EVENTS, WORLD_EVENTS);
TTTK.UNIQUE_EVENT_COUNT = TTTK.STATIC_EVENTS.filter(e => e.once).length;

// ============================================================
// CÁC SỰ KIỆN ĐỘNG ĐẶC BIỆT: ĐẤU GIÁ HỘI, HÀNH THƯƠNG, CỔ MỘ
// ============================================================
TTTK.createAuctionEvent = function(E, S){
  const pm = E.getPriceMult();
  // Chọn 3 lô hàng không trùng công pháp đã sở hữu và không trùng pháp bảo đang đeo
  const maxTier = Math.min(6, Math.floor(S.realm/1.4)+2);
  const unownedManuals = TTTK.MANUALS.filter(m => S.manuals[m.id] === undefined && TTTK.RARITY[m.rarity].tier <= maxTier);
  const unownedSkills = TTTK.SKILLS.filter(sk => S.skills[sk.id] === undefined && TTTK.RARITY[sk.rarity].tier <= maxTier);
  const eqIds = [S.equipped.defense && S.equipped.defense.id, S.equipped.cultivate && S.equipped.cultivate.id];
  const candArts = TTTK.ARTIFACTS.filter(a => !eqIds.includes(a.id) && TTTK.RARITY[a.rarity].tier <= Math.min(6, Math.floor(S.realm/1.5)+2));

  const lots = [];
  if(unownedManuals.length){
    const m = E.pick(unownedManuals);
    lots.push({ kind:"manual", item:m, price: Math.round(m.price * pm * (0.9 + E.rng()*0.25)) });
  }
  if(unownedSkills.length && (!candArts.length || E.rng() < 0.55)){
    const sk = E.pick(unownedSkills);
    lots.push({ kind:"skill", item:sk, price: Math.round(sk.price * pm * (0.9 + E.rng()*0.25)) });
  } else if(candArts.length){
    const a = E.pick(candArts);
    lots.push({ kind:"artifact", item:a, price: Math.round(a.price * pm * (0.9 + E.rng()*0.25)) });
  }
  const pillPool = S.realm >= 4 ? ["dan_nguyen","dan_tho","dan_ngodao"] : ["dan_trucco","dan_ketdan","dan_hoixuan","dan_ngodao"];
  const p = TTTK.getById(TTTK.ITEMS, E.pick(pillPool));
  lots.push({ kind:"item", item:p, price: Math.round(p.price * pm * (0.95 + E.rng()*0.2)) });

  const hasNemesis = S.relations.some(r => r.type === "nemesis");
  const hasAlly = S.relations.some(r => r.type === "ally");
  let intro = "Tiên Minh Đấu Giá Hội mở cửa long trọng, ba kiện bảo vật hiếm có được đưa lên đài đấu giá!";
  if(hasAlly && E.rng() < 0.4){
    lots.forEach(l => l.price = Math.round(l.price * 0.85));
    intro += " Một vị Ân Nhân có mặt trên lầu nhã ý nhường giá giúp ngươi (-15% giá)!";
  } else if(hasNemesis && E.rng() < 0.38){
    lots.forEach(l => l.price = Math.round(l.price * 1.18));
    intro += " Túc Địch của ngươi cũng ngồi trong sảnh, cố tình hô giá phá đám (+18% giá)!";
  }

  const choices = lots.map((lot, idx) => ({
    label: `Đấu giá Lô ${idx+1}: ${lot.item.name} (${lot.price} LT)`,
    tag: TTTK.RARITY[lot.item.rarity].name.split(" ")[0],
    req: st => st.stones >= lot.price,
    run(E, S){
      S.stones -= lot.price;
      let msg = "";
      if(lot.kind === "manual"){ E.grantManual(lot.item.id, "Đấu Giá Hội"); msg = `Ngươi vung ${lot.price} Linh Thạch mua đứt công pháp [${lot.item.name}]!`; }
      else if(lot.kind === "skill"){ E.grantSkill(lot.item.id, "Đấu Giá Hội"); msg = `Ngươi vung ${lot.price} Linh Thạch mua đứt võ kỹ [${lot.item.name}]!`; }
      else if(lot.kind === "artifact"){ E.grantArtifact(lot.item.id); msg = `Ngươi thắng đấu giá Pháp Bảo [${lot.item.name}] với giá ${lot.price} Linh Thạch!`; }
      else { E.addItem(lot.item.id, 1); msg = `Ngươi mua thành công [${lot.item.name}] với giá ${lot.price} Linh Thạch!`; }
      // Hậu đấu giá Hắc Cật Hắc nếu mua đồ quý
      if(TTTK.RARITY[lot.item.rarity].tier >= 4 && E.rng() < 0.25){
        if(E.rollLucky(0.62 + E.getCombatPower()*0.004, "Hậu Đấu Giá Phục Kích")){
          const bonus = Math.round(lot.price * 0.25); E.addStones(bonus);
          msg += ` Ra khỏi hội trường gặp kẻ hắc cật hắc đánh lén, ngươi phản sát thu thêm ${bonus} Linh Thạch!`;
        } else {
          E.addInjury(14);
          msg += " Rời hội trường bị kẻ gian đánh lén hắc cật hắc, ngươi giữ được bảo vật nhưng dính Đạo Thương nhẹ!";
        }
      }
      return msg;
    }
  }));

  choices.push({
    label: "Phóng Uy Áp chấn nhiếp hội trường ép hạ giá Lô 1",
    tag: "Uy Áp",
    run(E, S){
      const lot = lots[0];
      const disc = Math.round(lot.price * 0.72);
      if(S.stones < disc){ return "Linh Thạch trong túi không đủ ngay cả khi đã ép giá, ngươi đành rời hội trường."; }
      if(E.rollLucky(0.55 + (S.stats.tam_canh - 10)*0.012 + S.realm*0.03, "Phóng Uy Áp Đấu Giá")){
        S.stones -= disc;
        if(lot.kind === "manual") E.grantManual(lot.item.id, "Đấu Giá (Uy Áp)");
        else if(lot.kind === "skill") E.grantSkill(lot.item.id, "Đấu Giá (Uy Áp)");
        else if(lot.kind === "artifact") E.grantArtifact(lot.item.id);
        else E.addItem(lot.item.id, 1);
        return `Uy áp kinh thiên khiến quần tu im bặt! Ngươi thu được [${lot.item.name}] chỉ với ${disc} Linh Thạch!`;
      }
      E.addRelation("nemesis", "Chấp Sự Đấu Giá Đường", S.realm + 1, "Làm loạn tại Đấu Giá Hội");
      return "Uy áp bị trưởng lão Đấu Giá Đường hóa giải, ngươi bị mời khỏi sảnh và kết thêm Túc Địch!";
    }
  });
  choices.push({ label:"Chỉ ngồi xem náo nhiệt rồi cáo từ", tag:"Rời Đi", run(){ return "Ngươi mở mang tầm mắt tại Đấu Giá Hội rồi quay về động phủ."; } });

  return { id:"dyn_auction", title:"Tiên Minh Đấu Giá Hội", group:"special", text:intro, choices };
};

TTTK.createMerchantEvent = function(E, S){
  const pm = E.getPriceMult();
  const bagCost = Math.round((90 + S.realm * 60) * pm);
  const repairCost = Math.round((65 + S.realm * 35) * pm);
  return {
    id:"dyn_merchant", title:"Hành Thương Ẩn Danh Trong Sương", group:"special",
    text:"Một thương nhân đeo mặt nạ gỗ xuất hiện giữa đường vắng, mở chiếc hòm đen chứa những món giao dịch kỳ dị của Hắc Thị.",
    choices:[
      {
        label:`Mua Túi Càn Khôn Vô Chủ (${bagCost} LT)`, tag:"Đỏ Đen", req:st=>st.stones>=bagCost,
        run(E,S){
          S.stones -= bagCost;
          const r = E.rng();
          if(r < 0.28){
            const pool = TTTK.ARTIFACTS.filter(a => TTTK.RARITY[a.rarity].tier <= Math.min(5, Math.floor(S.realm/1.6)+2));
            const a = E.pick(pool); E.grantArtifact(a.id);
            return `Trúng lớn! Trong túi càn khôn có Pháp Bảo [${a.name}]!`;
          }
          if(r < 0.65){
            E.addItem("dan_ngodao",1); E.addItem("dan_hoixuan",1);
            return "Mở túi thu được Ngộ Đạo Linh Trà và Hồi Xuân Đan!";
          }
          const back = Math.round(bagCost * 0.4); E.addStones(back);
          return `Túi càn khôn đã bị lục lọi trước, chỉ còn ${back} Linh Thạch vụn.`;
        }
      },
      {
        label:"Bán 12 năm Thọ Nguyên đổi lượng lớn Linh Thạch", tag:"-12 Thọ",
        run(E,S){
          S.lifespanPenalty += 12;
          const gain = Math.round(180 + S.realm * 140);
          E.addStones(gain);
          return `Hành thương hút đi một tia sinh cơ (-12 năm Thọ), trao lại ${gain} Linh Thạch lạnh buốt.`;
        }
      },
      {
        label:`Nhờ Tu Sửa Thượng Cổ toàn bộ Pháp Bảo (${repairCost} LT)`, tag:"Tu Sửa", req:st=>st.stones>=repairCost,
        run(E,S){
          S.stones -= repairCost; E.repairAllEquipped(100);
          return "Hành thương quệt một đạo cổ phù, toàn bộ Pháp Bảo trang bị phục hồi 100% Độ Bền!";
        }
      },
      {
        label:"Đoạt hàng Hắc Thị ngay tại chỗ!", tag:"Cướp Hàng",
        run(E,S){
          if(E.rollLucky(0.46 + E.getCombatPower()*0.004, "Đoạt Hàng Hắc Thị")){
            const gain = 160 + S.realm * 110; E.addStones(gain); E.addItem("dan_tho",1);
            E.addRelation("nemesis", "Hắc Thị Chủ Nhân", S.realm + 1, "Cướp hàng của Hành Thương Ẩn Danh");
            return `Ngươi đánh gục Hành Thương, cướp được ${gain} Linh Thạch và 1 Diên Thọ Linh Quả, nhưng kết oán với Hắc Thị!`;
          }
          E.addInjury(20); S.stones = Math.max(0, Math.round(S.stones * 0.8));
          return "Hành Thương cười lạnh thả độc trận phản kích! Ngươi trọng thương và đánh rơi 20% Linh Thạch.";
        }
      },
      { label:"Lắc đầu cáo từ", tag:"Bỏ Qua", run(){ return "Hành thương cúi chào rồi tan biến vào màn sương."; } }
    ]
  };
};

TTTK.createTombEvent = function(E, S, tomb){
  return {
    id:"dyn_tomb_" + tomb.id, title:`Phát Hiện Cổ Mộ Vô Danh (${tomb.realmName})`, group:"special",
    text:`Giữa núi sâu, ngươi phát hiện một ngôi cổ mộ mang cảm giác quen thuộc kỳ lạ — dường như là di tích của tiền kiếp [${tomb.name}, tọa hóa năm ${tomb.age} tuổi tại ${tomb.realmName}]!`,
    choices:[
      {
        label:"Khai Quật Di Vật Tiền Kiếp", tag:"Di Vật",
        run(E,S){
          tomb.looted = true; E.saveMeta();
          const st = Math.round(120 + tomb.realm * 90);
          E.addStones(st);
          let extra = "";
          if(tomb.artifactId){ E.grantArtifact(tomb.artifactId); extra = ` và thu lại cổ bảo [${(TTTK.getById(TTTK.ARTIFACTS,tomb.artifactId)||{}).name}]`; }
          else if(tomb.manualId){ E.grantManual(tomb.manualId, "Di Vật Cổ Mộ"); extra = ` và kế thừa công pháp tiền kiếp`; }
          if(tomb.skillId){ E.grantSkill(tomb.skillId, "Di Vật Cổ Mộ"); extra += ` cùng võ kỹ tiền kiếp`; }
          return `Ngươi mở quan tài đá, thu hồi ${st} Linh Thạch${extra}!`;
        }
      },
      {
        label:"Cảm Ngộ Tàn Hồn & Ký Ức Đạo Đồ", tag:"Ngộ Đạo",
        run(E,S){
          tomb.looted = true; E.saveMeta();
          E.addStat("ngo_tinh", 2); E.addManualExp(160 + tomb.realm * 30);
          E.gainTuvi(Math.round(E.realmNeed() * 0.25));
          return "Ký ức tu hành của tiền kiếp hòa vào thức hải: +2 Ngộ Tính, đại tăng Tu Vi & Lĩnh Ngộ!";
        }
      },
      {
        label:"Dâng Hương Bái Tế, Bảo Toàn Tĩnh Lặng", tag:"Phúc Báo",
        run(E,S){
          tomb.looted = true; E.saveMeta();
          E.addStat("khi_van", 2); E.addStat("tam_canh", 2); S.btPity = Math.min(0.24, S.btPity + 0.08);
          return "Lòng kính trọng nhân quả mang lại phúc báo sâu dày (+2 Khí Vận, +2 Tâm Cảnh, +8% Đạo Vận đột phá).";
        }
      }
    ]
  };
};

// ============================================================
// ANTI-REPEAT EVENT PICKER (v23-v24)
// ============================================================
TTTK.pickAnnualEvent = function(E, S){
  // 1. Cổ Mộ Tiền Kiếp (ưu tiên thấp nhưng độc đáo, tối đa 1 lần mỗi ngôi mộ chưa khai quật)
  const unlootedTombs = (E.getMeta().tombs || []).filter(t => !t.looted && t.realm <= S.realm + 2);
  const tombChance = (E.getMeta().rpUnlocks && E.getMeta().rpUnlocks.rp_tomb_rate) ? 0.18 : 0.07;
  if(unlootedTombs.length && S.realm >= 1 && E.rng() < tombChance){
    return TTTK.createTombEvent(E, S, E.pick(unlootedTombs));
  }

  // 2. Đấu Giá Hội & Hành Thương Ẩn Danh (có cooldown riêng)
  const auctionCd = S.eventCooldowns["dyn_auction"] || 0;
  if(S.realm >= 1 && S.year >= auctionCd && E.rng() < 0.10){
    S.eventCooldowns["dyn_auction"] = S.year + 24;
    return TTTK.createAuctionEvent(E, S);
  }
  const merchCd = S.eventCooldowns["dyn_merchant"] || 0;
  if(S.realm >= 1 && S.year >= merchCd && E.rng() < 0.08){
    S.eventCooldowns["dyn_merchant"] = S.year + 22;
    return TTTK.createMerchantEvent(E, S);
  }

  // 3. Lọc danh sách tĩnh theo Anti-Repeat Engine
  const eligible = TTTK.STATIC_EVENTS.filter(ev => {
    if(ev.minRealm !== undefined && S.realm < ev.minRealm) return false;
    if(ev.maxRealm !== undefined && S.realm > ev.maxRealm) return false;
    if(ev.once && S.seenEvents[ev.id]) return false;
    if(ev.forbidManual && S.manuals[ev.forbidManual] !== undefined) return false;
    if(ev.forbidSkill && S.skills && S.skills[ev.forbidSkill] !== undefined) return false;
    if(ev.era){
      if(ev.era !== S.eraId) return false;
      if(S.eraEventDone) return false;
    }
    if(ev.req && !ev.req(S)) return false;
    if(ev.cooldown && (S.eventCooldowns[ev.id] || 0) > S.year) return false;
    if(S.recentEvents.includes(ev.id)) return false;
    return true;
  });

  if(!eligible.length) return null;

  // Ưu tiên 68% chọn Kỳ Ngộ Độc Bản / Ngữ Cảnh / Thiên Thời chưa gặp
  const uniquePool = eligible.filter(ev => ev.once || ev.group === "era");
  const worldPool = eligible.filter(ev => !ev.once && ev.group !== "era");

  let chosen = null;
  if(uniquePool.length && (!worldPool.length || E.rng() < 0.68)){
    chosen = E.pick(uniquePool);
  } else if(worldPool.length){
    chosen = E.pick(worldPool);
  } else {
    chosen = E.pick(eligible);
  }

  // Đánh dấu Anti-Repeat
  if(chosen.once) S.seenEvents[chosen.id] = true;
  if(chosen.group === "era") S.eraEventDone = true;
  if(chosen.cooldown) S.eventCooldowns[chosen.id] = S.year + chosen.cooldown;
  S.recentEvents.push(chosen.id);
  if(S.recentEvents.length > 10) S.recentEvents.shift();

  // Ghi nhận khám phá toàn cục vào Meta (cho Đồ Lục)
  if(chosen.once){
    E.getMeta().discoveredEvents = E.getMeta().discoveredEvents || {};
    E.getMeta().discoveredEvents[chosen.id] = true;
  }

  return chosen;
};

})(window);
