import { useEffect, useState } from "react";
import { getPhone, PhoneType, RequestError, type Phone } from "./api";
import { PhoneScene } from "./three/PhoneScene";

const baht = new Intl.NumberFormat("th-TH");

// ปกติส่ง IPHONE เสมอ ยกเว้นเปิดหน้าเว็บด้วย ?type=SAMSUNG
const phoneType =
  new URLSearchParams(location.search).get("type") === PhoneType.Samsung ? PhoneType.Samsung : PhoneType.IPhone;

export function App() {
  const [phone, setPhone] = useState<Phone | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [colorId, setColorId] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    getPhone(phoneType, controller.signal)
      .then(setPhone)
      .catch((err: Error) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [attempt]);

  // หลังบ้านทำงานปกติ แต่ไม่มีข้อมูลให้ type นี้ กดลองใหม่ก็ได้ผลเดิม เลยพากลับไปหน้า iPhone แทน
  if (error instanceof RequestError) {
    return (
      <div className="notice" role="alert">
        <h1>{error.message}</h1>
        <a className="retry" href={import.meta.env.BASE_URL}>
          กลับไปดู iPhone
        </a>
      </div>
    );
  }
  if (error) {
    return (
      <div className="notice" role="alert">
        <h1>ยังต่อหลังบ้านไม่ได้</h1>
        <p>
          เปิด database ด้วย <code>docker compose up -d --wait</code> แล้วรัน <code>go run .</code> ในโฟลเดอร์ phone-3d-be
        </p>
        <button className="retry" onClick={() => setAttempt((n) => n + 1)}>
          ลองใหม่
        </button>
      </div>
    );
  }
  if (!phone) return <div className="notice" role="status">กำลังโหลด</div>;

  const color = phone.colors.find((c) => c.id === colorId) ?? phone.colors[0];
  const hex = color?.hex ?? "#888888";
  const [brand, ...model] = phone.name.split(" "); // "iPhone" | "18 Pro", one on each side of the phone

  return (
    <div className="page" style={{ "--finish": hex } as React.CSSProperties}>
      <div className="backdrop" />
      <PhoneScene chip={phone.chip} hex={hex} />

      {/* Each data-scene section is one stop of the 3D animation (see three/poses.ts) */}
      <main>
        <section className="hero" data-scene="intro">
          <h1>
            <span>{brand}</span> <span>{model.join(" ")}</span>
          </h1>
          <div className="hero-foot">
            <p className="tagline">{phone.tagline}</p>
            <p className="price">เริ่มต้น {baht.format(phone.priceThb)} บาท</p>
          </div>
        </section>

        {phone.features.map((feature) => (
          <section key={feature.id} className="feature" data-scene={feature.scene}>
            <div className="copy">
              <h2>{feature.title}</h2>
              <p>{feature.description}</p>
              <p className="stat">
                <strong>{feature.statValue}</strong>
                <span>{feature.statLabel}</span>
              </p>
            </div>
          </section>
        ))}

        {color && (
          <section className="feature" data-scene="colors">
            <div className="copy">
              <h2>เลือกสีที่เป็นคุณ</h2>
              <div className="swatches">
                {phone.colors.map((c) => (
                  <button
                    key={c.id}
                    className="swatch"
                    aria-pressed={c.id === color.id}
                    onClick={() => setColorId(c.id)}
                  >
                    <i style={{ background: c.hex }} />
                    {c.name}
                  </button>
                ))}
              </div>
              <p className="fine">
                หน้านี้ทำขึ้นเพื่อฝึกเขียนโค้ด ไม่เกี่ยวข้องกับ Apple โมเดล ชิ้นส่วนภายใน และเฉดสีเป็นการจำลอง
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
