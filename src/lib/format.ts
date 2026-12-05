export const naira = (n: number) => "₦" + n.toLocaleString("en-NG");

export const duration = (mins: number) =>
  mins < 60 ? `${mins} mins` : `${Math.floor(mins / 60)}h${mins % 60 ? ` ${mins % 60}m` : ""}`;
