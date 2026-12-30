const LINK_PATTERN = /^(\/|#|https?:\/\/|mailto:|tel:)/i;
const LINK_MESSAGE = "Start the link with / or https://";

const clean = (value) => String(value ?? "").trim();

/** Returns { "header.navLinks.0.label": "Enter a link name" } for every field that needs a fix. */
export function getHomepageErrors(homepage) {
  const errors = {};
  const sections = homepage?.sections || {};
  const header = homepage?.header || {};

  const checkLink = (path, href, requiredMessage) => {
    const link = clean(href);
    if (!link) {
      if (requiredMessage) errors[path] = requiredMessage;
    } else if (!LINK_PATTERN.test(link)) {
      errors[path] = LINK_MESSAGE;
    }
  };

  const checkRows = (path, rows, { nameMessage, linkMessage }) => {
    (Array.isArray(rows) ? rows : []).forEach((row, i) => {
      if (!clean(row?.label)) errors[`${path}.${i}.label`] = nameMessage;
      checkLink(`${path}.${i}.href`, row?.href, linkMessage);
    });
  };

  checkRows("header.navLinks", header.navLinks, { nameMessage: "Enter a link name", linkMessage: "Enter a link address" });
  checkRows("header.noticeBar.chips", header.noticeBar?.chips, { nameMessage: "Enter the label text" });
  checkRows("footer.socials", homepage?.footer?.socials, { nameMessage: "Enter the site name", linkMessage: "Enter a link address" });

  for (const section of ["hero", "ctaBanner"]) {
    for (const button of ["primaryButton", "secondaryButton"]) {
      checkLink(`sections.${section}.${button}.href`, sections[section]?.[button]?.href);
    }
  }
  checkLink("sections.featured.ctaHref", sections.featured?.ctaHref);

  return errors;
}

/** The accordion section that holds a field path. */
export function sectionOfPath(path) {
  const [first, second] = String(path).split(".");
  return first === "sections" ? second : first;
}
