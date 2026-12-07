# ElecCalc Studio

**สตูดิโอคำนวณวิศวกรรมไฟฟ้า** — เว็บแอปเครื่องคิดเลขไฟฟ้าแบบมือถือเป็นหลัก ใช้งานออฟไลน์ได้ และมีภาษาไทยเป็นค่าเริ่มต้น

**An electrical-engineering calculator studio.** Mobile-first, installable, and offline. Thai is the default language, with an English toggle.

ชื่อ ไอคอน และหน้าตาเป็นของแอปนี้เอง ไม่ได้อ้างแบบจากแอปอื่น

## สิ่งที่มี / What’s included

เครื่องคิดเลขทุกตัวมีช่องกรอกพร้อมหน่วย, ปุ่มคำนวณ / ล้างค่า / แชร์ (คัดลอกผล), สูตร และคำอธิบายสั้น ๆ ค่าที่กรอกผิดจะมีข้อความบอกวิธีแก้

- **กำลังและสาย** — รีแอคแตนซ์, อิมพีแดนซ์อนุกรม, สามเหลี่ยมกำลัง, กำลัง 1 เฟส/3 เฟส, ปรับปรุงตัวประกอบกำลัง, เวลาคายประจุคาปาซิเตอร์, ขนาดเบรกเกอร์, กำลังสูญเสียในสาย, แรงดันตก, ขนาดสายจากแรงดันตก, ความยาวสายสูงสุด, ความต้านทานตัวนำ, ขนาดแบตเตอรี่ยูพีเอส
- **หม้อแปลง** — อัตราส่วนอุดมคติ, พิกัด kVA, กำลังสูญเสียกระแสไหลวน, ฮีสเทอรีซิส, กำลังสูญเสียในทองแดง, เรกูเลชัน, ประสิทธิภาพ, กระแสลัดวงจรจาก %Z
- **มอเตอร์** — กำลัง / แรงดัน / กระแส / ประสิทธิภาพ / ตัวประกอบกำลัง, สลิป, ความเร็วซิงโครนัส, แรงบิด, เทียบ 1 เฟสกับ 3 เฟส, คาปาซิเตอร์สตาร์ท
- **วงจร** — ตัวแบ่งแรงดันคาปาซิเตอร์, คาปาซิเตอร์ลดแรงดัน, อนุกรม-ขนาน, กฎของโอห์มและกำลัง, ความถี่เรโซแนนซ์, ค่าพลังงาน (บาท/kWh ที่กรอกเอง, VAT 7% ได้), สตาร์–เดลต้า, ตัวแบ่งแรงดัน, ตัวแบ่งกระแส
- **ดินและป้องกัน** — ความต้านทานหลักดิน, ขนาดสายอะเดียแบติก (ใส่ค่า k เอง), กระแสนิวทรัล, แรงดันไม่สมดุลแบบ NEMA, กระแสลัดวงจรคาดการณ์ตาม IEC 60909

สูตรเป็นสมการมาตรฐาน (โอห์ม, IEC 60228, IEC 60364, IEC 60898-1, IEC 60909, Dwight, Steinmetz) แอปไม่ใส่ตารางกระแสสายหรือค่า k ของ วสท./IEC เอง เพราะตัวเลขนั้นขึ้นกับวิธีติดตั้งและฉนวน ผลลัพธ์ใช้ช่วยออกแบบเบื้องต้น ไม่แทนที่ผู้ออกแบบที่มีใบอนุญาตหรือข้อมูลผู้ผลิต

รายการโปรดและประวัติอยู่บนเครื่อง (`localStorage`) จึงไม่มีแบ็กเอนด์บังคับ

## พัฒนาในเครื่อง / Local development

ต้องมี Node.js 22 ขึ้นไป

```bash
npm install
npm test
npm run dev
```

เปิด `http://localhost:5173`

```bash
npm run build    # ตรวจชนิดและสร้างไฟล์ใน dist/
npm run preview  # เปิดชุดที่ build แล้ว
```

ทดสอบสูตรอยู่ที่ `tests/` ครอบคลุมทุกเครื่องคิดเลข

## ติดตั้งเป็นแอป / PWA

หลังเปิดครั้งแรก แอปทำงานออฟไลน์ได้ ถ้าเบราว์เซอร์รองรับการติดตั้ง ปุ่มจะอยู่ในหน้าตั้งค่า นอกนั้นใช้เมนูติดตั้งของเบราว์เซอร์ได้

## Deploy บน Vercel

`vercel.json` ส่งทุกพาธกลับ `index.html` เพื่อให้รีเฟรชในหน้าเครื่องคิดเลขได้

1. นำเข้าที่เก็บนี้ใน Vercel (เฟรมเวิร์ก Vite)
2. คำสั่ง build คือ `npm run build` โฟลเดอร์ผลลัพธ์คือ `dist`
3. ถ้าจะใช้ซิงก์ ค่อยใส่ตัวแปรสภาพแวดล้อมด้านล่าง แล้ว deploy ใหม่

## Deploy บน Cloudflare Workers

`wrangler.jsonc` ชี้สินทรัพย์คงที่ที่ `./dist` และใช้ `not_found_handling: single-page-application`

```bash
npm run build
npx wrangler deploy
```

## Supabase (ไม่บังคับ)

ถ้าไม่ตั้งตัวแปรสองตัวนี้ เมนูซิงก์จะไม่ทำงาน และแอปยังใช้บนเครื่องได้ตามปกติ

```bash
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-KEY
```

คัดลอกจาก `.env.example` เป็น `.env.local` สำหรับเครื่องตัวเอง อย่าใส่ service-role key ในเว็บ

จากนั้นรัน SQL ใน `supabase/migrations/20251207120000_eleccalc_sync.sql` ใน SQL editor ของโปรเจกต์ ตาราง `favorites` และ `history_entries` เปิด RLS ให้ผู้ใช้เห็นเฉพาะแถวของตัวเอง การเข้าสู่ระบบเป็น magic link ทางอีเมล ต้องตั้ง Site URL ของ Supabase ให้ตรงกับโดเมนที่ deploy

## English

ElecCalc Studio is a static electrical calculator. Favorites and history stay in the browser. Every calculator shows units, Calculate / Reset / Share, the formula, and a short explanation. Bad inputs get a specific message.

Deploy the `dist` folder. Vercel uses `vercel.json`. Cloudflare Workers static assets use `wrangler.jsonc` with SPA fallback. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then apply the SQL migration, only if you want magic-link sign-in and sync. Without those variables the cloud section stays hidden.

Sizing from voltage drop does not replace the cable’s current-carrying capacity. Adiabatic sizing needs a `k` you take from IEC 60364-5-54. Energy cost uses the tariff you type, not a built-in utility rate.
