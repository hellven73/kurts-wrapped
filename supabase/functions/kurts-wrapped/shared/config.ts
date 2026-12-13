import edition from "./edition.json" with {type:"json"};
export const YEAR = edition.year;
export const TOTAL_TESTS = edition.totalTests;
export const WEEKS = edition.weeks;
export const PERFECT = `${TOTAL_TESTS}/${TOTAL_TESTS}`;
export const TAGLINE = `${TOTAL_TESTS} tests. ${WEEKS} weeks. Questionable sanity.`;

export const API_URL = edition.apiUrl;
