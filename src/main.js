
// ========================================
// NASM-CPT 肌肉解剖資料庫
// ========================================

function getAnatomyInfo(name) {

  const n = String(name || "").toLowerCase();

  // 肱二頭肌 Biceps Brachii
  if (n.includes("biceps brachii")) {

    if (n.includes("long head")) {
      return {
        chinese: "肱二頭肌－長頭",
        origin: "肩胛骨盂上結節 Supraglenoid tubercle of scapula",
        insertion: "橈骨粗隆 Radial tuberosity；並經肱二頭肌腱膜連接前臂筋膜",
        action: "屈肘、前臂旋後；協助肩關節屈曲",
        innervation: "肌皮神經 Musculocutaneous nerve (C5–C6)",
        exam: "長頭起於肩胛骨盂上結節；主要功能包括屈肘及前臂旋後。"
      };
    }

    if (n.includes("short head")) {
      return {
        chinese: "肱二頭肌－短頭",
        origin: "肩胛骨喙突 Coracoid process of scapula",
        insertion: "橈骨粗隆 Radial tuberosity；並經肱二頭肌腱膜連接前臂筋膜",
        action: "屈肘、前臂旋後；協助肩關節屈曲",
        innervation: "肌皮神經 Musculocutaneous nerve (C5–C6)",
        exam: "短頭起於肩胛骨喙突；與長頭共同完成屈肘及前臂旋後。"
      };
    }
  }

  // 肱三頭肌 Triceps Brachii
  if (n.includes("triceps brachii")) {

    if (n.includes("long head")) {
      return {
        chinese: "肱三頭肌－長頭",
        origin: "肩胛骨盂下結節 Infraglenoid tubercle of scapula",
        insertion: "尺骨鷹嘴 Olecranon process of ulna",
        action: "伸展肘關節；協助肩關節伸展及內收",
        innervation: "橈神經 Radial nerve (C6–C8)",
        exam: "長頭跨越肩關節，除了伸肘，也參與肩關節伸展及內收。"
      };
    }

    if (n.includes("lateral head")) {
      return {
        chinese: "肱三頭肌－外側頭",
        origin: "肱骨橈神經溝以上的後側面 Posterior humerus, superior to radial groove",
        insertion: "尺骨鷹嘴 Olecranon process of ulna",
        action: "伸展肘關節 Elbow extension",
        innervation: "橈神經 Radial nerve (C6–C8)",
        exam: "外側頭參與肘關節伸展。"
      };
    }

    if (n.includes("medial head")) {
      return {
        chinese: "肱三頭肌－內側頭",
        origin: "肱骨橈神經溝以下的後側面 Posterior humerus, inferior to radial groove",
        insertion: "尺骨鷹嘴 Olecranon process of ulna",
        action: "伸展肘關節 Elbow extension",
        innervation: "橈神經 Radial nerve (C6–C8)",
        exam: "內側頭參與肘關節伸展。"
      };
    }
  }

  // 尚未建立資料的肌肉
  return null;
}


// ========================================
// 顯示肌肉解剖資料
// ========================================

function showMuscle(mesh) {

  const info = getMuscleInfo(mesh);
  const anatomy = getAnatomyInfo(info.name);

  details.innerHTML = "";

  addDetail("English Name", info.name);

  addDetail(
    "中文名稱",
    anatomy ? anatomy.chinese : translateMuscle(info.name)
  );

  addDetail("Side 左右側", info.side);

  addDetail("Layer 肌肉層", info.layer);

  addDetail(
    "Origin 起點",
    anatomy ? anatomy.origin : "資料尚待建立"
  );

  addDetail(
    "Insertion 止點",
    anatomy ? anatomy.insertion : "資料尚待建立"
  );

  addDetail(
    "Action 功能",
    anatomy ? anatomy.action : "資料尚待建立"
  );

  addDetail(
    "Innervation 神經支配",
    anatomy ? anatomy.innervation : "資料尚待建立"
  );

  addDetail(
    "NASM-CPT 考試重點",
    anatomy ? anatomy.exam : "資料尚待建立"
  );

  addDetail("FMA ID", info.fma);

}
