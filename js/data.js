(function(global){
"use strict";
const TTTK = global.TTTK = global.TTTK || {};

TTTK.SCHEMA_VERSION = 25;
TTTK.SAVE_KEY = "tttk_v25_save";
TTTK.LEGACY_KEYS = ["tttk_v24_save","tttk_v23_save","tttk_v22_save","tttk_v21_save","tttk_v20_save","tttk_v19_save"];

TTTK.STAT_KEYS = ["can_cot","ngo_tinh","khi_van","tam_canh","co_duyen"];
TTTK.STAT_LABELS = {
  can_cot: "Căn Cốt",
  ngo_tinh: "Ngộ Tính",
  khi_van: "Khí Vận",
  tam_canh: "Tâm Cảnh",
  co_duyen: "Cơ Duyên"
};


// 9 Hệ Nguyên Tố & Ngũ Hành Tương Sinh (Chỉ Buff, không Debuff)
TTTK.ELEMENTS = {
  kim:  { id:"kim",  name:"Kim",  color:"#b8860b" },
  moc:  { id:"moc",  name:"Mộc",  color:"#2d6a4f" },
  thuy: { id:"thuy", name:"Thủy", color:"#275dad" },
  hoa:  { id:"hoa",  name:"Hỏa",  color:"#c84b31" },
  tho:  { id:"tho",  name:"Thổ",  color:"#8c6239" },
  loi:  { id:"loi",  name:"Lôi",  color:"#7b2cbf" },
  kiem: { id:"kiem", name:"Kiếm", color:"#4a6fa5" },
  ma:   { id:"ma",   name:"Ma",   color:"#9b1c1c" },
  vo:   { id:"vo",   name:"Vô",   color:"#6b655c" }
};
TTTK.FIVE_ELEMENTS = ["kim","moc","thuy","hoa","tho"];
TTTK.ALL_ELEMENTS = ["kim","moc","thuy","hoa","tho","loi","kiem","ma","vo"];
// Ngũ Hành Tương Sinh: Kim sinh Thủy -> Thủy sinh Mộc -> Mộc sinh Hỏa -> Hỏa sinh Thổ -> Thổ sinh Kim
TTTK.ELEMENT_GEN = { kim:"thuy", thuy:"moc", moc:"hoa", hoa:"tho", tho:"kim" };

TTTK.RARITY = {
  black:  { name:"Hắc Sắc (Hung)", color:"#5c5346", bg:"rgba(92,83,70,0.14)", weight:10, tier:0 },
  white:  { name:"Bạch Sắc (Phàm)", color:"#6b655c", bg:"rgba(107,101,92,0.12)", weight:24, tier:1 },
  green:  { name:"Lục Sắc (Linh)", color:"#2d6a4f", bg:"rgba(45,106,79,0.13)", weight:26, tier:2 },
  blue:   { name:"Lam Sắc (Huyền)", color:"#275dad", bg:"rgba(39,93,173,0.13)", weight:19, tier:3 },
  purple: { name:"Tử Sắc (Địa)", color:"#7b2cbf", bg:"rgba(123,44,191,0.13)", weight:11, tier:4 },
  orange: { name:"Cam Kim (Thiên)", color:"#c87d14", bg:"rgba(200,125,20,0.15)", weight:7,  tier:5 },
  red:    { name:"Chu Sa (Tiên)", color:"#b33a2b", bg:"rgba(179,58,43,0.16)", weight:3,  tier:6 }
};

TTTK.GROUP_LABELS = {
  the_chat:   "Thể Chất (Tối đa 1)",
  xuat_than:  "Xuất Thân (Tối đa 1)",
  huyet_mach: "Huyết Mạch (Tối đa 1)",
  dao_tam:    "Đạo Tâm (Tối đa 1)",
  di_bao:     "Dị Bảo (Tối đa 1)",
  menh_cach:  "Mệnh Cách"
};

// 10 Đại Cảnh Giới (đã cân bằng Soft/Hard Cap & tỷ lệ đột phá v22-v24)
TTTK.REALMS = [
  { id:0, name:"Phàm Nhân",    need:100,   lifespan:75,   soft:24, hard:36, baseBt:0.86, trib:0,  stage:"ha" },
  { id:1, name:"Luyện Khí",    need:280,   lifespan:130,  soft:32, hard:48, baseBt:0.78, trib:0,  stage:"ha" },
  { id:2, name:"Trúc Cơ",      need:720,   lifespan:240,  soft:42, hard:62, baseBt:0.70, trib:0,  stage:"ha" },
  { id:3, name:"Kết Đan",      need:1750,  lifespan:450,  soft:54, hard:78, baseBt:0.62, trib:3,  stage:"trung" },
  { id:4, name:"Nguyên Anh",   need:4000,  lifespan:850,  soft:68, hard:96, baseBt:0.54, trib:4,  stage:"trung" },
  { id:5, name:"Hóa Thần",     need:8800,  lifespan:1500, soft:84, hard:118,baseBt:0.46, trib:5,  stage:"trung" },
  { id:6, name:"Luyện Hư",     need:18500, lifespan:2600, soft:102,hard:142,baseBt:0.40, trib:6,  stage:"thuong" },
  { id:7, name:"Hợp Thể",      need:38000, lifespan:4500, soft:122,hard:168,baseBt:0.35, trib:7,  stage:"thuong" },
  { id:8, name:"Đại Thừa",     need:76000, lifespan:8000, soft:144,hard:196,baseBt:0.30, trib:9,  stage:"thuong" },
  { id:9, name:"Độ Kiếp",      need:150000,lifespan:14000,soft:170,hard:230,baseBt:0.26, trib:9,  stage:"thuong" }
];

// 3 Phẩm Đạo Cơ khi đột phá từ Luyện Khí -> Trúc Cơ
TTTK.FOUNDATION_TIERS = {
  thien: {
    id: "thien", name: "Thiên Đạo Trúc Cơ", rarity: "red",
    desc: "Cảm ứng thiên địa đại đạo đúc thành hoàn mỹ đạo cơ: +22% Tu Vi, +6% Đột Phá, +10% Kháng Lôi, +12% Thọ Nguyên, +15 Chiến Lực, +4 Soft/Hard Cap.",
    mods: { tuviPct:0.22, btPct:0.06, tribRes:0.10, lifespanPct:0.12, combat:15, softBonus:4, hardBonus:4 }
  },
  dia: {
    id: "dia", name: "Địa Đạo Trúc Cơ", rarity: "purple",
    desc: "Dẫn địa mạch linh khí ngưng tụ đạo đài: +12% Tu Vi, +3% Đột Phá, +5% Kháng Lôi, +6% Thọ Nguyên, +8 Chiến Lực, +2 Soft/Hard Cap.",
    mods: { tuviPct:0.12, btPct:0.03, tribRes:0.05, lifespanPct:0.06, combat:8, softBonus:2, hardBonus:2 }
  },
  nhan: {
    id: "nhan", name: "Nhân Đạo Trúc Cơ", rarity: "green",
    desc: "Đạo cơ bình ổn vững chắc: +5% Tu Vi, +1% Đột Phá, +3 Chiến Lực.",
    mods: { tuviPct:0.05, btPct:0.01, combat:3 }
  }
};

// 9 Phẩm Kim Đan (Nhất Phẩm tối thượng -> Cửu Phẩm) khi đột phá Trúc Cơ -> Kết Đan
TTTK.GOLDEN_CORE_TIERS = {
  1: { rank:1, name:"Nhất Phẩm Hỗn Độn Kim Đan", rarity:"red",    desc:"Vô thượng tiên đan: +26% Tu Vi, +8% Đột Phá, +12% Kháng Lôi, +20 Chiến Lực, +5 Soft/Hard Cap.", mods:{tuviPct:0.26,btPct:0.08,tribRes:0.12,combat:20,softBonus:5,hardBonus:5} },
  2: { rank:2, name:"Nhị Phẩm Thiên Hoa Kim Đan", rarity:"orange", desc:"Thiên phẩm cực hạn: +20% Tu Vi, +6% Đột Phá, +9% Kháng Lôi, +15 Chiến Lực, +4 Soft/Hard Cap.",  mods:{tuviPct:0.20,btPct:0.06,tribRes:0.09,combat:15,softBonus:4,hardBonus:4} },
  3: { rank:3, name:"Tam Phẩm Tử Khí Kim Đan",    rarity:"orange", desc:"Thượng đẳng kim đan: +16% Tu Vi, +5% Đột Phá, +7% Kháng Lôi, +12 Chiến Lực, +3 Soft/Hard Cap.", mods:{tuviPct:0.16,btPct:0.05,tribRes:0.07,combat:12,softBonus:3,hardBonus:3} },
  4: { rank:4, name:"Tứ Phẩm Linh Quang Kim Đan", rarity:"purple", desc:"Địa phẩm kim đan: +13% Tu Vi, +4% Đột Phá, +5% Kháng Lôi, +9 Chiến Lực, +2 Soft/Hard Cap.",     mods:{tuviPct:0.13,btPct:0.04,tribRes:0.05,combat:9,softBonus:2,hardBonus:2} },
  5: { rank:5, name:"Ngũ Phẩm Thanh Ngọc Kim Đan",rarity:"purple", desc:"Trung thượng kim đan: +10% Tu Vi, +3% Đột Phá, +4% Kháng Lôi, +7 Chiến Lực, +2 Soft Cap.",      mods:{tuviPct:0.10,btPct:0.03,tribRes:0.04,combat:7,softBonus:2} },
  6: { rank:6, name:"Lục Phẩm Huyền Minh Kim Đan",rarity:"blue",   desc:"Huyền phẩm kim đan: +8% Tu Vi, +2% Đột Phá, +3% Kháng Lôi, +5 Chiến Lực, +1 Soft Cap.",         mods:{tuviPct:0.08,btPct:0.02,tribRes:0.03,combat:5,softBonus:1} },
  7: { rank:7, name:"Thất Phẩm Thanh Phong Đan",  rarity:"blue",   desc:"Kim đan ổn định: +6% Tu Vi, +2% Đột Phá, +4 Chiến Lực.",                                        mods:{tuviPct:0.06,btPct:0.02,combat:4} },
  8: { rank:8, name:"Bát Phẩm Phàm Linh Kim Đan", rarity:"green",  desc:"Kim đan bình thường: +4% Tu Vi, +1% Đột Phá, +2 Chiến Lực.",                                    mods:{tuviPct:0.04,btPct:0.01,combat:2} },
  9: { rank:9, name:"Cửu Phẩm Tạp Văn Kim Đan",   rarity:"white",  desc:"Kim đan sơ thành: +2% Tu Vi.",                                                                  mods:{tuviPct:0.02} }
};

// 5 Nguyên Anh Dị Tượng (kích hoạt khi đột phá Kết Đan -> Nguyên Anh)
TTTK.NASCENT_PHENOMENA = {
  tien_vuong: { id:"tien_vuong", name:"Tiên Vương Lâm Cửu Thiên", rarity:"red",    desc:"Dị tượng Chí Tôn: +20% Tu Vi, +6% Đột Phá, +15 Chiến Lực, +4% Lệch Cát.", mods:{tuviPct:0.20,btPct:0.06,combat:15,luckBias:0.04} },
  kiem_ha:    { id:"kiem_ha",    name:"Kiếm Khai Tinh Hà",        rarity:"orange", desc:"Dị tượng Kiếm Đạo: +15% Tu Vi, +28 Chiến Lực, +8% Cường Hành Xung Quan.", mods:{tuviPct:0.15,combat:28,forceBt:0.08} },
  loi_tri:    { id:"loi_tri",    name:"Cửu Tiêu Lôi Trì",         rarity:"orange", desc:"Dị tượng Thiên Phạt: +15% Tu Vi, +18% Kháng Lôi, +18 Chiến Lực.",        mods:{tuviPct:0.15,tribRes:0.18,combat:18} },
  thanh_lien: { id:"thanh_lien", name:"Vạn Cổ Thanh Liên",        rarity:"purple", desc:"Dị tượng Tạo Hóa: +16% Tu Vi, +20% Thọ Nguyên, +20% Kháng Thương.",      mods:{tuviPct:0.16,lifespanPct:0.20,injRes:0.20} },
  am_duong:   { id:"am_duong",   name:"Thái Cực Âm Dương Đồ",     rarity:"purple", desc:"Dị tượng Huyền Đạo: +14% Tu Vi, +6% Đột Phá, +30% Lĩnh Ngộ Công Pháp.",  mods:{tuviPct:0.14,btPct:0.06,manualSpeed:0.30} }
};

// 5 Tông Môn & Cấp Bậc Tông Môn (Gia nhập từ Luyện Khí+)
TTTK.SECTS = [
  { id:"kiem_tong", name:"Thái Hư Kiếm Tông", rarity:"orange", elem:"kiem", desc:"Chuyên Kiếm Đạo & Sát Phạt: +12 Chiến Lực, +5% Cường Hành, dễ lĩnh ngộ kiếm quyết.", mods:{combat:12,forceBt:0.05,tuviPct:0.06} },
  { id:"dan_tong",  name:"Cửu Đỉnh Đan Tông", rarity:"purple", elem:"hoa",  desc:"Chuyên Luyện Đan & Dược Đạo: +15% Tỷ lệ Luyện Đan, -20% Đan Độc, +15% Hiệu Quả Đan.", mods:{pillBoost:0.15,toxRes:0.20,tuviPct:0.05}, alchemyBonus:0.15 },
  { id:"the_tong",  name:"Kim Cương Thể Tông",rarity:"blue",   elem:"tho",  desc:"Chuyên Luyện Thể & Kháng Kiếp: +12% Kháng Lôi, +18% Kháng Thương, +10% Thọ Nguyên.", mods:{tribRes:0.12,injRes:0.18,lifespanPct:0.10} },
  { id:"ma_tong",   name:"U Minh Ma Tông",    rarity:"purple", elem:"ma",   desc:"Tu luyện bá đạo, đoạt tài nguyên mạnh: +16% Tu Vi, +15% Linh Thạch, +10 Chiến Lực.", mods:{tuviPct:0.16,stonePct:0.15,combat:10} },
  { id:"tan_tu",    name:"Tán Tu Tiên Minh",  rarity:"green",  elem:"vo",   desc:"Tự do kết giao, thương hội rộng khắp: -12% Giá cả, +6% Kỳ Ngộ, +15% Lĩnh Ngộ.",     mods:{priceCut:0.12,eventBonus:0.06,manualSpeed:0.15} }
];

TTTK.SECT_RANKS = [
  { lv:0, name:"Ngoại Môn Đệ Tử", needContrib:0,   minRealm:1, tuviBonus:0.00, salary:15 },
  { lv:1, name:"Nội Môn Đệ Tử",   needContrib:120, minRealm:2, tuviBonus:0.05, salary:35 },
  { lv:2, name:"Chân Truyền",     needContrib:320, minRealm:3, tuviBonus:0.10, salary:70 },
  { lv:3, name:"Tông Môn Trưởng Lão", needContrib:700, minRealm:4, tuviBonus:0.16, salary:130 },
  { lv:4, name:"Chưởng Môn / Tông Chủ", needContrib:1400, minRealm:5, tuviBonus:0.24, salary:240 }
];

// 6 Đan Phương Luyện Đan Chủ Động
TTTK.ALCHEMY_RECIPES = [
  { id:"rc_tulin",   itemId:"dan_tulin",   name:"Luyện Tụ Linh Đan",       herb:2, stones:20,  minRealm:0, baseRate:0.84, desc:"Cần 2 Linh Thảo + 20 LT." },
  { id:"rc_thanh",   itemId:"dan_thanh",   name:"Luyện Thanh Tâm Giải Độc",herb:2, stones:35,  minRealm:0, baseRate:0.80, desc:"Cần 2 Linh Thảo + 35 LT." },
  { id:"rc_trucco",  itemId:"dan_trucco",  name:"Luyện Trúc Cơ Đan",       herb:3, stones:55,  minRealm:1, baseRate:0.74, desc:"Cần 3 Linh Thảo + 55 LT." },
  { id:"rc_hoixuan", itemId:"dan_hoixuan", name:"Luyện Hồi Xuân Dưỡng Đạo",herb:3, stones:70,  minRealm:1, baseRate:0.74, desc:"Cần 3 Linh Thảo + 70 LT." },
  { id:"rc_ketdan",  itemId:"dan_ketdan",  name:"Luyện Kết Kim Đan",       herb:5, stones:140, minRealm:2, baseRate:0.66, desc:"Cần 5 Linh Thảo + 140 LT." },
  { id:"rc_nguyen",  itemId:"dan_nguyen",  name:"Luyện Hóa Anh Đan",       herb:7, stones:280, minRealm:3, baseRate:0.60, desc:"Cần 7 Linh Thảo + 280 LT." }
];

// Cửa Hàng Luân Hồi (Tiêu Điểm RP mở khóa đặc quyền vĩnh viễn)
TTTK.RP_SHOP = [
  { id:"rp_herb_start",  name:"Dược Viên Di Sản",          cost:120, desc:"Khởi đầu mỗi kiếp mới có thêm +4 Linh Thảo & +2 Tinh Thiết để sớm Luyện Đan / Cường Hóa." },
  { id:"rp_tomb_rate",   name:"Tầm Mộ La Bàn",             cost:160, desc:"Tăng mạnh xác suất phát hiện Cổ Mộ Tiền Kiếp (từ 7% lên 18%)." },
  { id:"rp_keep_manual", name:"Truyền Thừa Công Pháp",     cost:280, desc:"Tự động giữ lại Công Pháp Chủ Tu của kiếp trước mang sang kiếp sau." },
  { id:"rp_keep_skill",  name:"Truyền Thừa Võ Kỹ",         cost:280, desc:"Tự động giữ lại Võ Kỹ Chủ Tu của kiếp trước mang sang kiếp sau." },
  { id:"rp_endless",     name:"Vô Tận Tiên Đồ (Endgame)",  cost:400, desc:"Cho phép tiếp tục chu du tu luyện vô tận sau khi Phi Thăng Tiên Giới / Cửu Kiếp Tán Tiên." }
];

// 5 Vực Tu Tiên Giới (Bản Đồ Ngũ Vực v25.8)
TTTK.REGIONS = [
  { id:"trung_chau", name:"Trung Châu Thánh Vực", color:"#b8860b", desc:"Trung tâm phồn hoa: +8% Tu Vi, +4% Kỳ Ngộ, giá cả ổn định.", mods:{tuviPct:0.08, eventBonus:0.04}, herbRate:0.24, oreRate:0.16, ambushDelta:0.00 },
  { id:"dong_hai",   name:"Đông Hải Quần Đảo",    color:"#275dad", desc:"Thương hội & Hải thú: +15% Linh Thạch, -8% Giá cả, dễ gặp kỳ ngộ biển.", mods:{stonePct:0.15, priceCut:0.08, eventBonus:0.05}, herbRate:0.20, oreRate:0.22, ambushDelta:0.02 },
  { id:"nam_cuong",  name:"Nam Cương Vạn Dược",   color:"#2d6a4f", desc:"Thiên đường linh thảo: Tỷ lệ nhặt Linh Thảo x2 (48%/năm), +10% Kháng Độc.", mods:{toxRes:0.10}, herbRate:0.48, oreRate:0.12, ambushDelta:0.01 },
  { id:"bac_mac",    name:"Bắc Mạc Huyền Thiết",  color:"#8c6239", desc:"Khoáng mạch phong phú: Tỷ lệ nhặt Tinh Thiết x2.5 (40%/năm), +8 Chiến Lực.", mods:{combat:8}, herbRate:0.14, oreRate:0.40, ambushDelta:0.02 },
  { id:"ma_vuc",     name:"U Minh Ma Vực",        color:"#9b1c1c", desc:"Tu luyện hung mãnh: +24% Tu Vi, +12 Chiến Lực, nhưng +6% nguy cơ phục kích!", mods:{tuviPct:0.24, combat:12}, herbRate:0.22, oreRate:0.26, ambushDelta:0.06 }
];

// 3 Công Trình Động Phủ (Cấp 0 -> 5, chỗ tiêu Linh Thạch cuối game)
TTTK.ABODE_UPGRADES = [
  { id:"field",   name:"Linh Điền Dược Viên", icon:"🌿", maxLv:5, baseCost:120, costStep:140, desc:"Mỗi cấp tăng +12% xác suất tự thu hoạch Linh Thảo hàng năm (Cấp 5 chắc chắn +1 Linh Thảo/năm)." },
  { id:"furnace", name:"Địa Hỏa Đan Phòng",   icon:"🔥", maxLv:5, baseCost:150, costStep:160, desc:"Mỗi cấp tăng +4% tỷ lệ Luyện Đan thành công & +5% tỷ lệ ra Đan Cực Phẩm x2." },
  { id:"array",   name:"Hộ Sơn Đại Trận",     icon:"🛡", maxLv:5, baseCost:140, costStep:155, desc:"Mỗi cấp giảm 15% nguy cơ bị phục kích và tăng +4% Kháng Đạo Thương." }
];

// Danh sách tên NPC Thiên Kiêu cho Thiên Kiêu Bảng
TTTK.PRODIGY_NAMES = [
  "Diệp Cô Thành", "Tô Mộc Tuyết", "Mạc Vấn Thiên", "Lâm Động",
  "Tiêu Viêm Quân", "Bạch Tiểu Thuần", "Hàn Lập Tôn", "Vương Lâm Đế",
  "Sở Phong Thánh", "Tần Mục Thiên", "Ninh Khuyết", "Cố Trường Ca"
];

// 9 Loại Linh Căn
TTTK.SPIRIT_ROOTS = [
  { id:"pham_thai",  name:"Phàm Thai Vô Căn",    rarity:"black",  weight:8,  tuviMult:0.68, btBonus:-0.05, stat:{can_cot:1}, desc:"Không có linh căn, tu hành gian nan nhưng dễ chạm kỳ ngộ nghịch thiên thể tu." },
  { id:"ngu_hanh",   name:"Ngũ Hành Tạp Căn",    rarity:"white",  weight:26, tuviMult:0.92, btBonus:0.00,  stat:{}, desc:"Ngũ hành đủ đầy nhưng tạp nham, tốc độ hấp thụ linh khí chậm chạp." },
  { id:"tu_hanh",    name:"Tứ Hành Chân Căn",    rarity:"green",  weight:24, tuviMult:1.05, btBonus:0.01,  stat:{ngo_tinh:1}, desc:"Tứ hệ luân chuyển, căn cơ vững chắc, phổ biến trong giới tu sĩ." },
  { id:"tam_hanh",   name:"Tam Hành Linh Căn",   rarity:"blue",   weight:18, tuviMult:1.18, btBonus:0.03,  stat:{ngo_tinh:2,can_cot:1}, desc:"Ba mạch tương sinh, được đại tông môn ưu ái thu nhận." },
  { id:"song_hanh",  name:"Song Hành Địa Căn",   rarity:"purple", weight:12, tuviMult:1.35, btBonus:0.05,  stat:{ngo_tinh:2,can_cot:2}, desc:"Nhị khí hòa hợp, trăm năm khó gặp một kỳ tài." },
  { id:"thien_linh", name:"Đơn Hệ Thiên Linh Căn",rarity:"orange",weight:7,  tuviMult:1.58, btBonus:0.08,  stat:{ngo_tinh:3,khi_van:2}, desc:"Thuần túy nhất mạch, Kim Đan trở xuống gần như không có bình cảnh." },
  { id:"di_bien",    name:"Biến Dị Lôi Kiếm Căn",rarity:"orange", weight:3.5,tuviMult:1.62, btBonus:0.06,  stat:{can_cot:3,tam_canh:2}, desc:"Linh căn dị biến mang sắc bén thiên phạt, chiến lực và kháng kiếp vượt trội." },
  { id:"ngu_hanh_chan", name:"Ngũ Hành Chân Linh Căn", rarity:"red", weight:2.0, tuviMult:1.82, btBonus:0.10, stat:{can_cot:3,ngo_tinh:3,khi_van:3,tam_canh:3,co_duyen:3}, desc:"Kim Mộc Thủy Hỏa Thổ ngũ hành tương sinh viên mãn, hợp trọn 5 hệ ngũ hành, căn cơ vững như bàn thạch." },
  { id:"hon_don",    name:"Hỗn Độn Thái Sơ Căn", rarity:"red",    weight:1.5,tuviMult:1.95, btBonus:0.12,  stat:{can_cot:4,ngo_tinh:4,khi_van:3,co_duyen:3}, desc:"Vạn đạo quy nhất, linh khí tự tìm đến thân, thiên đạo vừa yêu vừa kỵ." }
];

// 64 Thiên Phú Thuần RNG (6 Nhóm Bài Trừ + conflictTag)
// Format nén: [id, name, rarity, group, conflictTag, desc, mods]
const RAW_TALENTS = [
  // === 14 THỂ CHẤT (the_chat - tối đa 1) ===
  ["tc_hondon", "Hỗn Độn Đạo Thể", "red", "the_chat", "body_pure", "Vạn pháp bất xâm, dung nạp mọi thiên địa linh khí.", {tuviPct:0.25,btPct:0.06,tribRes:0.12,stat:{can_cot:4,ngo_tinh:3}}],
  ["tc_hoangco","Hoang Cổ Thánh Thể", "red", "the_chat", "body_pure", "Nhục thân thành thánh, kháng Lôi Kiếp và Đạo Thương cực mạnh.", {tuviPct:0.18,btPct:0.05,tribRes:0.18,injRes:0.35,stat:{can_cot:6,tam_canh:2}}],
  ["tc_kiemthe","Tiên Thiên Kiếm Thể", "orange", "the_chat", "body_sword", "Sinh ra cùng kiếm ý, đột phá sắc bén, chiến lực kinh người.", {tuviPct:0.16,btPct:0.06,combat:14,stat:{can_cot:3,ngo_tinh:3}}],
  ["tc_truongthanh","Trường Thanh Đạo Thể", "orange", "the_chat", "body_life", "Sinh cơ bất tuyệt, thọ nguyên dồi dào, hồi phục thương tổn nhanh.", {lifespanPct:0.28,injRes:0.25,tuviPct:0.10,stat:{can_cot:3,tam_canh:2}}],
  ["tc_loithe", "Cửu Tiêu Lôi Thể", "orange", "the_chat", "body_thunder", "Thân hòa thiên lôi, càng độ kiếp càng mạnh mẽ.", {tribRes:0.20,tuviPct:0.14,combat:10,stat:{can_cot:4}}],
  ["tc_thuanam","Huyền Âm Đạo Thể", "purple", "the_chat", "body_yin", "Hấp thu âm linh khí cực nhanh, tâm cảnh tĩnh lặng.", {tuviPct:0.15,stat:{ngo_tinh:3,tam_canh:3}}],
  ["tc_thuanduong","Chí Dương Kim Thân","purple","the_chat","body_yang","Khắc chế tâm ma và tà độc, đan độc khó tích tụ.",{toxRes:0.30,tribRes:0.08,combat:8,stat:{can_cot:4}}],
  ["tc_linhduoc","Bách Độc Bất Xâm Thể","blue","the_chat","body_med","Thân thể bài thải tạp chất, giảm mạnh kháng dược và đan độc.",{toxRes:0.35,pillResCut:0.25,stat:{can_cot:2}}],
  ["tc_thachco","Kim Cương Thiết Cốt","blue","the_chat","body_hard","Gân cốt rắn chắc, chịu đựng thương tích tốt.",{injRes:0.22,combat:6,stat:{can_cot:3}}],
  ["tc_phonglinh","Ngự Phong Khinh Thân","green","the_chat","body_wind","Thân pháp linh hoạt, dễ thoát hiểm khi gặp phục kích.",{escape:0.20,eventBonus:0.05,stat:{co_duyen:2}}],
  ["tc_thuythe","Tịnh Thủy Linh Thể","green","the_chat","body_water","Tâm thần thanh minh, tu luyện bình ổn ít dính tẩu hỏa.",{tuviPct:0.08,btPct:0.02,stat:{tam_canh:2}}],
  ["tc_hoa_moc","Mộc Linh Xuân Mạch","green","the_chat","body_wood","Sinh lực dồi dào, thọ nguyên tăng nhẹ.",{lifespanPct:0.12,stat:{can_cot:1,tam_canh:1}}],
  ["tc_binhpham","Phàm Cốt Nhục Thân","white","the_chat","body_plain","Thể chất bình thường, chăm chỉ vẫn có thể tích tiểu thành đại.",{tuviPct:0.03,stat:{tam_canh:1}}],
  ["tc_tanmach","Tiên Thiên Đoạn Mạch","black","the_chat","body_broken","Kinh mạch hẹp yếu, tốc độ tu luyện chậm nhưng tâm chí kiên nghị.",{tuviPct:-0.16,btPct:-0.04,stat:{tam_canh:3,co_duyen:2}}],

  // === 10 XUẤT THÂN (xuat_than - tối đa 1) ===
  ["xt_de_toc", "Hoang Cổ Đế Tộc", "red", "xuat_than", "orig_rich", "Sinh ra tại cổ tộc truyền thừa vạn năm, tài nguyên nhập thế tràn trề.", {startStones:260,tuviPct:0.12,stat:{khi_van:4,co_duyen:3}}],
  ["xt_thanhdia","Thánh Địa Chân Truyền","orange","xuat_than","orig_sect","Được trưởng lão Thánh Địa thu làm quan môn đệ tử từ nhỏ.",{startStones:140,tuviPct:0.14,btPct:0.04,stat:{ngo_tinh:3,co_duyen:2}}],
  ["xt_dangian","Đan Tông Dược Đồng","purple","xuat_than","orig_med","Lớn lên bên lò luyện đan, hiểu sâu dược tính, khởi đầu có linh đan.",{startStones:70,startPills:2,toxRes:0.20,stat:{ngo_tinh:2}}],
  ["xt_thuonggia","Tiên Minh Thương Phiệt","purple","xuat_than","orig_trade","Gia tộc buôn bán linh thạch, giảm giá đấu giá & tu sửa 18%.",{startStones:180,priceCut:0.18,stat:{khi_van:2}}],
  ["xt_kiemmon","Ẩn Thế Kiếm Trủng","blue","xuat_than","orig_sword","Lớn lên giữa ngàn thanh cổ kiếm, chiến lực tăng mạnh.",{combat:10,btPct:0.03,stat:{tam_canh:2,can_cot:1}}],
  ["xt_hoangthat","Phàm Giới Hoàng Tộc","blue","xuat_than","orig_noble","Vương khí hộ thân, khởi đầu có tài phú và nhân mạch.",{startStones:90,stat:{khi_van:2,tam_canh:1}}],
  ["xt_thuthu", "Tàng Kinh Các Thủ Giả","green","xuat_than","orig_book","Từng quét dọn tàng thư, lĩnh ngộ công pháp nhanh hơn 20%.",{manualSpeed:0.20,stat:{ngo_tinh:2}}],
  ["xt_sonthon","Sơn Thôn Dược Nông","green","xuat_than","orig_farm","Quen thuộc sơn lâm, dễ gặp linh thảo và kỳ ngộ dã ngoại.",{eventBonus:0.06,stat:{co_duyen:2}}],
  ["xt_tantu",  "Tán Tu Cô Nhi","white","xuat_than","orig_poor","Không nơi nương tựa, quen tự lực cánh sinh.",{escape:0.10,stat:{tam_canh:2}}],
  ["xt_no_le",  "Khoáng Mạch Khổ Dịch","black","xuat_than","orig_slave","Bị áp bức từ nhỏ, khởi đầu tay trắng nhưng lòng thù hận tạo nghị lực.",{startStones:-30,combat:6,stat:{tam_canh:3,can_cot:2}}],

  // === 8 HUYẾT MẠCH (huyet_mach - tối đa 1) ===
  ["hm_chanlong","Thái Cổ Chân Long Huyết","red","huyet_mach","blood_dragon","Long uy chấn nhiếp thiên địa, chỉ số và thọ nguyên vượt phàm.",{lifespanPct:0.22,combat:15,tribRes:0.12,stat:{can_cot:4,khi_van:3}}],
  ["hm_phuong","Niết Bàn Thiên Phượng Huyết","orange","huyet_mach","blood_phoenix","Chứa chân hỏa bất diệt, thoát tử một lần khi gặp kiếp nạn nặng.",{reviveOnce:true,lifespanPct:0.15,stat:{can_cot:2,khi_van:3}}],
  ["hm_ky_lan","Thụy Thú Kỳ Lân Huyết","orange","huyet_mach","blood_qilin","Khí vận ngút trời, gặp hung hóa cát, dễ gặp kỳ ngộ lớn.",{eventBonus:0.10,luckBias:0.04,stat:{khi_van:5,co_duyen:3}}],
  ["hm_bachho","Sát Phạt Bạch Hổ Huyết","purple","huyet_mach","blood_tiger","Sát khí ngưng tụ, khắc chế túc địch, đoạt lợi lớn sau giao chiến.",{combat:14,stonePct:0.15,stat:{can_cot:3}}],
  ["hm_huyenvu","Huyền Vũ Quy Giáp Huyết","purple","huyet_mach","blood_turtle","Phòng ngự kiên cố, giảm mạnh hao tổn pháp bảo và thương tích.",{duraSave:0.35,injRes:0.22,lifespanPct:0.16,stat:{can_cot:2}}],
  ["hm_thanhlo","Thanh Loan Linh Huyết","blue","huyet_mach","blood_bird","Thần thức nhạy bén, đột phá và ngộ đạo thuận lợi hơn.",{tuviPct:0.10,btPct:0.03,stat:{ngo_tinh:2,co_duyen:1}}],
  ["hm_linhho", "Cửu Vĩ Yêu Hồ Huyết","blue","huyet_mach","blood_fox","Mị lực thiên sinh, dễ kết giao ân nhân và mặc cả thương nhân.",{priceCut:0.12,allyRate:0.25,stat:{co_duyen:2,khi_van:1}}],
  ["hm_tama",   "Cổ Ma Tạp Huyết","black","huyet_mach","blood_demon","Tu luyện hung mãnh nhưng dễ chiêu dẫn tâm ma và lôi kiếp mạnh hơn.",{tuviPct:0.22,tribRes:-0.12,btPct:-0.03,combat:10,stat:{tam_canh:-2}}],

  // === 8 ĐẠO TÂM (dao_tam - tối đa 1) ===
  ["dt_vothuong","Vô Thượng Đạo Tâm","red","dao_tam","mind_zen","Tâm như cổ tỉnh bất ba, miễn nhiễm tâm ma, đột phá cực vững.",{btPct:0.09,tribRes:0.10,tuviPct:0.12,stat:{tam_canh:6,ngo_tinh:3}}],
  ["dt_ngodao", "Thất Khiếu Linh Lung Tâm","orange","dao_tam","mind_smart","Nhìn một hiểu mười, lĩnh ngộ công pháp siêu tốc, phá bình cảnh dễ dàng.",{manualSpeed:0.45,tuviPct:0.14,btPct:0.05,stat:{ngo_tinh:5}}],
  ["dt_thienkiem","Nhất Kiếm Phá Vạn Pháp","purple","dao_tam","mind_sword","Chí tại kiếm đạo, cường hành xung quan tăng 10% thành công.",{forceBt:0.10,combat:10,stat:{tam_canh:3}}],
  ["dt_batkhuat","Bất Khuất Đạo Chí","purple","dao_tam","mind_iron","Thất bại càng tăng ý chí, mỗi lần phá cảnh hỏng nhận thêm đạo vận.",{pityExtra:0.04,injRes:0.15,stat:{tam_canh:4}}],
  ["dt_thanh_tinh","Thanh Tĩnh Vô Vi","blue","dao_tam","mind_calm","Bế quan hiệu suất cao, ít dính biến cố bất lợi.",{tuviPct:0.10,stat:{tam_canh:3}}],
  ["dt_tham_cau","Cầu Đạo Nhược Khát","green","dao_tam","mind_seek","Ham học hỏi, tăng nhẹ tốc độ lĩnh ngộ công pháp.",{manualSpeed:0.18,stat:{ngo_tinh:2}}],
  ["dt_cau_an", "Cẩn Trọng Cẩu Đạo","green","dao_tam","mind_safe","Ưu tiên giữ mạng, tăng tỷ lệ thoát hiểm và giảm rủi ro phục kích.",{escape:0.25,ambushCut:0.25,stat:{tam_canh:2}}],
  ["dt_co_chap","Cố Chấp Tâm Ma","black","dao_tam","mind_mad","Tâm tính cực đoan, đột phá thất bại dễ tổn thương nặng nhưng công kích điên cuồng.",{btPct:-0.06,combat:12,tuviPct:0.08,stat:{tam_canh:-3}}],

  // === 6 DỊ BẢO BẨM SINH (di_bao - tối đa 1) ===
  ["db_tienthu","Thiên Thư Tàn Diệp","red","di_bao","relic_book","Tàn diệp ghi chép đại đạo, lĩnh ngộ công pháp tăng 60% và dễ gặp truyền thừa.",{manualSpeed:0.60,eventBonus:0.08,tuviPct:0.15,stat:{ngo_tinh:4,co_duyen:3}}],
  ["db_binhnho","Lục Ngọc Tiểu Bình","orange","di_bao","relic_bottle","Chứa linh dịch thúc sinh linh thảo, định kỳ tạo thêm linh thạch và đan dược.",{yearlyStones:18,pillResCut:0.20,stat:{co_duyen:3}}],
  ["db_co_ngoc","Hộ Hồn Cổ Ngọc","purple","di_bao","relic_jade","Bảo vệ thần hồn, giảm mạnh sát thương Lôi Kiếp và tổn hại đoạt xá.",{tribRes:0.14,injRes:0.18,stat:{tam_canh:2}}],
  ["db_tu_linh","Tụ Linh Cổ Châu","blue","di_bao","relic_orb","Tự động gom linh khí quanh thân, tăng tu vi mỗi năm.",{tuviPct:0.14,stat:{can_cot:1}}],
  ["db_la_ban", "Tầm Bảo La Bàn","blue","di_bao","relic_compass","Chỉ hướng cổ mộ và bí cảnh, tăng cơ hội gặp kỳ ngộ lớn.",{eventBonus:0.09,stonePct:0.15,stat:{co_duyen:3}}],
  ["db_tan_kiem","Gỉ Sét Thiết Kiếm","white","di_bao","relic_rust","Thanh kiếm cũ mang theo từ nhỏ, thỉnh thoảng phát sáng nhẹ.",{combat:4,stat:{co_duyen:1}}],

  // === 18 MỆNH CÁCH (menh_cach - không giới hạn số lượng nhưng chặn conflictTag đối lập) ===
  ["mc_thienmenh","Thiên Mệnh Chi Tử","red","menh_cach","luck_max","Con cưng thiên đạo, mọi quẻ thiên cơ đều thiên về đại cát.",{luckBias:0.07,btPct:0.06,eventBonus:0.10,stat:{khi_van:5,co_duyen:4}}],
  ["mc_nghichthien","Nghịch Thiên Cải Mệnh","orange","menh_cach","fate_rebel","Càng nghịch cảnh càng bùng nổ, Cường Hành Xung Quan và Thôn Lôi tăng mạnh.",{forceBt:0.12,tribRes:0.10,combat:10,stat:{tam_canh:3,can_cot:2}}],
  ["mc_luanhoi", "Đại Năng Chuyển Thế","orange","menh_cach","fate_reborn","Ký ức tiền kiếp mơ hồ dẫn đường, khởi đầu ngộ tính và tốc độ lĩnh ngộ cực cao.",{manualSpeed:0.40,tuviPct:0.15,stat:{ngo_tinh:4,tam_canh:3}}],
  ["mc_co_duyen","Hồng Phúc Tề Thiên","purple","menh_cach","luck_high","Ra cửa nhặt bảo, bước chân gặp quý nhân.",{eventBonus:0.09,luckBias:0.03,stat:{khi_van:4,co_duyen:2}}],
  ["mc_truongtho","Phúc Thọ Miên Trường","purple","menh_cach","life_long","Thọ nguyên kéo dài thêm 22%, tuổi già đến muộn.",{lifespanPct:0.22,stat:{can_cot:2}}],
  ["mc_sat_than","Thiên Sát Tinh Quân","purple","menh_cach","karma_war","Chiến lực hung hãn nhưng dễ gây thù chuốc oán.",{combat:14,ambushAdd:0.04,stonePct:0.18,stat:{can_cot:2}}],
  ["mc_dan_duyen","Đan Đạo Kỳ Tài","blue","menh_cach","craft_pill","Dùng đan dược hiệu quả tăng 20%, ít tích tụ đan độc.",{pillBoost:0.20,toxRes:0.20,stat:{ngo_tinh:2}}],
  ["mc_khi_duyen","Luyện Khí Tông Sư","blue","menh_cach","craft_gear","Pháp bảo giảm 35% hao mòn độ bền và rẻ hơn khi tu sửa.",{duraSave:0.35,priceCut:0.10,stat:{ngo_tinh:1,co_duyen:1}}],
  ["mc_quy_nhan","Quý Nhân Phù Trợ","blue","menh_cach","social_good","Dễ gặp ân nhân giúp đỡ lúc nguy nan hoặc nhường giá đấu giá.",{allyRate:0.30,stat:{khi_van:2,co_duyen:2}}],
  ["mc_tai_loc", "Tụ Bảo Mệnh Cách","green","menh_cach","wealth_rich","Linh thạch thu được từ mọi nguồn tăng 20%.",{stonePct:0.20,stat:{khi_van:2}}],
  ["mc_sieng_nang","Thiên Đạo Thù Cần","green","menh_cach","work_hard","Bế quan chăm chỉ, mỗi năm cộng thêm tu vi ổn định.",{tuviPct:0.09,stat:{tam_canh:1}}],
  ["mc_da_tinh", "Đa Tình Kiếm Khách","green","menh_cach","social_love","Nhân duyên rộng mở, tăng nhẹ cơ duyên gặp sự kiện.",{eventBonus:0.05,stat:{co_duyen:2}}],
  ["mc_binh_an", "Bình An Hỉ Lạc","white","menh_cach","life_calm","Ít tai ương bất ngờ, sống thong dong tự tại.",{ambushCut:0.15,stat:{khi_van:1}}],
  ["mc_vo_danh", "Vô Danh Tiểu Tốt","white","menh_cach","social_low","Không nổi bật, ít bị cường giả chú ý.",{ambushCut:0.20,escape:0.10}],
  ["mc_doan_menh","Thiên Đố Anh Tài","black","menh_cach","life_short","Ngộ tính và tu vi xuất chúng nhưng thọ nguyên giảm 18%.",{lifespanPct:-0.18,tuviPct:0.18,stat:{ngo_tinh:4}}],
  ["mc_pha_tai", "Tán Tài Đồng Tử","black","menh_cach","wealth_poor","Linh thạch khó giữ trong túi nhưng hay vướng vào duyên lạ.",{stonePct:-0.20,eventBonus:0.06,stat:{co_duyen:2}}],
  ["mc_co_doc",  "Thiên Sát Cô Mệnh","black","menh_cach","social_lone","Khó kết ân nhân, dễ gặp phục kích nhưng rèn luyện chiến ý.",{allyRate:-0.40,ambushAdd:0.05,combat:8,stat:{tam_canh:2}}],
  ["mc_suy_van", "Hắc Vận Triền Thân","black","menh_cach","luck_bad","Quẻ thiên cơ hay lệch xấu, nhưng vượt qua được sẽ rắn rỏi dị thường.",{luckBias:-0.05,injRes:0.15,stat:{tam_canh:3}}]
];

// Sửa lỗi typo nhóm của xt_tantu ngay lập tức -> xuat_than
TTTK.TALENTS = RAW_TALENTS.map(t => ({
  id: t[0], name: t[1], rarity: t[2],
  group: t[3] === "xuat_than" ? "xuat_than" : t[3],
  conflictTag: t[4], desc: t[5], mods: t[6] || {}
}));

// Các cặp conflictTag cực đối lập không được xuất hiện cùng nhau trong Mệnh Cách
TTTK.CONFLICT_PAIRS = [
  ["luck_max", "luck_bad"],
  ["luck_high", "luck_bad"],
  ["life_long", "life_short"],
  ["wealth_rich", "wealth_poor"],
  ["social_good", "social_lone"]
];

// 8 Ấn Cộng Hưởng Biến Dị Đỏ (Tự kích hoạt khi có đủ cặp Thiên Phú)
TTTK.TALENT_FUSIONS = [
  { id:"fu_hondon_thien", name:"Hỗn Độn Thiên Mệnh Ấn", req:["tc_hondon","mc_thienmenh"], desc:"Hỗn Độn Đạo Thể + Thiên Mệnh Chi Tử: +35% Tu Vi, +10% Đột Phá, +6 Soft/Hard Cap.", mods:{tuviPct:0.35,btPct:0.10,softBonus:6,hardBonus:6} },
  { id:"fu_thanh_long",   name:"Hoang Cổ Long Thánh Ấn", req:["tc_hoangco","hm_chanlong"], desc:"Hoang Cổ Thánh Thể + Chân Long Huyết: +25% Kháng Lôi, +25 Chiến Lực, +25% Thọ Nguyên.", mods:{tribRes:0.25,combat:25,lifespanPct:0.25,softBonus:4,hardBonus:4} },
  { id:"fu_kiem_tam",     name:"Thái Thượng Kiếm Chủ Ấn", req:["tc_kiemthe","dt_thienkiem"], desc:"Tiên Thiên Kiếm Thể + Nhất Kiếm Phá Vạn Pháp: +20% Tu Vi, +12% Cường Hành, +22 Chiến Lực.", mods:{tuviPct:0.20,forceBt:0.12,combat:22,softBonus:3,hardBonus:4} },
  { id:"fu_loi_nghich",   name:"Cửu Tiêu Nghịch Lôi Ấn", req:["tc_loithe","mc_nghichthien"], desc:"Cửu Tiêu Lôi Thể + Nghịch Thiên Cải Mệnh: +22% Kháng Lôi, +15% Cường Hành, +18% Tu Vi.", mods:{tribRes:0.22,forceBt:0.15,tuviPct:0.18,softBonus:3,hardBonus:4} },
  { id:"fu_truong_phuong",name:"Bất Tử Niết Bàn Ấn",     req:["tc_truongthanh","hm_phuong"], desc:"Trường Thanh Đạo Thể + Thiên Phượng Huyết: +35% Thọ Nguyên, +30% Kháng Thương, +12% Tu Vi.", mods:{lifespanPct:0.35,injRes:0.30,tuviPct:0.12,softBonus:3,hardBonus:4} },
  { id:"fu_thienthu_ngo", name:"Chưởng Đạo Thiên Sư Ấn", req:["db_tienthu","dt_ngodao"], desc:"Thiên Thư Tàn Diệp + Thất Khiếu Linh Lung Tâm: +80% Tốc Độ Lĩnh Ngộ, +22% Tu Vi, +8% Đột Phá.", mods:{manualSpeed:0.80,tuviPct:0.22,btPct:0.08,softBonus:4,hardBonus:4} },
  { id:"fu_dan_binh",     name:"Tiên Đan Thánh Thủ Ấn",  req:["db_binhnho","mc_dan_duyen"], desc:"Lục Ngọc Tiểu Bình + Đan Đạo Kỳ Tài: +40% Hiệu Quả Đan, -40% Đan Độc, +30 Linh Thạch/năm.", mods:{pillBoost:0.40,toxRes:0.40,yearlyStones:30,softBonus:2,hardBonus:3} },
  { id:"fu_vothuong_luan",name:"Cổ Đế Trọng Sinh Ấn",   req:["dt_vothuong","mc_luanhoi"], desc:"Vô Thượng Đạo Tâm + Đại Năng Chuyển Thế: +28% Tu Vi, +12% Đột Phá, +50% Lĩnh Ngộ.", mods:{tuviPct:0.28,btPct:0.12,manualSpeed:0.50,softBonus:5,hardBonus:5} }
];

// 5 Tầng Lĩnh Ngộ Công Pháp
TTTK.MANUAL_LEVELS = [
  { lv:0, name:"Nhập Môn",  need:0,   mult:1.00, btExtra:0.00, softExtra:0 },
  { lv:1, name:"Tiểu Thành",need:100, mult:1.18, btExtra:0.01, softExtra:0 },
  { lv:2, name:"Đại Thành", need:260, mult:1.36, btExtra:0.03, softExtra:1 },
  { lv:3, name:"Viên Mãn",  need:520, mult:1.55, btExtra:0.05, softExtra:1 },
  { lv:4, name:"Hóa Cảnh",  need:900, mult:1.75, btExtra:0.06, softExtra:2 }
];

// 32 Bộ Công Pháp Tu Luyện (5 Phẩm × 9 Hệ, giữ nguyên 16 ID gốc để tương thích ngược save cũ)
TTTK.MANUALS = [
  // --- Bạch Sắc (Phàm Phẩm - 4 bộ) ---
  { id:"m_dan_khi",        name:"Dẫn Khí Cơ Sở Quyết",      rarity:"white",  elem:"vo",   price:40,   tuviPct:0.08, btPct:0.01, stat:{can_cot:1},                  tribRes:0.00, softBase:0, passive:"Khởi đầu bình ổn, phù hợp mọi tán tu." },
  { id:"m_thiet_kim",      name:"Thiết Kim Dưỡng Khí Quyết",rarity:"white",  elem:"kim",  price:48,   tuviPct:0.09, btPct:0.01, stat:{can_cot:1},                  tribRes:0.01, softBase:0, passive:"Tụ kim khí vào gân cốt, +4 Chiến Lực.", extra:{combat:4} },
  { id:"m_hau_tho",        name:"Hậu Thổ Nạp Linh Công",    rarity:"white",  elem:"tho",  price:48,   tuviPct:0.08, btPct:0.02, stat:{can_cot:1,tam_canh:1},       tribRes:0.02, softBase:0, passive:"Đạo cơ trầm ổn, +10% Kháng Đạo Thương.", extra:{injRes:0.10} },
  { id:"m_ngung_hoa",      name:"Ngưng Hỏa Dẫn Dương Quyết",rarity:"white",  elem:"hoa",  price:50,   tuviPct:0.10, btPct:0.01, stat:{can_cot:1},                  tribRes:0.00, softBase:0, passive:"Khí huyết hừng hực, +4 Chiến Lực.", extra:{combat:4} },

  // --- Lục Sắc (Linh Phẩm - 5 bộ) ---
  { id:"m_truong_xuan",    name:"Trường Xuân Công",         rarity:"green",  elem:"moc",  price:110,  tuviPct:0.14, btPct:0.02, stat:{can_cot:2,tam_canh:1},       tribRes:0.02, softBase:0, passive:"+8% Thọ Nguyên, giảm nhẹ suy yếu tuổi già.", extra:{lifespanPct:0.08} },
  { id:"m_kim_cang",       name:"Kim Cương Bất Hoại Kinh",  rarity:"green",  elem:"tho",  price:120,  tuviPct:0.12, btPct:0.02, stat:{can_cot:3},                  tribRes:0.05, softBase:0, passive:"+15% Kháng Đạo Thương, +5 Chiến Lực.", extra:{injRes:0.15,combat:5} },
  { id:"m_thanh_phong_kiem",name:"Thanh Phong Dẫn Kiếm Quyết",rarity:"green",elem:"kiem", price:125,  tuviPct:0.15, btPct:0.02, stat:{ngo_tinh:2,can_cot:1},       tribRes:0.02, softBase:0, passive:"Kiếm khí thanh thoát, +7 Chiến Lực.", extra:{combat:7} },
  { id:"m_linh_thuy",      name:"Linh Thủy Tẩy Mạch Công",  rarity:"green",  elem:"thuy", price:115,  tuviPct:0.14, btPct:0.03, stat:{tam_canh:2,ngo_tinh:1},      tribRes:0.02, softBase:0, passive:"Giảm 15% tích tụ Đan Độc.", extra:{toxRes:0.15} },
  { id:"m_tieu_loi",       name:"Tiểu Lôi Tối Thể Quyết",   rarity:"green",  elem:"loi",  price:130,  tuviPct:0.15, btPct:0.02, stat:{can_cot:2},                  tribRes:0.06, softBase:0, passive:"Mượn điện quang rèn thân, +6 Chiến Lực.", extra:{combat:6} },

  // --- Lam Sắc (Huyền Phẩm - 6 bộ) ---
  { id:"m_thanh_van",      name:"Thanh Vân Ngự Kiếm Quyết", rarity:"blue",   elem:"kiem", price:220,  tuviPct:0.20, btPct:0.04, stat:{ngo_tinh:2,can_cot:2},       tribRes:0.03, softBase:1, passive:"+9 Chiến Lực, tăng tỷ lệ thắng phục kích.", extra:{combat:9} },
  { id:"m_huyen_thuy",     name:"Huyền Thủy Tĩnh Tâm Kinh", rarity:"blue",   elem:"thuy", price:210,  tuviPct:0.19, btPct:0.05, stat:{tam_canh:3,ngo_tinh:1},      tribRes:0.04, softBase:1, passive:"Giảm 20% tích tụ Đan Độc.", extra:{toxRes:0.20} },
  { id:"m_xich_hoa",       name:"Xích Dương Phần Thiên Công",rarity:"blue",  elem:"hoa",  price:240,  tuviPct:0.24, btPct:0.03, stat:{can_cot:3,khi_van:1},        tribRes:0.03, softBase:1, passive:"+10 Chiến Lực, tốc độ tích lũy Tu Vi cao.", extra:{combat:10} },
  { id:"m_canh_kim",       name:"Canh Kim Sát Phạt Kinh",   rarity:"blue",   elem:"kim",  price:235,  tuviPct:0.21, btPct:0.04, stat:{can_cot:3,tam_canh:1},       tribRes:0.04, softBase:1, passive:"Sắc bén vô song, +12 Chiến Lực.", extra:{combat:12} },
  { id:"m_am_sat",         name:"Âm Sát Luyện Hồn Công",    rarity:"blue",   elem:"ma",   price:245,  tuviPct:0.25, btPct:0.03, stat:{ngo_tinh:2,co_duyen:2},      tribRes:0.02, softBase:1, passive:"Tu luyện hung mãnh, +11 Chiến Lực & +10% Linh Thạch.", extra:{combat:11,stonePct:0.10} },
  { id:"m_hoang_tho",      name:"Hoàng Thổ Trấn Sơn Lục",   rarity:"blue",   elem:"tho",  price:225,  tuviPct:0.18, btPct:0.05, stat:{can_cot:3,tam_canh:2},       tribRes:0.06, softBase:1, passive:"+18% Kháng Đạo Thương, +10% Thọ Nguyên.", extra:{injRes:0.18,lifespanPct:0.10} },

  // --- Tử Sắc (Địa Phẩm - 7 bộ) ---
  { id:"m_thai_am",        name:"Thái Âm Nguyệt Hoa Lục",   rarity:"purple", elem:"thuy", price:420,  tuviPct:0.28, btPct:0.06, stat:{ngo_tinh:3,tam_canh:3},      tribRes:0.05, softBase:2, passive:"+18% hiệu quả Đan Dược, tâm cảnh vững chắc.", extra:{pillBoost:0.18} },
  { id:"m_tu_la",          name:"Tu La Huyết Sát Quyết",    rarity:"purple", elem:"ma",   price:450,  tuviPct:0.32, btPct:0.04, stat:{can_cot:4,co_duyen:1},       tribRes:0.04, softBase:2, passive:"+16 Chiến Lực, +15% Linh Thạch thu nhập.", extra:{combat:16,stonePct:0.15} },
  { id:"m_cuu_chuyen",     name:"Cửu Chuyển Kim Đan Kinh",  rarity:"purple", elem:"hoa",  price:480,  tuviPct:0.27, btPct:0.08, stat:{can_cot:3,ngo_tinh:3},       tribRes:0.06, softBase:2, passive:"-25% Kháng Dược, giảm 25% Đan Độc.", extra:{pillResCut:0.25,toxRes:0.25} },
  { id:"m_bac_minh",       name:"Bắc Minh Thôn Linh Công",  rarity:"purple", elem:"vo",   price:460,  tuviPct:0.34, btPct:0.05, stat:{ngo_tinh:3,co_duyen:2},      tribRes:0.04, softBase:2, passive:"Hấp linh vạn vật, +8% Linh Thạch thu nhập.", extra:{stonePct:0.08} },
  { id:"m_thanh_lien",     name:"Thanh Liên Tạo Hóa Quyết", rarity:"purple", elem:"moc",  price:440,  tuviPct:0.29, btPct:0.06, stat:{can_cot:3,tam_canh:3},       tribRes:0.06, softBase:2, passive:"+14% Thọ Nguyên, +15% Kháng Thương.", extra:{lifespanPct:0.14,injRes:0.15} },
  { id:"m_bach_de_kim",    name:"Bạch Đế Kim Hoàng Kinh",   rarity:"purple", elem:"kim",  price:470,  tuviPct:0.30, btPct:0.06, stat:{can_cot:4,khi_van:2},        tribRes:0.07, softBase:2, passive:"+16 Chiến Lực, giảm 15% hao mòn Pháp Bảo.", extra:{combat:16,duraSave:0.15} },
  { id:"m_cuu_cung_loi",   name:"Cửu Cung Thiên Lôi Quyết", rarity:"purple", elem:"loi",  price:475,  tuviPct:0.31, btPct:0.05, stat:{can_cot:4,ngo_tinh:2},       tribRes:0.11, softBase:2, passive:"+14 Chiến Lực, +5% Cường Hành Xung Quan.", extra:{combat:14,forceBt:0.05} },

  // --- Cam Kim (Thiên Phẩm - 6 bộ) ---
  { id:"m_loi_de",         name:"Lôi Đế Cửu Biến",          rarity:"orange", elem:"loi",  price:850,  tuviPct:0.38, btPct:0.08, stat:{can_cot:5,tam_canh:3},       tribRes:0.16, softBase:3, passive:"+16% Kháng Lôi, +18 Chiến Lực, cực hợp Thôn Lôi.", extra:{combat:18} },
  { id:"m_thai_hu",        name:"Thái Hư Ngự Kiếm Chân Kinh",rarity:"orange",elem:"kiem", price:880,  tuviPct:0.40, btPct:0.09, stat:{ngo_tinh:5,can_cot:3},       tribRes:0.08, softBase:3, passive:"+20 Chiến Lực, +8% Cường Hành Xung Quan.", extra:{combat:20,forceBt:0.08} },
  { id:"m_vanco_truong",   name:"Vạn Cổ Trường Thanh Quyết",rarity:"orange", elem:"moc",  price:820,  tuviPct:0.35, btPct:0.08, stat:{can_cot:4,tam_canh:4},       tribRes:0.10, softBase:3, passive:"+20% Thọ Nguyên, +25% Kháng Đạo Thương.", extra:{lifespanPct:0.20,injRes:0.25} },
  { id:"m_thien_co",       name:"Thiên Cơ Diễn Đạo Kinh",   rarity:"orange", elem:"vo",   price:900,  tuviPct:0.37, btPct:0.10, stat:{ngo_tinh:5,khi_van:4},       tribRes:0.08, softBase:3, passive:"+8% Tỷ lệ Kỳ Ngộ, +3% lệch cát Quẻ Thiên Cơ.", extra:{eventBonus:0.08,luckBias:0.03} },
  { id:"m_dai_nhat_hoa",   name:"Đại Nhật Phần Thiên Đế Điển",rarity:"orange",elem:"hoa", price:870,  tuviPct:0.42, btPct:0.08, stat:{can_cot:5,khi_van:3},        tribRes:0.09, softBase:3, passive:"+21 Chiến Lực, +15% hiệu quả Đan Dược.", extra:{combat:21,pillBoost:0.15} },
  { id:"m_u_minh_ma",      name:"U Minh Thôn Thiên Ma Công",rarity:"orange", elem:"ma",   price:890,  tuviPct:0.44, btPct:0.07, stat:{can_cot:5,co_duyen:4},       tribRes:0.08, softBase:3, passive:"+24 Chiến Lực, +20% Linh Thạch thu nhập.", extra:{combat:24,stonePct:0.20} },

  // --- Chu Sa (Tiên Phẩm - 4 bộ) ---
  { id:"m_hon_don",        name:"Hỗn Độn Khai Thiên Đế Kinh",rarity:"red",   elem:"vo",   price:1800, tuviPct:0.52, btPct:0.12, stat:{can_cot:6,ngo_tinh:6,tam_canh:4},tribRes:0.15,softBase:5,passive:"Tiên phẩm tối thượng: +22 Chiến Lực, +10% Cường Hành.", extra:{combat:22,forceBt:0.10} },
  { id:"m_thai_thuong",    name:"Thái Thượng Vong Tình Thiên Thư",rarity:"red",elem:"vo", price:1750, tuviPct:0.48, btPct:0.14, stat:{ngo_tinh:6,tam_canh:6,khi_van:4},tribRes:0.14,softBase:5,passive:"+15% Thọ Nguyên, +20% Kháng Thương & +4% Lệch Cát.", extra:{lifespanPct:0.15,injRes:0.20,luckBias:0.04} },
  { id:"m_bat_diet_tho",   name:"Bất Diệt Hậu Thổ Hoàng Kinh",rarity:"red",  elem:"tho",  price:1780, tuviPct:0.46, btPct:0.13, stat:{can_cot:7,tam_canh:5,khi_van:3},tribRes:0.20,softBase:5,passive:"+25% Thọ Nguyên, +35% Kháng Thương, +18 Chiến Lực.", extra:{lifespanPct:0.25,injRes:0.35,combat:18} },
  { id:"m_cuu_thien_thuy", name:"Cửu Thiên Thái Thủy Chân Kinh",rarity:"red",elem:"thuy", price:1820, tuviPct:0.50, btPct:0.13, stat:{ngo_tinh:6,tam_canh:6,co_duyen:4},tribRes:0.16,softBase:5,passive:"-35% Đan Độc, +25% hiệu quả Đan & +30% Tốc Độ Lĩnh Ngộ.", extra:{toxRes:0.35,pillBoost:0.25,manualSpeed:0.30} }
];

// 26 Bộ Võ Kỹ Chiến Đấu & Hộ Đạo (5 Phẩm × 9 Hệ, 5 Tầng Lĩnh Ngộ)
TTTK.SKILLS = [
  // --- Bạch Sắc (Phàm Phẩm - 4 bộ) ---
  { id:"s_co_so_quyen",     name:"Cơ Sở Dưỡng Thân Quyền",  rarity:"white",  elem:"vo",   price:35,   combat:5,  tribRes:0.02, injRes:0.05, btPct:0.00, forceBt:0.00, stat:{can_cot:1}, passive:"Quyền pháp nhập môn giúp cường thân hộ thể." },
  { id:"s_du_phong_bo",     name:"Du Phong Đạp Vân Bộ",     rarity:"white",  elem:"moc",  price:45,   combat:4,  tribRes:0.02, injRes:0.08, btPct:0.01, forceBt:0.00, stat:{co_duyen:1}, passive:"Thân pháp linh hoạt, giảm rủi ro dính Đạo Thương." },
  { id:"s_pha_thach_chuong",name:"Phá Thạch Chấn Sơn Chưởng",rarity:"white", elem:"tho",  price:50,   combat:7,  tribRes:0.03, injRes:0.08, btPct:0.00, forceBt:0.02, stat:{can_cot:1}, passive:"Chưởng lực trầm hậu, đỡ đòn trực diện vững vàng." },
  { id:"s_hoa_dien_chi",    name:"Hỏa Diễm Điểm Tinh Chỉ",  rarity:"white",  elem:"hoa",  price:50,   combat:8,  tribRes:0.01, injRes:0.03, btPct:0.01, forceBt:0.01, stat:{ngo_tinh:1}, passive:"Hỏa chỉ sắc bén, uy lực thực chiến nổi trội ở Hạ Giới." },

  // --- Lục Sắc (Linh Phẩm - 5 bộ) ---
  { id:"s_thanh_moc_trien", name:"Thanh Mộc Triền Thân Quyết",rarity:"green",elem:"moc",  price:110,  combat:8,  tribRes:0.04, injRes:0.12, btPct:0.01, forceBt:0.00, stat:{can_cot:1,tam_canh:1}, passive:"Dây linh mộc hộ thể, giảm sát thương & kéo dài sinh cơ." },
  { id:"s_kim_quang_tram",  name:"Kim Quang Phá Giáp Trảm", rarity:"green",  elem:"kim",  price:120,  combat:12, tribRes:0.03, injRes:0.06, btPct:0.01, forceBt:0.02, stat:{can_cot:2}, passive:"Ánh kim sắc bén xuyên giáp, dễ phản sát phục kích." },
  { id:"s_lac_anh_kiem",    name:"Lạc Anh Phi Hoa Kiếm",    rarity:"green",  elem:"kiem", price:125,  combat:12, tribRes:0.03, injRes:0.08, btPct:0.02, forceBt:0.02, stat:{ngo_tinh:2}, passive:"Kiếm chiêu biến ảo khó lường, nâng cao ngộ tính." },
  { id:"s_thuy_long_quyen", name:"Thủy Long Quyển Lãng",    rarity:"green",  elem:"thuy", price:115,  combat:10, tribRes:0.05, injRes:0.10, btPct:0.01, forceBt:0.00, stat:{tam_canh:2}, passive:"Lấy nhu khắc cương, hóa giải trùng kích thiên lôi." },
  { id:"s_kinh_loi_chi",    name:"Kinh Lôi Phá Không Chỉ",  rarity:"green",  elem:"loi",  price:130,  combat:13, tribRes:0.06, injRes:0.05, btPct:0.01, forceBt:0.03, stat:{can_cot:2}, passive:"Tốc độ như điện, kháng lôi và xung quan hiệu quả." },

  // --- Lam Sắc (Huyền Phẩm - 5 bộ) ---
  { id:"s_ngu_kiem_thuat",  name:"Thanh Vân Ngự Kiếm Thuật",rarity:"blue",   elem:"kiem", price:220,  combat:17, tribRes:0.05, injRes:0.10, btPct:0.02, forceBt:0.04, stat:{ngo_tinh:2,can_cot:1}, passive:"Ngự kiếm ngàn dặm lấy thủ cấp địch, phá bình cảnh sắc bén." },
  { id:"s_huyen_bang_an",   name:"Huyền Băng Phong Thiên Ấn",rarity:"blue",  elem:"thuy", price:215,  combat:14, tribRes:0.07, injRes:0.15, btPct:0.03, forceBt:0.02, stat:{tam_canh:3}, passive:"Hàn băng hộ thân, giảm mạnh thương tích khi gặp biến cố." },
  { id:"s_phan_thien_chuong",name:"Phần Thiên Liệt Diễm Chưởng",rarity:"blue",elem:"hoa", price:230,  combat:19, tribRes:0.05, injRes:0.08, btPct:0.02, forceBt:0.04, stat:{can_cot:2,khi_van:1}, passive:"Chưởng phong rực cháy, uy lực sát thương bậc nhất Lam Phẩm." },
  { id:"s_bach_ho_trao",    name:"Bạch Hổ Canh Kim Trảo",   rarity:"blue",   elem:"kim",  price:235,  combat:20, tribRes:0.05, injRes:0.09, btPct:0.02, forceBt:0.04, stat:{can_cot:3}, passive:"Sát phạt quyết đoán, áp đảo Túc Địch." },
  { id:"s_huyet_anh_dao",   name:"Huyết Ảnh Đoạt Mệnh Đao", rarity:"blue",   elem:"ma",   price:240,  combat:21, tribRes:0.04, injRes:0.06, btPct:0.02, forceBt:0.05, stat:{can_cot:2,co_duyen:1}, passive:"Đao pháp ma đạo hung hãn, tăng mạnh Cường Hành Xung Quan." },

  // --- Tử Sắc (Địa Phẩm - 5 bộ) ---
  { id:"s_tu_la_huyet_tram",name:"Tu La Huyết Hải Trảm",    rarity:"purple", elem:"ma",   price:450,  combat:28, tribRes:0.07, injRes:0.12, btPct:0.03, forceBt:0.06, stat:{can_cot:3,co_duyen:2}, passive:"Một đao chém ra huyết hải ngập trời, trấn áp cường địch." },
  { id:"s_nguyet_hoa_kiem", name:"Nguyệt Hoa Lưu Quang Kiếm",rarity:"purple",elem:"thuy", price:430,  combat:23, tribRes:0.10, injRes:0.16, btPct:0.04, forceBt:0.03, stat:{ngo_tinh:3,tam_canh:2}, passive:"Ánh trăng nhu hòa mà sắc lạnh, bảo hộ nguyên thần khi độ kiếp." },
  { id:"s_thanh_lien_kiem_ca",name:"Thanh Liên Kiếm Ca",    rarity:"purple", elem:"moc",  price:440,  combat:24, tribRes:0.09, injRes:0.18, btPct:0.04, forceBt:0.04, stat:{can_cot:2,ngo_tinh:3}, passive:"Kiếm sinh thanh liên, công thủ toàn diện & kháng thương cực tốt." },
  { id:"s_ban_son_an",      name:"Bàn Sơn Trấn Nhạc Ấn",    rarity:"purple", elem:"tho",  price:445,  combat:25, tribRes:0.12, injRes:0.22, btPct:0.03, forceBt:0.04, stat:{can_cot:4,tam_canh:2}, passive:"Lấy thế núi thái sơn đè kiếp lôi, phòng ngự kiên bất khả phá." },
  { id:"s_cuu_loi_thien_la",name:"Cửu Lôi Thiên La Chưởng", rarity:"purple", elem:"loi",  price:460,  combat:26, tribRes:0.14, injRes:0.12, btPct:0.03, forceBt:0.05, stat:{can_cot:3,tam_canh:2}, passive:"Triệu hồi lưới sét hộ thân, cực kỳ thích hợp vượt Lôi Kiếp." },

  // --- Cam Kim (Thiên Phẩm - 4 bộ) ---
  { id:"s_loi_dinh_van_quan",name:"Lôi Đình Vạn Quân Ấn",   rarity:"orange", elem:"loi",  price:860,  combat:34, tribRes:0.18, injRes:0.16, btPct:0.05, forceBt:0.08, stat:{can_cot:4,tam_canh:3}, passive:"Hiệu lệnh thiên lôi, Thôn Lôi Đoán Thể như cá gặp nước." },
  { id:"s_thai_hu_kiem_vuc",name:"Thái Hư Vạn Kiếm Vực",    rarity:"orange", elem:"kiem", price:880,  combat:38, tribRes:0.12, injRes:0.16, btPct:0.06, forceBt:0.09, stat:{ngo_tinh:4,can_cot:3}, passive:"Mở ra kiếm vực hư không, vạn kiếm tề phát phá tan bình cảnh." },
  { id:"s_van_moc_hoi_xuan",name:"Vạn Mộc Hồi Xuân Quyết",  rarity:"orange", elem:"moc",  price:830,  combat:28, tribRes:0.14, injRes:0.28, btPct:0.05, forceBt:0.04, stat:{can_cot:4,tam_canh:4}, passive:"Sinh cơ vô tận hộ thân, kháng Đạo Thương đứng đầu Thiên Phẩm." },
  { id:"s_dai_nhat_kim_o",  name:"Đại Nhật Kim Ô Trảm",     rarity:"orange", elem:"hoa",  price:870,  combat:37, tribRes:0.13, injRes:0.14, btPct:0.05, forceBt:0.07, stat:{can_cot:4,khi_van:3}, passive:"Hóa thân Thái Dương Kim Ô thiêu rụi mọi kiếp nạn." },

  // --- Chu Sa (Tiên Phẩm - 3 bộ) ---
  { id:"s_hon_don_khai_thien_tram",name:"Hỗn Độn Khai Thiên Trảm",rarity:"red",elem:"vo",price:1800, combat:48, tribRes:0.20, injRes:0.24, btPct:0.08, forceBt:0.12, stat:{can_cot:5,ngo_tinh:5,tam_canh:3}, passive:"Một trảm phân định thanh trọc, chém nát thiên kiếp." },
  { id:"s_thai_thuong_kiem_quyet",name:"Thái Thượng Vô Tình Kiếm",rarity:"red",elem:"vo",price:1780, combat:45, tribRes:0.19, injRes:0.26, btPct:0.09, forceBt:0.10, stat:{ngo_tinh:5,tam_canh:5,khi_van:3}, passive:"Đạt tới cảnh giới vô tình bất động, tâm ma và lôi kiếp khó xâm." },
  { id:"s_u_minh_diet_the", name:"U Minh Diệt Thế Ma Quyền",rarity:"red",    elem:"ma",   price:1820, combat:54, tribRes:0.16, injRes:0.20, btPct:0.07, forceBt:0.12, stat:{can_cot:6,co_duyen:4,tam_canh:2}, passive:"Chiến lực ma đạo tối thượng, nghiền nát mọi Túc Địch thượng giới." }
];

// 14 Tuyệt Thế Liên Chiêu (Ghép đúng cặp Công Pháp + Võ Kỹ; tự kích hoạt & có nút Kích Hoạt Nhanh)
TTTK.COMBOS = [
  { id:"cb_nguphong",  name:"Ngự Phong Đạp Vân",          rarity:"white",  manual:"m_dan_khi",       skill:"s_du_phong_bo",             desc:"+12% Tu Vi, +8 Chiến Lực, +4% Kỳ Ngộ.",                                mods:{tuviPct:0.12,combat:8,eventBonus:0.04} },
  { id:"cb_hoangtho",  name:"Bất Hoại Phá Thạch",         rarity:"green",  manual:"m_kim_cang",      skill:"s_pha_thach_chuong",        desc:"+10% Tu Vi, +12 Chiến Lực, +15% Kháng Thương, +5% Kháng Lôi.",        mods:{tuviPct:0.10,combat:12,injRes:0.15,tribRes:0.05} },
  { id:"cb_truongxuan",name:"Xuân Mộc Sinh Tức",          rarity:"green",  manual:"m_truong_xuan",   skill:"s_thanh_moc_trien",         desc:"+14% Tu Vi, +12% Thọ Nguyên, +15% Kháng Thương.",                     mods:{tuviPct:0.14,lifespanPct:0.12,injRes:0.15} },
  { id:"cb_thanhvan",  name:"Thanh Vân Kiếm Trận",        rarity:"blue",   manual:"m_thanh_van",     skill:"s_ngu_kiem_thuat",          desc:"+18% Tu Vi, +4% Đột Phá, +18 Chiến Lực, +1 Soft Cap.",                mods:{tuviPct:0.18,btPct:0.04,combat:18,softBonus:1} },
  { id:"cb_huyenthuy", name:"Huyền Băng Tĩnh Vực",        rarity:"blue",   manual:"m_huyen_thuy",    skill:"s_huyen_bang_an",           desc:"+16% Tu Vi, +5% Đột Phá, +18% Kháng Thương, -20% Đan Độc.",           mods:{tuviPct:0.16,btPct:0.05,injRes:0.18,toxRes:0.20,softBonus:1} },
  { id:"cb_xichduong", name:"Xích Dương Phần Không",      rarity:"blue",   manual:"m_xich_hoa",      skill:"s_phan_thien_chuong",       desc:"+20% Tu Vi, +4% Đột Phá, +22 Chiến Lực, +5% Cường Hành.",             mods:{tuviPct:0.20,btPct:0.04,combat:22,forceBt:0.05,softBonus:1} },
  { id:"cb_canhkim",   name:"Canh Kim Sát Phạt",          rarity:"blue",   manual:"m_canh_kim",      skill:"s_bach_ho_trao",            desc:"+16% Tu Vi, +24 Chiến Lực, +12% Linh Thạch, +1 Soft Cap.",            mods:{tuviPct:0.16,combat:24,stonePct:0.12,softBonus:1} },
  { id:"cb_tula",      name:"Tu La Huyết Hải",            rarity:"purple", manual:"m_tu_la",         skill:"s_tu_la_huyet_tram",        desc:"+24% Tu Vi, +5% Đột Phá, +30 Chiến Lực, +15% Linh Thạch, +2 Soft Cap.",mods:{tuviPct:0.24,btPct:0.05,combat:30,stonePct:0.15,softBonus:2} },
  { id:"cb_thaiam",    name:"Quảng Hàn Nguyệt Vực",       rarity:"purple", manual:"m_thai_am",       skill:"s_nguyet_hoa_kiem",         desc:"+22% Tu Vi, +6% Đột Phá, +12% Kháng Lôi, +20% Lĩnh Ngộ, +2 Soft Cap.", mods:{tuviPct:0.22,btPct:0.06,tribRes:0.12,manualSpeed:0.20,softBonus:2} },
  { id:"cb_thanhlien", name:"Thanh Liên Kiếm Vực",        rarity:"purple", manual:"m_thanh_lien",    skill:"s_thanh_lien_kiem_ca",      desc:"+22% Tu Vi, +6% Đột Phá, +24 Chiến Lực, +15% Thọ Nguyên, +2 Soft Cap.",mods:{tuviPct:0.22,btPct:0.06,combat:24,lifespanPct:0.15,softBonus:2} },
  { id:"cb_loide",     name:"Lôi Đế Diệt Thế Trận",       rarity:"orange", manual:"m_loi_de",        skill:"s_loi_dinh_van_quan",       desc:"+28% Tu Vi, +7% Đột Phá, +20% Kháng Lôi, +32 Chiến Lực, +3 Soft Cap.", mods:{tuviPct:0.28,btPct:0.07,tribRes:0.20,combat:32,forceBt:0.08,softBonus:3} },
  { id:"cb_thaihu",    name:"Thái Hư Vạn Kiếm Quy Tông",  rarity:"orange", manual:"m_thai_hu",       skill:"s_thai_hu_kiem_vuc",        desc:"+30% Tu Vi, +8% Đột Phá, +38 Chiến Lực, +10% Cường Hành, +3 Soft Cap.",mods:{tuviPct:0.30,btPct:0.08,combat:38,forceBt:0.10,softBonus:3} },
  { id:"cb_vanco",     name:"Vạn Cổ Bất Tử Thụ",          rarity:"orange", manual:"m_vanco_truong",  skill:"s_van_moc_hoi_xuan",        desc:"+26% Tu Vi, +7% Đột Phá, +25% Thọ Nguyên, +30% Kháng Thương, +3 Soft Cap.",mods:{tuviPct:0.26,btPct:0.07,lifespanPct:0.25,injRes:0.30,softBonus:3} },
  { id:"cb_hondon",    name:"Hỗn Độn Khai Thiên",         rarity:"red",    manual:"m_hon_don",       skill:"s_hon_don_khai_thien_tram", desc:"+40% Tu Vi, +12% Đột Phá, +48 Chiến Lực, +22% Kháng Lôi, +5 Soft/Hard Cap.",mods:{tuviPct:0.40,btPct:0.12,combat:48,tribRes:0.22,forceBt:0.12,softBonus:5,hardBonus:5} }
];

// 12 Pháp Bảo (5 Phẩm Cấp, 2 Ô: defense / cultivate, có Độ Bền 100)
TTTK.ARTIFACTS = [
  { id:"a_moc_thu",   name:"Thanh Mộc Hộ Thân Phù", rarity:"white",  slot:"defense",   price:60,   maxDura:100, mods:{tribRes:0.05,combat:4},           desc:"Phù bảo phòng ngự cơ bản, giảm nhẹ uy lực phục kích và lôi kiếp." },
  { id:"a_huyen_giap",name:"Huyền Thiết Linh Giáp", rarity:"green",  slot:"defense",   price:150,  maxDura:100, mods:{tribRes:0.08,injRes:0.15,combat:8},desc:"Linh giáp rèn từ huyền thiết, hộ thân vững chãi." },
  { id:"a_thanh_kiem",name:"Thanh Sương Cổ Kiếm",   rarity:"blue",   slot:"defense",   price:320,  maxDura:100, mods:{tribRes:0.10,combat:15},          desc:"Kiếm khí lẫm liệt, khắc chế túc địch và đánh tan thiên lôi." },
  { id:"a_kim_chung", name:"Cửu Long Kim Chung",    rarity:"purple", slot:"defense",   price:680,  maxDura:100, mods:{tribRes:0.16,injRes:0.25,combat:16},desc:"Chuông vàng hộ thể, gánh trọn nhiều đợt thiên kiếp." },
  { id:"a_thai_cuc",  name:"Thái Cực Đạo Đồ",       rarity:"orange", slot:"defense",   price:1300, maxDura:100, mods:{tribRes:0.22,injRes:0.30,combat:22,btPct:0.04},desc:"Âm dương luân chuyển, hóa giải kiếp lôi thành linh lực." },
  { id:"a_dong_hoang",name:"Đông Hoàng Cổ Chung",   rarity:"red",    slot:"defense",   price:2600, maxDura:100, mods:{tribRes:0.30,injRes:0.40,combat:30,btPct:0.06},desc:"Chí bảo hỗn độn trấn áp chư thiên, một tiếng chuông định càn khôn." },

  { id:"a_tu_linh_b", name:"Tụ Linh Ngọc Bội",      rarity:"white",  slot:"cultivate", price:70,   maxDura:100, mods:{tuviPct:0.08},                    desc:"Ngọc bội tụ linh nhẹ nhàng, tăng tốc độ tu luyện." },
  { id:"a_thanh_tam", name:"Thanh Tâm Liên Đài",    rarity:"green",  slot:"cultivate", price:160,  maxDura:100, mods:{tuviPct:0.12,btPct:0.02},         desc:"Đài sen định thần, giúp tĩnh tâm đột phá." },
  { id:"a_tu_ngoc",   name:"Tử Khí Tụ Linh Đỉnh",   rarity:"blue",   slot:"cultivate", price:340,  maxDura:100, mods:{tuviPct:0.18,pillBoost:0.15},     desc:"Lò đỉnh tụ linh, tăng hiệu quả luyện hóa đan dược." },
  { id:"a_ngodao_tra",name:"Ngộ Đạo Cổ Trà Thụ Nhánh",rarity:"purple",slot:"cultivate",price:720,  maxDura:100, mods:{tuviPct:0.22,manualSpeed:0.30,btPct:0.04},desc:"Tỏa hương ngộ đạo, đẩy mạnh tốc độ lĩnh ngộ công pháp." },
  { id:"a_tinh_than", name:"Tinh Thần Tụ Linh Bàn", rarity:"orange", slot:"cultivate", price:1350, maxDura:100, mods:{tuviPct:0.30,btPct:0.06,eventBonus:0.06},desc:"Trận bàn dẫn tinh quang, tu vi tăng tiến thần tốc." },
  { id:"a_tao_hoa",   name:"Tạo Hóa Ngọc Điệp Tàn Phiến",rarity:"red",slot:"cultivate",price:2800, maxDura:100, mods:{tuviPct:0.42,btPct:0.10,manualSpeed:0.50,eventBonus:0.08},desc:"Mảnh vỡ chí bảo khai thiên, ẩn chứa ba ngàn đại đạo pháp tắc." }
];

// Vật Phẩm & Đan Dược
TTTK.ITEMS = [
  { id:"dan_tulin",  name:"Tụ Linh Đan",     rarity:"white",  type:"pill",   price:35,  tuvi:90,   tox:6,  desc:"Bồi bổ linh lực trực tiếp (+Tu Vi, tăng nhẹ Đan Độc)." },
  { id:"dan_trucco", name:"Trúc Cơ Đan",     rarity:"green",  type:"btpill", price:95,  btBuff:0.14,tox:8, desc:"Tăng +14% tỷ lệ Đột Phá lần tới & hỗ trợ phá Bình Cảnh." },
  { id:"dan_ketdan", name:"Kết Kim Đan",     rarity:"blue",   type:"btpill", price:240, btBuff:0.18,tox:10,desc:"Linh đan thượng hạng: +18% tỷ lệ Đột Phá lần tới & phá Bình Cảnh." },
  { id:"dan_nguyen", name:"Hóa Anh Đan",     rarity:"purple", type:"btpill", price:520, btBuff:0.22,tox:12,desc:"Bảo đan trung giới: +22% tỷ lệ Đột Phá lần tới & +Tu Vi lớn.", tuvi:450 },
  { id:"dan_thanh",  name:"Thanh Tâm Giải Độc Đan",rarity:"green",type:"detox",price:70, detox:28,  tox:0,  desc:"Bài trừ 28 điểm Đan Độc và thanh lọc kinh mạch." },
  { id:"dan_hoixuan",name:"Hồi Xuân Dưỡng Đạo Đan",rarity:"blue", type:"heal", price:120, heal:28,   tox:4,  desc:"Chữa trị 28 điểm Đạo Thương, ổn định bản nguyên." },
  { id:"dan_tho",    name:"Diên Thọ Linh Quả",rarity:"purple",type:"life",   price:380, life:35,   tox:5,  desc:"Gia tăng trực tiếp +35 năm Thọ Nguyên (giảm hiệu lực nếu dùng nhiều lần)." },
  { id:"dan_ngodao", name:"Ngộ Đạo Linh Trà",rarity:"blue",   type:"manual", price:160, mexp:140,  tox:0,  desc:"Tăng +140 điểm Lĩnh Ngộ cho Công Pháp Chủ Tu hiện tại." },
  { id:"tinh_hoa",   name:"Tinh Hoa Tu Sửa", rarity:"green",  type:"repair", price:65,  repair:35, tox:0,  desc:"Phục hồi +35 Độ Bền cho Pháp Bảo đang trang bị." }
];

// 6 Thiên Thời Động (World Shifts, xoay vòng mỗi 80-150 năm)
TTTK.WORLD_ERAS = [
  { id:"thai_binh",  name:"Thái Bình Thịnh Thế",   color:"#2d6a4f", tuviMult:1.05, priceMult:0.92, btBonus:0.02, tribDelta:0.00, ambushDelta:-0.02, desc:"Thiên địa hòa thuận, tu hành êm ả, giá cả đấu giá dịu nhẹ." },
  { id:"trieu_tich", name:"Linh Khí Triều Tịch",   color:"#275dad", tuviMult:1.30, priceMult:1.05, btBonus:0.04, tribDelta:0.00, ambushDelta:0.05,  desc:"+30% Tu Vi/năm, +4% Đột Phá, nhưng tranh đoạt tăng cao (+5% phục kích)." },
  { id:"mat_phap",   name:"Mạt Pháp Khô Kiệt",     color:"#6b655c", tuviMult:0.72, priceMult:1.35, btBonus:-0.03,tribDelta:-0.03,ambushDelta:0.02,  desc:"-28% Tu Vi/năm, vật giá tăng 35%; thời cơ tích trữ và mài giũa tâm cảnh." },
  { id:"yeu_trieu",  name:"Yêu Thú Đại Triều",     color:"#b85d19", tuviMult:1.00, priceMult:1.10, btBonus:0.00, tribDelta:0.02, ambushDelta:0.07,  desc:"Yêu thú hoành hành, dễ dính thương tích nhưng nhiều cơ hội săn yêu hạch đổi bảo." },
  { id:"bao_loan",   name:"Thiên Đạo Bạo Loạn",    color:"#b33a2b", tuviMult:1.08, priceMult:1.15, btBonus:-0.04,tribDelta:0.12, ambushDelta:0.04,  desc:"Lôi Kiếp hung hiểm hơn (+12% áp lực), nhưng vượt kiếp nhận Thiên Đạo Tẩy Lễ (+3 chỉ số & +2 Soft Cap)." },
  { id:"hong_mong",  name:"Hồng Mông Sơ Khai",     color:"#7b2cbf", tuviMult:1.45, priceMult:1.20, btBonus:0.06, tribDelta:0.04, ambushDelta:0.03,  desc:"Kỷ nguyên ngàn năm hiếm gặp: +45% Tu Vi, +6% Đột Phá, xác suất Kỳ Ngộ tăng mạnh." }
];

// 6 Lời Thề Thiên Đạo Khổ Hạnh (Challenge Vows)
TTTK.VOWS = [
  { id:"vo_dan",    name:"Vô Đan Chi Đạo",      mult:0.35, title:"Vô Đan Kiếm Tôn",    desc:"Cấm sử dụng mọi loại Đan Dược tăng Tu Vi / Đột Phá (chỉ được dùng giải độc/trị thương/tu sửa)." },
  { id:"doan_menh", name:"Đoản Mệnh Thiên Tài", mult:0.35, title:"Tranh Thời Đạo Chủ", desc:"Giảm 28% Thọ Nguyên cơ bản mọi cảnh giới, nhưng +12% Tu Vi/năm." },
  { id:"thien_sat", name:"Thiên Sát Cô Tinh",   mult:0.30, title:"Độc Hành Sát Đế",    desc:"Không thể kết giao Ân Nhân, tăng +6% nguy cơ bị Túc Địch phục kích." },
  { id:"nghich_the",name:"Nghịch Thiên Thân Thể",mult:0.40,title:"Nghịch Mệnh Chí Tôn",desc:"Mọi Lôi Kiếp hung hiểm hơn +12%, Đột Phá cơ bản giảm 6%." },
  { id:"tam_ma",    name:"Tâm Ma Triền Thân",   mult:0.30, title:"Trấn Ma Cổ Đế",      desc:"Đột Phá thất bại luôn dính Đạo Thương nặng và giảm thêm Tâm Cảnh." },
  { id:"ban_han",   name:"Bần Hàn Tán Tu",      mult:0.25, title:"Hàn Môn Tiên Tôn",   desc:"Khởi đầu 0 Linh Thạch, thu nhập Linh Thạch giảm 30%, giá cả tăng 20%." }
];

TTTK.getById = function(list, id){ return list.find(x => x.id === id) || null; };
})(window);
