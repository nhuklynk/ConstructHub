import { Matches } from "class-validator";

/** A rate between 0 and 1 with at most 4 decimals, sent as a string: "0.08". */
export const IsRate = () =>
  Matches(/^(0(\.\d{1,4})?|1(\.0{1,4})?)$/, { message: "$property phải là tỷ lệ từ 0 đến 1, tối đa 4 chữ số thập phân" });

/** Whole VND, sent as a string of digits to avoid float rounding. */
export const IsVnd = () => Matches(/^\d{1,15}$/, { message: "$property phải là số nguyên đồng" });

/** Calendar date YYYY-MM-DD. */
export const IsDay = () => Matches(/^\d{4}-\d{2}-\d{2}$/, { message: "$property phải có dạng YYYY-MM-DD" });

export function toDay(value: string): Date;
export function toDay(value: string | undefined): Date | undefined;
export function toDay(value: string | null | undefined): Date | null | undefined;
export function toDay(value: string | null | undefined) {
  return value == null ? value : new Date(`${value}T00:00:00Z`);
}
