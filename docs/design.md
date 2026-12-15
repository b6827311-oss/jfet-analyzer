# JFET Analyzer — Design

## 1. Problem Statement

ต้องการโปรแกรมที่รับค่า IDSS, VP, VDD, RD, RS แล้วคำนวณ Q-point ของ
N-channel JFET พร้อมวาดกราฟ Transfer Curve และ load line ให้ในครั้งเดียว
เพื่อให้ตรวจคำตอบที่คำนวณมือได้เร็วขึ้น

ปัจจุบันการหา Q-point ต้องแก้สมการกำลังสองแล้ววาดกราฟเอง ใช้เวลานาน
และเสี่ยงเลือกรากผิดหรือไม่รู้ว่าค่าที่ได้อยู่นอกเงื่อนไขของ Shockley model

โปรแกรมต้องเตือนเมื่อค่าที่คำนวณได้ไม่ผ่านเงื่อนไข VDS ≥ VGS − VP
แทนที่จะแสดงตัวเลขว่าใช้ได้

## 2. Functional Requirements

| ID | Requirement | Input | Output |
|---|---|---|---|
| FR-01 | รับพารามิเตอร์ทีละค่าทางคีย์บอร์ดพร้อมบอกหน่วย แล้วตรวจสอบก่อนใช้งาน | IDSS, VP, VDD, RD, RS | ชุดพารามิเตอร์ที่ผ่านการตรวจ หรือข้อความ error |
| FR-02 | สร้างชุดข้อมูล Transfer Curve ตามสมการ Shockley | IDSS, VP, ช่วง VGS | รายการ (VGS, ID) ตั้งแต่ VP ถึง 0 V |
| FR-03 | แก้สมการ Self-Bias และเลือก Physical Root | VDD, RD, RS, IDSS, VP | IDQ, VGSQ, VDSQ, VD, VS + สถานะ |
| FR-04 | วาดกราฟ ID vs VGS พร้อมเส้น load line และจุด Q | ข้อมูลจาก FR-02, FR-03 | ไฟล์ outputs/transfer_curve.png |
| FR-05 | แสดงผลสรุปบนหน้าจอทุกครั้งที่รัน | ผลจาก FR-01 ถึง FR-04 | ตารางค่าที่มีหน่วย + path ของไฟล์กราฟ |

## 3. Non-functional Requirements

| ID | Requirement | ตรวจได้อย่างไร |
|---|---|---|
| NFR-01 | ทุกค่าที่แสดงต้องมีหน่วย (mA, V) กำกับ และอ่านแล้วเข้าใจได้โดยไม่ต้องเปิดโค้ด | อ่าน output จริง 1 ครั้ง |
| NFR-02 | รันซ้ำด้วย input เดิมต้องได้ผลเหมือนเดิมทุกครั้ง (ไม่มีการสุ่ม) | รัน 2 ครั้งแล้วเทียบค่า |
| NFR-03 | ใช้เฉพาะ Python standard library และ matplotlib ไม่ต้องต่ออินเทอร์เน็ต | เปิดเครื่อง offline แล้วรัน |

## 4. Acceptance Criteria

| ID | Input | Expected Behavior |
|---|---|---|
| AC-01 | IDSS=8 mA, VP=−4 V, VGS=0 V | ID = IDSS (8.000 mA) |
| AC-02 | VGS = VP = −4 V | ID = 0 mA และไม่เกิด error (cutoff) |
| AC-03 | VGS = −2 V | ID = 2 mA  ← คำนวณมือเอง |
| AC-04 | VDD=15, RD=2, RS=1, IDSS=8, VP=−4 | IDQ=2.0 mA VGSQ=-2.0 v  VDSQ=9.0 v VD=11.0 v VS=2.0 v สถานะ=Saturation |
| AC-05 | เหมือน AC-04 แต่ VDD=6 V | ต้องขึ้น WARNING ว่าโมเดลใช้ไม่ได้ ไม่แสดงว่าใช้ได้ |
| AC-06 | VP = +3 V | reject พร้อมข้อความ error และไม่คำนวณต่อ |

## 5. Input / Output Contract

**Input** (รับทีละค่าทางคีย์บอร์ด)

| ชื่อ | หน่วย | ขอบเขตที่รับ |
|---|---|---|
| IDSS | mA | > 0 |
| VP | V | < 0 |
| VDD | V | > 0 |
| RD | kΩ | > 0 |
| RS | kΩ | > 0 |

**Output** (หน่วย mA และ V)

- IDQ, VGSQ, VDSQ, VD, VS
- สถานะ: Saturation / WARNING (model not applicable)
- path ของไฟล์กราฟ

**กรณีที่โปรแกรมต้องไม่ให้คำตอบ**
- ค่า input อยู่นอกขอบเขต → แจ้ง error แล้วหยุด
- หารากในช่วง VP ≤ VGS ≤ 0 ไม่ได้ → แจ้งว่าไม่มีคำตอบที่ใช้ได้
- VDS < VGS − VP → แสดง WARNING ว่าโมเดลไม่ครอบคลุมกรณีนี้

## 6. Out-of-Scope

- AC analysis / ความถี่
- MOSFET (รวม D-MOSFET)
- Web UI
- SPICE
- preset JFET หลายเบอร์
- export CSV

## 7. Design Decision

Design reviewed and approved by me.
เหตุผล: แยก Transfer Model กับ Self-Bias Solver ออกจากกัน เพื่อให้ทดสอบทีละส่วนได้
และแยก Validation ออกก่อนคำนวณ เพื่อไม่ให้โปรแกรมให้คำตอบจากค่าที่ผิดตั้งแต่ต้น

## 8. Architecture / Data Flow

```mermaid
flowchart TD
  A["User Inputs<br/>IDSS, VP, VDD, RD, RS<br/>หน่วย mA, V, kΩ"] --> B{"Validate<br/>IDSS>0 · VP<0<br/>VDD>0 · RD>0 · RS>0"}
  B -- ไม่ผ่าน --> E["Error Message<br/>หยุดทำงาน"]
  B -- ผ่าน --> C["Transfer Model<br/>ID = IDSS(1 − VGS/VP)²<br/>VGS ตั้งแต่ VP ถึง 0"]
  C --> D["Self-Bias Solver<br/>VGS = −ID·RS<br/>เลือกรากที่ VP ≤ VGS ≤ 0"]
  D --> F{"VDS ≥ VGS − VP ?"}
  F -- ผ่าน --> G["ผลลัพธ์ Saturation<br/>IDQ · VGSQ · VDSQ · VD · VS"]
  F -- ไม่ผ่าน --> H["WARNING<br/>model not applicable"]
  C --> P["Plot: ID vs VGS<br/>+ load line + จุด Q"]
  D --> P
  P --> I["outputs/transfer_curve.png"]
  G --> J["หน้าจอ: ตารางค่ามีหน่วย + path"]
  H --> J
  I --> J
```
