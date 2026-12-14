import "@fontsource/geist-mono/latin-400.css";
import "@fontsource/geist-mono/latin-500.css";
import "@fontsource/geist-mono/latin-700.css";
import "./site.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import type { SiteData } from "../../lib/content";
import data from "../generated/journey.json";
import { isPage, Site } from "./Site";

const root = document.getElementById("root");
if (root === null) throw new Error("the page has no root element");
const page = root.dataset["page"] ?? "";
if (!isPage(page)) throw new Error(`the root element names no page: "${page}"`);

// The loop was the home page before. An old address of a lap ("/?lap=2&step=4") goes to the loop.
if (page === "home" && new URLSearchParams(window.location.search).has("lap")) {
  window.location.replace(`loop/${window.location.search}`);
}

createRoot(root).render(
  <StrictMode>
    <Site data={data as unknown as SiteData} page={page} home={root.dataset["home"] ?? "./"} />
  </StrictMode>,
);
