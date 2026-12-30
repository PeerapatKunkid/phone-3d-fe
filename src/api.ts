// ค่าต้องตรงกับ PhoneType ใน phone-3d-be/phone.go
export enum PhoneType {
  IPhone = "IPHONE",
  Samsung = "SAMSUNG",
}

// Same shape as the structs in phone-3d-be/phone.go
export type PhoneColor = { id: number; name: string; hex: string };

export type FeatureScene = "display" | "camera" | "chip" | "battery";

export type Feature = {
  id: number;
  scene: FeatureScene;
  title: string;
  description: string;
  statValue: string;
  statLabel: string;
};

export type Phone = {
  name: string;
  tagline: string;
  chip: string;
  priceThb: number;
  colors: PhoneColor[];
  features: Feature[];
};

// หลังบ้านตอบกลับมาว่าคำขอใช้ไม่ได้ (4xx) โดย message คือข้อความที่หลังบ้านส่งมา
export class RequestError extends Error {}

// GitHub Pages รัน Go ไม่ได้ เว็บที่ deploy เลยอ่านไฟล์ JSON ที่คัดลอกมาจาก API แทน
// เปิดใช้ด้วย VITE_STATIC_DATA=true (ตั้งไว้ใน .github/workflows/deploy.yml)
const useStaticData = import.meta.env.VITE_STATIC_DATA === "true";

async function getStaticPhone(type: PhoneType, signal?: AbortSignal): Promise<Phone> {
  if (type === PhoneType.Samsung) throw new RequestError("ยังไม่มีข้อมูลของ SAMSUNG");
  const response = await fetch(`${import.meta.env.BASE_URL}mock/iphone.json`, { signal });
  if (!response.ok) throw new Error(`GET iphone.json failed: ${response.status}`);
  return response.json();
}

export async function getPhone(type: PhoneType, signal?: AbortSignal): Promise<Phone> {
  if (useStaticData) return getStaticPhone(type, signal);

  const response = await fetch(`/api/phone?type=${type}`, { signal });
  if (response.status >= 400 && response.status < 500) {
    const body: { error: string } = await response.json();
    throw new RequestError(body.error);
  }
  if (!response.ok) throw new Error(`GET /api/phone failed: ${response.status}`);
  return response.json();
}
