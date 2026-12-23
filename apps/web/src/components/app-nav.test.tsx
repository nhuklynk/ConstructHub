import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { AppNav } from "./app-nav";

vi.mock("next/navigation", () => ({ usePathname: () => "/projects/1" }));

const render = (isAdmin: boolean, closed: string[] = []) => renderToStaticMarkup(<AppNav isAdmin={isAdmin} defaultClosed={closed} />);
const links = (isAdmin: boolean) => [...render(isAdmin).matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

it("shows the admin pages to admins only", () => {
  expect(links(false)).toEqual(["/dashboard", "/projects", "/check", "/drawings"]);
  expect(links(true)).toEqual(["/dashboard", "/projects", "/check", "/drawings", "/users", "/permissions"]);
});

it("a closed group hides its links from lg up, except the current page", () => {
  const hidden = [...render(true, ["work", "admin"]).matchAll(/<a [^>]*>/g)].filter((m) => m[0].includes("lg:hidden")).map((m) => m[0].match(/href="([^"]+)"/)?.[1]);
  expect(hidden).toEqual(["/dashboard", "/users", "/permissions"]);
});
