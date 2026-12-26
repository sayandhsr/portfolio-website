/**
 * Single source of truth for every external and internal redirect URL on the site.
 * No URL should be hard-coded anywhere else.
 */
export const LINKS = {
  github: "https://github.com/sayandhsr",
  linkedin: "https://www.linkedin.com/in/sayandh-raj",
  kaggle: "https://www.kaggle.com/sayandhsr",
  x: "https://x.com/SayandhSr",
  credly: "https://www.credly.com/users/sayandhraj/badges/credly",
  mainDrive: "https://drive.google.com/drive/folders/13HvOqMhvEh0V_z04GpcMPh1rcx5M2W_m",
  certificationsDrive: "https://drive.google.com/drive/folders/1hTDj5DT9kf3g57nsIy98CY0oo1jjvK9x",
  tcsInternship: "https://drive.google.com/file/d/1PaUBkPkdkWM6r0UbMbtRwC3ANRpt4TKP/view",
  networkersHomeInternship: "https://drive.google.com/file/d/14CDnqWtqvgZdBRMsQfnHxQSejRQ_rW3H/view",
  emailAddress: "sayandhsr123@gmail.com",
  email: "mailto:sayandhsr123@gmail.com",
  resume: "/resume.pdf",
  repo: (name: string) => `https://github.com/sayandhsr/${name}`,
} as const;
