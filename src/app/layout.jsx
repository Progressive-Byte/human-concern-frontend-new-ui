import "./globals.css";
import Script from "next/script";
import { Inter, Playfair_Display } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import RouteProgressBar from "@/components/layout/RouteProgressBar";
import DonationSessionCleaner from "@/components/common/DonationSessionCleaner";
import { serverApiBase, siteUrl } from "@/utils/constants";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const DEFAULT_FAVICON = "/icons/favicon.png";

function absoluteAssetUrl(path) {
  const p = String(path || "").trim();
  if (!p) return "";
  if (p.startsWith("http://") || p.startsWith("https://")) return p;
  return `${siteUrl}${p.startsWith("/") ? "" : "/"}${p}`;
}

/**
 * The browser-tab icon is the "Favicon" uploaded in Admin → Settings → Branding (the logo is a
 * separate image). A settings outage must never break rendering, so any failure — or an empty
 * setting — falls back to the bundled icon.
 */
export async function generateMetadata() {
  let faviconUrl = "";
  try {
    const res = await fetch(`${serverApiBase}settings/branding`, { next: { revalidate: 300 } });
    if (res.ok) {
      const body = await res.json();
      faviconUrl = absoluteAssetUrl(body?.data?.branding?.favicon?.path);
    }
  } catch {
    faviconUrl = "";
  }

  const icon = faviconUrl || DEFAULT_FAVICON;
  return {
    title: "Human Concern",
    description: "A platform for connecting people and resources to address human concerns.",
    icons: {
      icon: [{ url: icon }],
      shortcut: icon,
    },
    robots: { index: false, follow: false, nocache: true },
  };
}

const RootLayout = ({ children }) => {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <head>
        <Script id="hc-early-probe-tolerance" strategy="beforeInteractive">
          {`
(function () {
  if (typeof window === "undefined") return;
  var KNOWN_SDK_PROBE_MSG_RE = /(atob|URI malformed|Unexpected token|not correctly encoded|not valid JSON|decodeURI|map called on null)/i;
  var prevOnError = window.onerror;
  function suppressProbe(msg, url, lineNo, colNo, err) {
    var s = String(msg || "") + " " + String((err && err.message) || "");
    if (KNOWN_SDK_PROBE_MSG_RE.test(s)) return true;
    if (typeof prevOnError === "function") {
      try { return prevOnError.apply(this, arguments); } catch (_) { return false; }
    }
    return false;
  }
  try { Object.defineProperty(window, "onerror", { configurable: true, enumerable: true, get: function () { return suppressProbe; }, set: function (next) { prevOnError = next; } }); }
  catch (_) { window.onerror = suppressProbe; }

  var $atob = window.atob.bind(window);
  var $decodeURIComponent = window.decodeURIComponent.bind(window);
  var $decodeURI = window.decodeURI.bind(window);

  function safeAtob(input) {
    var s = input;
    if (typeof s !== "string") {
      try { s = String(s); } catch (e) { throw e; }
    }
    if (s.length < 2) throw new Error("atob: input too short");
    var JWT_3SEG_RE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
    if (JWT_3SEG_RE.test(s)) {
      try { return $atob(s); } catch (strictErr) { throw strictErr; }
    }
    try {
      return $atob(s);
    } catch (err1) {
      if (/^[A-Za-z0-9\+\/\s=]*$/.test(s) && s.length >= 4) {
        try {
          var pad0 = (4 - (s.length % 4)) % 4;
          var alt0 = pad0 ? (s + new Array(pad0 + 1).join("=")) : s;
          return $atob(alt0);
        } catch (_e0) {}
      }
      if (s.length >= 8 && /^[A-Za-z0-9\-_=]+$/.test(s) && /[-_=]/.test(s)) {
        try {
          var alt = s.replace(/-/g, "+").replace(/_/g, "/");
          var pad = (4 - (alt.length % 4)) % 4;
          if (pad) alt += new Array(pad + 1).join("=");
          return $atob(alt);
        } catch (_) {}
      }
      try {
        var padLast = (4 - (s.length % 4)) % 4;
        var altLast = padLast ? (s + new Array(padLast + 1).join("=")) : s;
        return $atob(altLast);
      } catch (_final) { throw err1; }
    }
  }

  function safeDecodeURIComponent(input) {
    var str = typeof input === "string" ? input : String(input || "");
    try {
      return $decodeURIComponent(str);
    } catch (err) {
      try {
        return $decodeURI(str);
      } catch (_e1) {
        var isShortOrProbe = (str.length < 8) || /^%(?:[0-9A-Fa-f]{2})+$/.test(str);
        var looksRealPercent = typeof str === "string" && str.length >= 8 && /^[%A-Za-z0-9\-_.~!$&'()*+,;=:@\/?#]+$/.test(str) && /%(?:[0-9A-Fa-f]{2})+/.test(str);
        if (looksRealPercent && /%/.test(str)) {
          try {
            var fixed = str.replace(/%(?![0-9A-Fa-f]{2})/g, "%25");
            return $decodeURIComponent(fixed);
          } catch (_e3) {}
        }
        if (isShortOrProbe) throw err;
        throw err;
      }
    }
  }

  function safeDecodeURI(input) {
    var str = typeof input === "string" ? input : String(input || "");
    try {
      return $decodeURI(str);
    } catch (err) {
      var isShortOrProbe = (str.length < 8) || /^%(?:[0-9A-Fa-f]{2})+$/.test(str);
      var looksReal = typeof str === "string" && str.length >= 8 && /[%A-Za-z0-9\-_.~!$&'()*+,;=:@\/?#]/.test(str);
      if (looksReal && /%/.test(str)) {
        try {
          var fixed2 = str.replace(/%(?![0-9A-Fa-f]{2})/g, "%25");
          return $decodeURI(fixed2);
        } catch (_e3) {}
      }
      if (isShortOrProbe) throw err;
      throw err;
    }
  }

  try { Object.defineProperty(window, "atob", { configurable: false, enumerable: true, writable: false, value: safeAtob }); }
  catch (_) { try { window.atob = safeAtob; } catch (_e) {} }
  try { Object.defineProperty(window, "decodeURIComponent", { configurable: false, enumerable: true, writable: false, value: safeDecodeURIComponent }); }
  catch (_) { try { window.decodeURIComponent = safeDecodeURIComponent; } catch (_e) {} }
  try { Object.defineProperty(window, "decodeURI", { configurable: false, enumerable: true, writable: false, value: safeDecodeURI }); }
  catch (_) { try { window.decodeURI = safeDecodeURI; } catch (_e) {} }
})();
          `}
        </Script>

        {/*
          Opens the connection to Stripe before the donor reaches the payment step. The card
          form then only has to fetch, not dial out from scratch. `preconnect` is cheap and the
          browser drops an unused connection on its own.
        */}
        <link rel="preconnect" href="https://js.stripe.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://api.stripe.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://js.stripe.com" />
      </head>
      <body className="antialiased">
        <RouteProgressBar />
        <AuthProvider>
          <DonationSessionCleaner />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}

export default RootLayout
