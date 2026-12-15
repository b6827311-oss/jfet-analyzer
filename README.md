# JFET Analyzer (`jfet-analyzer`)

> ENG29 2121 · Computer Programming for Electrical Engineers · Lab 05  
> ผู้จัดทำ: นายปภงกร ชัยจันทึก · B6827311

โปรแกรม CLI ภาษา Python สำหรับวิเคราะห์ **N-channel JFET DC Transfer Characteristic** (สมการ Shockley) และหาจุดทำงาน **DC Self-Bias Q-Point** พร้อมวาดกราฟ Transfer Curve, เส้น Self-Bias Load Line และตำแหน่ง Q-Point

---

## ระบบหน่วยที่ใช้ทั้งโปรแกรม

- กระแส (`IDSS`, `ID`, `IDQ`): **mA**
- ความต้านทาน (`RD`, `RS`): **kOhm**
- แรงดัน (`VP`, `VDD`, `VGS`, `VGSQ`, `VDSQ`, `VD`, `VS`): **V**

*(หมายเหตุ: `(mA) × (kOhm) = V` โดยตรง)*

---

## โครงสร้างโปรเจกต์

```text
jfet-analyzer/
├── README.md
├── main.py                  # CLI รับค่าทีละตัว ยืนยันอินพุต และแสดงผลสรุป
├── src/
│   ├── jfet_model.py        # ตรวจพารามิเตอร์และคำนวณ Transfer Curve (Shockley)
│   ├── self_bias.py         # หา Physical Root ด้วย Bisection และตรวจ Saturation
│   └── plotter.py           # วาดกราฟ ID vs VGS + Load Line + Q-point ลง PNG
├── docs/
│   ├── ideas.md             # แนวคิด Before AI และ AI Review
│   ├── design.md            # Requirements, Acceptance Criteria, I/O Contract, Diagram
│   └── validation.md        # ผลตรวจเทียบการคำนวณมือ (J1–J6)
└── outputs/
    └── transfer_curve.png   # ไฟล์กราฟผลลัพธ์ล่าสุด
```

---

## การติดตั้งและวิธีรัน

ต้องใช้ **Python 3** และไลบรารี `matplotlib` (สำหรับวาดกราฟ PNG):

```powershell
python -m pip install matplotlib
```

### 1. รันแบบโต้ตอบ (พิมพ์ค่าทีละตัวตาม `FR-01` หรือกด Enter เพื่อใช้ค่าเริ่มต้น)

```powershell
python main.py
```

### 2. รันแบบระบุค่าผ่าน Command Line (เหมาะสำหรับทดสอบซ้ำอย่างรวดเร็ว)

```powershell
python main.py --idss 8 --vp -4 --vdd 15 --rd 2 --rs 1 --vgs -2
```

---

## ตัวอย่าง Input และ Output จริง

**Input (ค่าเริ่มต้น / กรณี J4):**
- `IDSS = 8 mA`, `VP = -4 V`, `VDD = 15 V`, `RD = 2 kOhm`, `RS = 1 kOhm`

**Output บน Terminal:**

```text
=== พารามิเตอร์ที่รับเข้ามา (ยืนยันค่าก่อนคำนวณ) ===
  IDSS = 8.000 mA
  VP   = -4.000 V
  VDD  = 15.000 V
  RD   = 2.000 kOhm
  RS   = 1.000 kOhm

=== Transfer Characteristic (สมการ Shockley: VP <= VGS <= 0 V) ===
  VGS =  -4.000 V  ->  ID =   0.000 mA  [Cutoff]
  VGS =  -2.000 V  ->  ID =   2.000 mA  [Shockley (VP < VGS <= 0)]
  VGS =   0.000 V  ->  ID =   8.000 mA  [Shockley (VP < VGS <= 0)]

=== ผลลัพธ์ Self-Bias Q-Point ===
  IDQ  = 2.000 mA
  VGSQ = -2.000 V
  VDSQ = 9.000 V
  VD   = 11.000 V
  VS   = 2.000 V
  เงื่อนไข Saturation: VDSQ >= VGSQ - VP (9.000 V >= 2.000 V)
  สถานะ : Saturation
  ไฟล์กราฟ : outputs/transfer_curve.png
```

---

## ข้อจำกัดของแบบจำลอง (Scope)

- รองรับเฉพาะ **N-channel JFET** ในโหมด **DC** (`VP < 0 V`, `VP <= VGS <= 0 V`)
- หาก `VDSQ < VGSQ - VP` โปรแกรมจะแสดง `WARNING (model not applicable)` ทั้งบนหน้าจอและบนกราฟ
- ไม่รวม AC analysis, MOSFET, Web UI หรือ SPICE simulation
