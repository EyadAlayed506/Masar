// Saudi company logos for the sign-in background, in their own colours.
// The image files are the logos on Wikipedia, cropped and resized. The logos are trademarks of their owners.
import type { Status } from "../types";
import stc from "../assets/logos/stc.webp";
import alrajhi from "../assets/logos/alrajhi.webp";
import saudia from "../assets/logos/saudia.webp";
import sabic from "../assets/logos/sabic.webp";
import neom from "../assets/logos/neom.webp";
import aramco from "../assets/logos/aramco.webp";
import aramcoDark from "../assets/logos/aramco-dark.webp";
import mobily from "../assets/logos/mobily.webp";
import pif from "../assets/logos/pif.webp";
import riyadhair from "../assets/logos/riyadhair.webp";

export type CompanyLogo = {
  src: string;
  /** Version for the dark page, where the normal logo's lettering is too dark to read. */
  darkSrc?: string;
  width: number;
  height: number;
  /** The company's main colour, used for its breathing glow. */
  colour: string;
  /** Too dark to see on the dark page: lightened there (light and dark flipped, hue kept). */
  flipInDark?: boolean;
  /** Where this application stands. Never "offer": the offer is the flag at the end of the route. */
  status: Exclude<Status, "offer">;
};

export const COMPANY_LOGOS = {
  stc:       { src: stc, width: 400, height: 200, colour: "#6A1BB0", flipInDark: true, status: "applied" },
  alrajhi:   { src: alrajhi, width: 400, height: 143, colour: "#3333F0", flipInDark: true, status: "rejected" },
  saudia:    { src: saudia, width: 316, height: 400, colour: "#0E8A4A", flipInDark: true, status: "assessment" },
  sabic:     { src: sabic, width: 400, height: 211, colour: "#1F5BD0", status: "withdrawn" },
  neom:      { src: neom, width: 388, height: 400, colour: "#1A7FB0", flipInDark: true, status: "rejected" },
  aramco:    { src: aramco, darkSrc: aramcoDark, width: 400, height: 110, colour: "#3CB43C", status: "interview" },
  mobily:    { src: mobily, width: 252, height: 400, colour: "#2C8FD9", status: "assessment" },
  pif:       { src: pif, width: 400, height: 179, colour: "#0E7A52", flipInDark: true, status: "rejected" },
  riyadhair: { src: riyadhair, width: 400, height: 139, colour: "#5B2A9E", flipInDark: true, status: "interview" },
} satisfies Record<string, CompanyLogo>;

export type CompanyName = keyof typeof COMPANY_LOGOS;
