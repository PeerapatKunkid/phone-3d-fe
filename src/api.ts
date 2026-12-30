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

export async function getPhone(type: PhoneType, signal?: AbortSignal): Promise<Phone> {
  const response = await fetch(`/api/phone?type=${type}`, { signal });
  if (response.status >= 400 && response.status < 500) {
    const body: { error: string } = await response.json();
    throw new RequestError(body.error);
  }
  if (!response.ok) throw new Error(`GET /api/phone failed: ${response.status}`);
  return response.json();
}
