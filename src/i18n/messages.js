// English source strings for the public website (donation pages excluded).
//
// Mirrors `human-concern-api/src/modules/settings/service/translationMessages.js` — add a string in
// both places so the admin "Translate" job includes it. Homepage/CMS copy is NOT listed here: it is
// translated from the live Settings.homepage content instead (keys are `homepage.<path>`).
export const UI_MESSAGES = {
  "nav.home": "Home",
  "nav.campaigns": "Campaigns",
  "nav.trackDonation": "Track Your Donation",
  "nav.dashboard": "Dashboard",
  "nav.logOut": "Log out",
  "nav.signIn": "Sign In",
  "nav.donate": "Donate",
  "nav.hello": "Hello, {name} !",
  "nav.language": "Language",

  "footer.contactUs": "Contact Us",
  "footer.emailPlaceholder": "Enter your email",
  "footer.subscribe": "Subscribe",
  "footer.copyright": "Copyright © {year} {name}. All rights reserved.",
  "footer.taxIdPrefix": "Tax Exempt ID:",

  "campaigns.title": "All Campaigns",
  "campaigns.searchPlaceholder": "Search campaigns...",
  "campaigns.categoryLabel": "CAMPAIGN CATEGORY",
  "campaigns.causesLabel": "CAMPAIGN FUNDS",
  "campaigns.sortLabel": "SORT BY",
  "campaigns.sort.newest": "Newest",
  "campaigns.sort.oldest": "Oldest",
  "campaigns.sort.aToZ": "A → Z",
  "campaigns.sort.zToA": "Z → A",
  "campaigns.all": "All",
  "campaigns.viewing": "Viewing {count} campaigns",
  "campaigns.empty": "No campaigns found",
  "campaigns.clearFilters": "Clear All",

  "track.title": "Track Your Donation",
  "track.verifying": "Verifying your link…",
  "track.invalidLink": "This link is invalid or has expired.",
  "track.couldNotOpen": "We couldn't open that link",
  "track.requestNew": "Request a new link",

  "zakat.title": "Zakat Calculator",
  "zakat.intro": "Enter what you own and what you owe. We will work out your Zakat as you type.",
  "zakat.assetsTitle": "What you own",
  "zakat.debtsTitle": "What you owe",
  "zakat.field.cash": "Cash at home and in the bank",
  "zakat.field.gold": "Gold (value)",
  "zakat.field.silver": "Silver (value)",
  "zakat.field.business": "Business assets",
  "zakat.field.shares": "Shares and investments",
  "zakat.field.retirement": "Retirement savings",
  "zakat.field.other": "Other assets",
  "zakat.field.debts": "Debts you owe",
  "zakat.nisabTitle": "Nisab",
  "zakat.nisabHelp": "Nisab is the smallest amount of wealth on which Zakat is due. Choose silver or gold.",
  "zakat.nisab.silver": "Silver nisab",
  "zakat.nisab.gold": "Gold nisab",
  "zakat.price.silver": "Silver price per gram",
  "zakat.price.gold": "Gold price per gram",
  "zakat.pricesNote": "Starting prices are from {date}. Please enter today's prices for a better result.",
  "zakat.totalAssets": "Total assets",
  "zakat.totalDebts": "Debts",
  "zakat.netWealth": "Net wealth",
  "zakat.nisab": "Nisab",
  "zakat.due": "Your Zakat",
  "zakat.start": "Enter your assets to see your Zakat.",
  "zakat.reached": "Your wealth has reached the nisab. Your Zakat is 2.5% of your net wealth.",
  "zakat.notReached": "Your wealth is below the nisab, so no Zakat is due.",
  "zakat.priceMissing": "Enter the price per gram to see your Zakat.",
  "zakat.disclaimer": "This is an estimate. Zakat is due on wealth you have held for one lunar year. Please ask a scholar if you are not sure.",
  "zakat.giveTitle": "Give your Zakat",
  "zakat.donateAmount": "Donate {amount}",
  "zakat.opening": "Opening…",
  "zakat.campaignsLoading": "Loading campaigns…",
  "zakat.campaignsEmpty": "No Zakat eligible campaigns are open right now.",
  "zakat.campaignsFailed": "We could not load the campaigns. Please try again later.",
  "zakat.cardLink": "Calculate your Zakat",

  "auth.login.title": "Nice to see you again",
  "auth.email": "Email",
  "auth.password": "Password",
  "auth.rememberMe": "Remember me",
  "auth.forgotPassword": "Forgot password?",
  "auth.signIn": "Sign in",
  "auth.signingIn": "Signing in…",
  "auth.orSignInWithGoogle": "Or sign in with Google",
  "auth.noAccount": "Don't have an account?",
  "auth.signUpNow": "Sign up now",
};

/** English fallback for a key (used when a translation is missing). */
export function getMessage(key, fallback) {
  const value = UI_MESSAGES[key];
  if (typeof value === "string") return value;
  return fallback !== undefined ? fallback : key;
}
