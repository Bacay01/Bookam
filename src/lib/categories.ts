// Business types an owner can pick at sign-up, with starter services to save typing.
export const CATEGORIES = ["Barbershop", "Hair & Beauty", "Makeup", "Nails", "Spa & Massage", "Tailor", "Other"] as const;
export type Category = (typeof CATEGORIES)[number];

export const SUGGESTED: Record<Category, { name: string; price: number; durationMins: number }[]> = {
  Barbershop: [
    { name: "Low cut", price: 3000, durationMins: 30 },
    { name: "Skin fade", price: 5000, durationMins: 45 },
    { name: "Beard trim & shape", price: 2500, durationMins: 15 },
  ],
  "Hair & Beauty": [
    { name: "Knotless braids", price: 25000, durationMins: 300 },
    { name: "Wig installation", price: 10000, durationMins: 90 },
    { name: "Wash & set", price: 6000, durationMins: 60 },
  ],
  Makeup: [
    { name: "Soft glam", price: 15000, durationMins: 60 },
    { name: "Bridal makeup", price: 60000, durationMins: 120 },
  ],
  Nails: [
    { name: "Gel polish (hands)", price: 8000, durationMins: 45 },
    { name: "Acrylic full set", price: 15000, durationMins: 90 },
    { name: "Pedicure", price: 7000, durationMins: 45 },
  ],
  "Spa & Massage": [
    { name: "Swedish massage (1 hour)", price: 20000, durationMins: 60 },
    { name: "Facial", price: 15000, durationMins: 60 },
  ],
  Tailor: [
    { name: "Measurement & consultation", price: 2000, durationMins: 30 },
    { name: "Fitting", price: 1000, durationMins: 30 },
  ],
  Other: [],
};
